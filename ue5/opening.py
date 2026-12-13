"""Previs only: private remote source -> local GPU -> separately named preview."""
import argparse
from getpass import getpass
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
from uuid import uuid4

ROOT = Path(__file__).resolve().parent
SAVED = ROOT / "Saved"
ART = {
    "theft":"1b16fbd42190b2f7ddc36ff1718b050f7073beca884d27966377ac2520c4f2e7",
    "chase":"545ecbe5d1dfb039d1115c08ce15d0e8daf6fc9aaf12a5787af8c017456fc870",
    "pause":"91e7d4b40fdfb1092f98627a59e8c0529e8a149698fb3778512ebc4d9724f95e"
}
WEIGHTS = "afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c"
GEOMETRY = {
    "theft": "e236ef1a2f1c07f985d2a0dc649a1e0a678fb19914a872234bfdd8e281dcb67e",
    "chase": "29d8a3545baf18a22b616edd71c4555b9de914507a6e6fbe748a40b7309b0aae",
    "pause": "ad4801723cbf1fa409bab6cda029b0e276ae8d92c49db1de2c3c018daaf2ee5e"
}


def checked(data, expected):
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError("unverified asset")
    return data


def shot(frame):
    if not 0 <= frame < 192:
        raise ValueError("outside timeline")
    if frame < 84:
        return "theft", frame
    if frame < 132:
        return "chase", frame - 84
    return "pause", frame - 132


def check_output(streams):
    v = next((s for s in streams if s['codec_type'] == 'video'), {})
    a = next((s for s in streams if s['codec_type'] == 'audio'), {})
    spec = dict(codec_name='h264', width=1920, height=1080, avg_frame_rate='24/1',
                nb_read_frames='192', pix_fmt='yuv420p')
    if any(v.get(k) != value for k, value in spec.items()):
        raise ValueError('bad preview frames')
    if a.get('codec_name') != 'aac' or a.get('channels') != 2 or abs(float(a.get('duration',0))-8) > .05:
        raise ValueError('missing or truncated sound')


def pull(sftp, folder, name, digest, maximum):
    path = folder + "/" + name
    size = sftp.stat(path).st_size
    if not 0 < size <= maximum:
        raise ValueError(name)
    with sftp.open(path, "rb") as f:
        f.prefetch(size, max_concurrent_requests=48)
        data = checked(f.read(size), digest)
    print("verified", name, size, flush=True)
    return data


def project(sftp, folder, prepare):
    # Only consume known data. No Python or other executables from the server.
    import numpy as np
    from PIL import Image
    import onnxruntime as ort
    import cv2

    def estimator():
        raw = pull(sftp,folder,'depth.onnx',WEIGHTS,100_000_000)
        opt = ort.SessionOptions()
        opt.enable_mem_pattern = False
        session = ort.InferenceSession(raw, sess_options=opt, providers=["DmlExecutionProvider","CPUExecutionProvider"])
        print("geometry",session.get_providers(),session.get_inputs()[0].shape,flush=True)
        return session

    session = None
    plates = {}
    for name, digest in ART.items():
        raw = pull(sftp,folder,'art/cloud/'+name+'.png',digest,4_000_000)
        with Image.open(io.BytesIO(raw)) as src:
            if src.size != (1672,941):
                raise ValueError('unexpected source size')
            rgb = src.convert('RGB')
        mesh = folder+'/'+name+'.f32'
        if prepare:
            session = session or estimator()
            dims = session.get_inputs()[0].shape
            size = (dims[3],dims[2]) if all(isinstance(v,int) for v in dims[2:]) else (924,518)
            x = np.asarray(rgb.resize(size,Image.Resampling.BICUBIC),np.float32) / 255
            x = ((x - [.485,.456,.406])/[.229,.224,.225]).astype('f')
            z = session.run(None,{session.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0].squeeze()
            if z.ndim != 2 or not np.isfinite(z).all() or z.max()-z.min()<1e-5:
                raise ValueError('invalid projection')
            near,far = np.percentile(z,[99.85,.2])
            surface = cv2.resize(np.clip((z-far)/(near-far),0,1),(924,518))
            buf = surface.astype('<f4').tobytes()
            sha = hashlib.sha256(buf).hexdigest()
            print('surface:',name,sha, 'at 25,50,75%:',np.round(surface[260,231::231],3),flush=True)
            sftp.putfo(io.BytesIO(buf),mesh+'.'+sha)
        else:
            sha = GEOMETRY[name]
            buf = pull(sftp,folder,name+'.f32.'+sha,sha,924*518*4)
        if len(buf) != 924*518*4:
            raise ValueError('bad geometry')
        plates[name] = (rgb.tobytes(),buf)
    return plates


def main():
    import paramiko
    parser = argparse.ArgumentParser()
    parser.add_argument('host')
    parser.add_argument('user')
    parser.add_argument('folder')
    parser.add_argument('--prompt', action='store_true')
    parser.add_argument('--prepare',action='store_true')
    args = parser.parse_args()
    with paramiko.SSHClient() as c:
        c.load_system_host_keys()
        c.connect(args.host,username=args.user,password=getpass('SSH: ') if args.prompt else None,
                  allow_agent=not args.prompt,look_for_keys=not args.prompt,timeout=15)
        c.get_transport().set_keepalive(10)
        with c.open_sftp() as sftp:
            sftp.get_channel().settimeout(60)
            plates = project(sftp,args.folder,args.prepare)
            if args.prepare:
                return
            from opening_gl import render
            out = SAVED / ('Opening-'+uuid4().hex[:10])
            out.mkdir(parents=True)
            video = out / "CloudSanctuary-opening-previs.mp4"
            render(plates, shot, video)
            meta = subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams',
                                            '-of','json',str(video)])
            check_output(json.loads(meta)['streams'])
            digest = hashlib.sha256(video.read_bytes()).hexdigest()
            dest = args.folder+'/'+out.name+'.mp4'
            sftp.put(str(video),dest+'.part')
            pull(sftp,args.folder,out.name+'.mp4.part',digest,100_000_000)
            sftp.rename(dest+'.part',dest)
            print(video,dest,digest)


if __name__ == '__main__':
    main()
