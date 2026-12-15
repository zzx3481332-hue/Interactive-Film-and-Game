"""Offline archive checks. This does not launch macOS or replace a Mac smoke test."""
from pathlib import Path
import plistlib, struct, zipfile, hashlib

root = Path(__file__).resolve().parents[1]
app = '云海圣城.app/Contents/'
with zipfile.ZipFile(root/'artifacts/CloudSanctuary-Mac.zip') as z:
    assert not z.testzip()
    info = plistlib.loads(z.read(app+'Info.plist'))
    assert info['CFBundleShortVersionString'] == info['CFBundleVersion'] == '1.1.8'
    assert info['CFBundlePackageType'] == 'APPL'
    assert z.read(app+'Resources/'+info['CFBundleIconFile'])[:4] == b'icns'
    main = app+'MacOS/'+info['CFBundleExecutable']
    assert z.read(main).startswith(b'#!/bin/sh\n')
    assert z.getinfo(main).external_attr >> 16 & 0o111
    for arch, cpu in [('arm64', 0x100000c), ('x64', 0x1000007)]:
        binary = app+'MacOS/node-'+arch
        assert z.getinfo(binary).external_attr >> 16 & 0o111
        with z.open(binary) as f:
            assert struct.unpack('<II', f.read(8)) == (0xfeedfacf, cpu)
    for p in ['host.mjs', 'hold.mjs', 'hold.html','hold-story.mjs','media/cloudhold.mp4','media/touch3.mp4','media/touch2.mp4','media/touch1.mp4','media/title-theme.mp3','media/city-v2.mp4','media/city-v2.jpg','access.key']:
        folder = 'desktop' if p == 'host.mjs' else 'artifacts' if p == 'access.key' else 'dist'
        with open(root/folder/p,'rb') as a, z.open(app+'Resources/'+p) as b:
            assert hashlib.file_digest(a,'sha256').digest()==hashlib.file_digest(b,'sha256').digest(),p
    assert not any(n.endswith(('.exe','.env','.pem','server.mjs','jobs.mjs')) for n in z.namelist())
print('PASS ZIP, app metadata, icon, executable modes, two Mach-O slices, player and original media')
