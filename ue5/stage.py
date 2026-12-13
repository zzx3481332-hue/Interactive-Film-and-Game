"""Editor-only. Run on a local workstation in a fresh UE process via worker.py."""
import json
from pathlib import Path
import sys
from uuid import uuid4

import unreal as ue

sys.path.insert(0, str(Path(__file__).resolve().parent))
from worker import ROOT, SAVED, verify, MAP, CLIPS, anchors_for, job_hash
from take import COUNTS, FPS

LIB=ue.EditorAssetLibrary
SEQ=ue.LevelSequenceEditorBlueprintLibrary
LINEAR=ue.MovieSceneKeyInterpolation.LINEAR


def keys(channel,values):
    for i,value in enumerate(values):
        channel.add_key(ue.FrameNumber(i),float(value),interpolation=LINEAR)


def transform(binding,rows,name):
    section=binding.add_track(ue.MovieScene3DTransformTrack).add_section()
    section.set_range(0,len(rows))
    channels=section.get_all_channels()
    # Translation XYZ, rotation XYZ (roll/pitch/yaw), scale XYZ.
    if len(channels)<9:
        raise RuntimeError("Unexpected transform channels: "+name)
    for n,channel in enumerate(channels[:6]):
        keys(channel,[r[name][n] for r in rows])
    for channel in channels[6:9]:
        channel.set_default(1.0)


def animate(binding,clip,length):
    if not clip or clip.get_play_length()+1/FPS+1e-4 < length/FPS:
        raise ValueError("Missing or short animation")
    section=binding.add_track(ue.MovieSceneSkeletalAnimationTrack).add_section()
    params=section.get_editor_property("params")
    params.set_editor_property("animation",clip)
    section.set_editor_property("params",params)
    section.set_range(0,length)


def camera(seq,bindings,actor,rows):
    component=actor.get_cine_camera_component()
    binding=seq.add_possessable(component)
    binding.set_parent(bindings["Camera"])
    for prop,path,field in [
        ("CurrentFocalLength","CurrentFocalLength","lens"),
        ("ManualFocusDistance","FocusSettings.ManualFocusDistance","focus")
    ]:
        track=binding.add_track(ue.MovieSceneFloatTrack)
        track.set_property_name_and_path(prop,path)
        section=track.add_section()
        section.set_range(0,len(rows))
        keys(section.get_all_channels()[0],[row[field] for row in rows])
    cuts=seq.add_track(ue.MovieSceneCameraCutTrack)
    cut=cuts.add_section()
    cut.set_camera_binding_id(seq.get_binding_id(bindings["Camera"]))
    cut.set_range(0,len(rows))


def actors_and_parts(tracks):
    actors={}
    for actor in ue.get_editor_subsystem(ue.EditorActorSubsystem).get_all_level_actors():
        name=actor.get_actor_label()
        if name in tracks:
            if name in actors:
                raise ValueError("Duplicate actor label: "+name)
            actors[name]=actor
    missing=tracks-set(actors)
    if missing:
        raise ValueError("Missing level actors: "+", ".join(sorted(missing)))
    if not isinstance(actors["Camera"],ue.CineCameraActor):
        raise TypeError("Camera must be a CineCameraActor")
    parts={}
    for part,(label,component_name) in CLIPS.items():
        matches=[c for c in actors[label].get_components_by_class(ue.SkeletalMeshComponent)
                 if c.get_name()==component_name]
        if len(matches)!=1:
            raise ValueError(f"Expected {label}.{component_name}")
        parts[part]=matches[0]
    return actors,parts


def sequence(name,rows,actors,parts,folder):
    seq=ue.AssetToolsHelpers.get_asset_tools().create_asset(
        "LS_"+name,folder,ue.LevelSequence,ue.LevelSequenceFactoryNew())
    seq.set_display_rate(ue.FrameRate(FPS,1))
    seq.set_playback_start(0)
    seq.set_playback_end(len(rows))
    bindings={}
    for label,actor in actors.items():
        bindings[label]=seq.add_possessable(actor)
        transform(bindings[label],rows,label)
    camera(seq,bindings,actors["Camera"],rows)
    for part,component in parts.items():
        child=seq.add_possessable(component)
        child.set_parent(bindings[CLIPS[part][0]])
        clip=LIB.load_asset("/Game/Cloud/Motion/"+name+"_"+part)
        animate(child,clip,len(rows))
    if not LIB.save_loaded_asset(seq,False):
        raise RuntimeError("Could not save sequence "+name)
    return seq


def sample(seq,rows,actors,parts):
    # Evaluate the real skeleton in Sequencer. Never reuse the web rig's UVs.
    if not SEQ.open_level_sequence(seq):
        raise RuntimeError("Could not evaluate sequence")
    points=[]
    sockets=[("Body","head"),("Body","LampFlame"),("Wing","head"),
             ("Bull","head"),("Bird","head")]
    for part,socket in sockets:
        if not parts[part].does_socket_exist(socket):
            raise ValueError("Missing tracking socket "+part+"."+socket)
    for i,row in enumerate(rows):
        SEQ.set_current_time(i)
        pos=actors["Hero"].get_actor_location()
        if max(abs(a-b) for a,b in zip([pos.x,pos.y,pos.z],row["Hero"]))>1:
            raise ValueError(f"Stale Sequencer evaluation at {i}")
        world=[]
        for part,socket in sockets:
            v=parts[part].get_socket_location(socket)
            world.append([v.x,v.y,v.z])
        points.append(anchors_for(row,world))
    SEQ.close_level_sequence()
    return points


def enqueue(queue,name,seq,output):
    job=queue.allocate_new_job(ue.MoviePipelineExecutorJob)
    job.set_editor_property("map",ue.SoftObjectPath(MAP+".SkyBridge"))
    job.set_editor_property("sequence",ue.SoftObjectPath(seq.get_path_name()))
    add=job.get_configuration().find_or_add_setting_by_class
    add(ue.MoviePipelineDeferredPassBase)
    add(ue.MoviePipelineImageSequenceOutput_PNG)
    out=add(ue.MoviePipelineOutputSetting)
    for prop,val in dict(output_directory=ue.DirectoryPath(str(output/name)),
                         output_resolution=ue.IntPoint(1920,1080),
                         file_name_format="{frame_number_rel}",zero_pad_frame_numbers=4,
                         use_custom_frame_rate=False,frame_number_offset=0).items():
        out.set_editor_property(prop,val)
    aa=add(ue.MoviePipelineAntiAliasingSetting)
    aa.set_editor_property("temporal_sample_count",4)
    aa.set_editor_property("spatial_sample_count",1)
    aa.set_editor_property("engine_warm_up_count",48)


def done(executor,success):
    try:
        if success:
            (output/"render.json").write_text(json.dumps(receipt),encoding="utf-8")
        else:
            ue.log_error("Movie Render Queue failed; candidate not released")
    finally:
        ue.EditorPythonScripting.set_keep_python_script_alive(False)
        ue.SystemLibrary.quit_editor()


data=json.loads((SAVED/"take.json").read_bytes())
verify(data)
if not ue.get_editor_subsystem(ue.LevelEditorSubsystem).load_level(MAP):
    raise RuntimeError("Cannot open authored map "+MAP)
actors,parts=actors_and_parts(set(data["sanctuary"][0])-{"focus","lens"})
run=uuid4().hex
output=SAVED/"Takes"/run
output.mkdir(parents=True)
receipt={"sha256":job_hash(),"engine":ue.SystemLibrary.get_engine_version(),"run":run}
system=ue.get_editor_subsystem(ue.MoviePipelineQueueSubsystem)
queue=system.get_queue()
if queue.get_jobs():
    raise RuntimeError("Use a clean editor session with an empty queue")
for name in COUNTS:
    seq=sequence(name,data[name],actors,parts,"/Game/Generated/T_"+run)
    if name=="sanctuary":
        receipt["anchors"]=sample(seq,data[name],actors,parts)
    enqueue(queue,name,seq,output)
ue.EditorPythonScripting.set_keep_python_script_alive(True)
executor=ue.MoviePipelinePIEExecutor()
executor.on_executor_finished_delegate.add_callable_unique(done)
system.render_queue_with_executor_instance(executor)
