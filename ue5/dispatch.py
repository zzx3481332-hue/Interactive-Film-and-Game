"""Trusted local code goes up; only a verified, deterministic JSON document comes back."""
from getpass import getpass
import hashlib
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
            for filename in ("take.py","test_take.py"):
                sftp.put(str(ROOT/filename),path+"/"+filename)
            result=run(f"cd {path} && umask 077 && python3 -B test_take.py && nice -n 10 python3 -B take.py take.json")
            with sftp.open(path+"/take.json","rb") as f:
                payload=f.read(2_000_001)
        if len(payload)>2_000_000 or hashlib.sha256(payload).hexdigest()!=result.split()[0]:
            raise ValueError("bad transport checksum")
        verify(json.loads(payload))
        out=ROOT/"Saved"/"take.json"
        out.parent.mkdir(parents=True,exist_ok=True)
        tmp=out.with_suffix(".part")
        tmp.write_bytes(payload)
        tmp.replace(out)
        print(path,result.strip(),"locally verified",flush=True)


if __name__=="__main__":
    dispatch(sys.argv[1],sys.argv[2],getpass("Authenticate: ") if "--prompt" in sys.argv else None)
