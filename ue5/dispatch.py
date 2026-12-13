"""Trusted local code goes up; only a verified, deterministic JSON document comes back."""
from getpass import getpass
import hashlib
from io import BytesIO
from zipfile import ZipFile
import json
from pathlib import Path
import sys
from uuid import uuid4

import paramiko
from worker import verify, ROOT


def dispatch(host, user, password=None):
    path = "/opt/boundary-film/ue5/jobs/"+uuid4().hex
    with paramiko.SSHClient() as client:
        client.load_system_host_keys()
        client.connect(host, username=user, password=password, timeout=15,
                       allow_agent=not password, look_for_keys=not password)

        def run(command):
            _,stdout,stderr=client.exec_command(command,timeout=40)
            result=stdout.read().decode()
            if stdout.channel.recv_exit_status():
                raise RuntimeError(stderr.read().decode()[:500])
            return result

        run(f"install -d -m 700 {path}")
        with client.open_sftp() as sftp:
            for filename in ("take.py","test_take.py","motion.py","test_motion.py"):
                sftp.put(str(ROOT/filename),path+"/"+filename)
            result=run(f"cd {path} && umask 077 && python3 -B -m unittest test_take test_motion && nice -n 10 python3 -B take.py take.json && nice -n 10 python3 -B motion.py performance.zip take.json && sha256sum performance.zip")
            with sftp.open(path+"/take.json","rb") as f:
                payload=f.read(2_000_001)
            with sftp.open(path+"/performance.zip","rb") as f:
                motion=f.read(4_000_001)
        if len(motion)>4_000_000 or hashlib.sha256(motion).hexdigest()!=result.splitlines()[-1].split()[0]:
            raise ValueError("bad motion checksum")
        with ZipFile(BytesIO(motion)) as archive:
            expected={name+"_"+k+".bvh" for name in ("sanctuary","whitewing") for k in ("Body","Bird","Wing","Bull")}
            expected.update(["sanctuary_Face.csv","whitewing_Face.csv","take.json"])
            if set(archive.namelist())!=expected or len(archive.infolist())!=len(expected) or any(
                    i.file_size>3_000_000 for i in archive.infolist()):
                raise ValueError("unexpected assets in motion archive")
            if archive.testzip() or archive.read("take.json")!=payload:
                raise ValueError("motion archive does not match the job")
        if len(payload)>2_000_000 or hashlib.sha256(payload).hexdigest()!=result.split()[0]:
            raise ValueError("bad transport checksum")
        verify(json.loads(payload))
        out=ROOT/"Saved"/"take.json"
        out.parent.mkdir(parents=True,exist_ok=True)
        tmp=out.with_suffix(".part")
        tmp.write_bytes(payload)
        tmp.replace(out)
        (out.parent/"performance.zip").write_bytes(motion)
        print(path,result.strip(),"locally verified",flush=True)


if __name__=="__main__":
    dispatch(sys.argv[1],sys.argv[2],getpass("Authenticate: ") if "--prompt" in sys.argv else None)
