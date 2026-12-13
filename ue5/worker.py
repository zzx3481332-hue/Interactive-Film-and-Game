"""Local UE/MRQ worker. Never writes into the running game."""
import hashlib
import json
import shutil
from pathlib import Path
import os
import math
import tempfile
import subprocess
import sys
from take import plan, validate, COUNTS, HOLD

ROOT=Path(__file__).resolve().parent
SAVED=ROOT/"Saved"


def verify(data):
    validate(data)
    baseline=plan()
    for shot in COUNTS:
        for i,(frame,ref) in enumerate(zip(data[shot],baseline[shot])):
            if frame.keys()!=ref.keys():
                raise ValueError("unknown actor track")
            for key,value in ref.items():
                if not isinstance(value,list):
                    value=[value]
                    actual=[frame[key]]
                else:
                    actual=frame[key]
                if len(actual)!=len(value) or not all(abs(a-b)<.0001 for a,b in zip(actual,value)):
                    raise ValueError(f"invalid motion: {shot} {key} {i}")


def choose_join(frame):
    return ("sanctuary",HOLD) if frame in (0,95) else ("whitewing",frame)


def frame_paths(name,files):
    frames=sorted(Path(f) for f in files)
    if [f.name for f in frames]!=[f"{i:04d}.png" for i in range(COUNTS[name])]:
        raise ValueError("missing, duplicated or misnumbered frames for "+name)
    return frames


def inspect_media(name,info):
    if (info["width"],info["height"],info["avg_frame_rate"],int(info["nb_frames"]),info["codec_name"])!=(1920,1080,"24/1",COUNTS[name],"h264"):
        raise ValueError("bad film spec for "+name)

MAP="/Game/Cloud/SkyBridge"
CLIPS={"Body":("Hero","Body"),"Face":("Hero","Face"),
       **{k:(k,"Mesh") for k in ("Wing","Bull","Bird")}}


def job_hash():
    return hashlib.sha256((SAVED/"take.json").read_bytes()).hexdigest()


def anchors_for(row,world):
    x,y,z,roll,pitch,yaw=row["Camera"]
    r,p,a=map(math.radians,[roll,pitch,yaw])
    s,c=math.sin,math.cos
    forward=(c(p)*c(a),c(p)*s(a),s(p))
    right=(s(r)*s(p)*c(a)-c(r)*s(a),s(r)*s(p)*s(a)+c(r)*c(a),-s(r)*c(p))
    up=(-c(r)*s(p)*c(a)-s(r)*s(a),-c(r)*s(p)*s(a)+s(r)*c(a),c(r)*c(p))
    out=[]
    for pos in world:
        delta=[v-b for v,b in zip(pos,[x,y,z])]
        def dot(axis):
            return sum(i*j for i,j in zip(delta,axis))
        if dot(forward)<=0:
            out.append(None)
        else:
            scale=1000*row["lens"]/dot(forward)
            out.append([round(500+scale*dot(right)/36),round(500-scale*dot(up)/20.25)])
    return out


def validate_receipt(receipt,digest):
    points=receipt["anchors"]
    if receipt["sha256"]!=digest or not receipt["engine"].startswith("5.6.") or len(points)!=468:
        raise ValueError("wrong job, engine or anchor length")
    for frame in points:
        if len(frame)!=5 or any(v is not None and (
                len(v)!=2 or not all(type(n) is int for n in v)) for v in frame):
            raise ValueError("bad tracking data")
    for pos in points[HOLD][:2]:
        if not pos or not all(25<x<975 for x in pos):
            raise ValueError("hero or flame not visible at hold")


def probe():
    data=json.loads((SAVED/"take.json").read_bytes())
    verify(data)
    # Encode diagnostic signals driven by the two takes, never publish them.
    with tempfile.TemporaryDirectory(dir=SAVED) as tmp:
        for name in COUNTS:
            out=Path(tmp)/(name+".mp4")
            raw=bytearray()
            for frame in data[name]:
                # Three telemetry bars: focus, camera elevation and focal length.
                for v in [frame["focus"]/1800,(frame["Camera"][2]+1800)/2600,frame["lens"]/85]:
                    width=max(0,min(160,int(v*160)))
                    raw.extend((bytes([222])*width+bytes([23])*(160-width))*30)
            subprocess.run(["ffmpeg","-v","error","-f","rawvideo","-pix_fmt","gray","-s","160x90",
                            "-framerate","24","-i","pipe:0","-vf","scale=1920:1080,format=yuv420p",
                            "-c:v","h264_nvenc","-preset","p5",str(out)],input=raw,check=True)
            check_video(name,out)
            print(name,"NVENC probe only:",COUNTS[name],"frames",job_hash())


def check_video(name,path):
    result=subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
                                    "-show_streams","-of","json",str(path)])
    inspect_media(name,json.loads(result)["streams"][0])

def check():
    verify(json.loads((SAVED/"take.json").read_bytes()))
    exe=Path(os.environ.get("UE_EDITOR","C:/Program Files/Epic Games/UE_5.6/Engine/Binaries/Win64/UnrealEditor.exe"))
    # Don't require extra unused packages; require source assets in the authoring project.
    required=[ROOT/"Content/Cloud/SkyBridge.umap"]
    required.extend(ROOT/"Content/Cloud/Motion"/(film+"_"+part+".uasset")
                    for film in COUNTS for part in CLIPS)
    missing=[str(p.relative_to(ROOT)) for p in required if not p.is_file()]
    print("GPU:",subprocess.check_output(["nvidia-smi","--query-gpu=name,memory.free",
                                        "--format=csv,noheader"],text=True).strip())
    print("UE editor:",exe.is_file(),exe)
    print("Missing:",", ".join(missing) if missing else "none")
    print("Local output volume free GiB:",round(shutil.disk_usage(SAVED).free/(1024**3),2))
    if missing or not exe.is_file():
        raise SystemExit("Not render-ready: install UE 5.6 and migrate the missing map and performance clips.")
    if shutil.disk_usage(SAVED).free<10*1024**3:
        raise SystemExit("Keep 10 GiB free for PNG intermediates, plus UE shader/cache space.")
    return exe


def render():
    exe=check()
    paths=SAVED/"Takes"
    old=set(paths.glob("*/render.json"))
    subprocess.run([str(exe),str(ROOT/"CloudSanctuary.uproject"),"-unattended",
                    "-nosplash","-NoSound","-NoSourceControl",
                    "-ExecutePythonScript="+str(ROOT/"stage.py")],check=True)
    new=set(paths.glob("*/render.json"))-old
    if len(new)!=1:
        raise RuntimeError("No unique successful MRQ receipt. Inspect Saved/Logs.")
    pack(new.pop().parent)


def rgb(path):
    b=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-frames:v","1",
                               "-vf","scale=320:180","-pix_fmt","rgb24","-f","rawvideo","-"])
    if len(b)!=320*180*3 or max(b)-min(b)<12:
        raise ValueError("empty render")
    return b


def pack(take):
    receipt=json.loads((take/"render.json").read_bytes())
    validate_receipt(receipt,job_hash())
    paths={name:frame_paths(name,(take/name).glob("*.png")) for name in COUNTS}
    ref=rgb(paths["sanctuary"][HOLD])
    for index in (0,1,94,95):
        pixels=rgb(paths["whitewing"][index])
        delta=sum(abs(a-b) for a,b in zip(ref,pixels))/len(ref)
        if delta>(5 if index in (0,95) else 12):
            raise ValueError(f"branch seam {index}: {delta:.3f}/255")
    dest=take/"candidate"
    if dest.exists():
        raise FileExistsError(str(dest))
    with tempfile.TemporaryDirectory(dir=take) as tmp:
        dist=Path(tmp)/"dist"
        media=dist/"media"
        media.mkdir(parents=True)
        for name in COUNTS:
            out=media/(name+".mp4")
            with subprocess.Popen(["ffmpeg","-v","error","-f","image2pipe","-framerate","24",
                                   "-vcodec","png","-i","pipe:0","-pix_fmt","yuv420p","-c:v","h264_nvenc",
                                   "-preset","p6","-cq","16","-b:v","0","-movflags","+faststart",str(out)],
                                  stdin=subprocess.PIPE) as proc:
                try:
                    for i,f in enumerate(paths[name]):
                        if name=="whitewing":
                            clip,j=choose_join(i)
                            f=paths[clip][j]
                        proc.stdin.write(f.read_bytes())
                finally:
                    proc.stdin.close()
                if proc.wait():
                    raise RuntimeError("NVENC failed: "+name)
            check_video(name,out)
        (dist/"anchors.mjs").write_text("export const anchors="+json.dumps(receipt["anchors"])+"\n",encoding="utf-8")
        source=(ROOT.parent/"dist/sanctuary.mjs").read_text(encoding="utf-8")
        if source.count("?v=rig1")!=2:
            raise RuntimeError("Recheck web player baseline before replacing cache IDs")
        (dist/"sanctuary.mjs").write_text(source.replace("?v=rig1","?v=ue-"+take.name),encoding="utf-8")
        dist.rename(dest)
    print("Candidate only, not published:",dest)


if __name__=="__main__":
    if len(sys.argv)!=2 or sys.argv[1] not in ("probe","check","render"):
        raise SystemExit("python ue5/worker.py probe|check|render")
    {"probe":probe,"check":check,"render":render}[sys.argv[1]]()
