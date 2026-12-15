"""Build the portable macOS player from verified Node archives and the Windows media manifest."""
from pathlib import Path
import hashlib, plistlib, re, shutil, struct, sys, tarfile, zipfile

root = Path(__file__).resolve().parents[1]
desktop = root/'desktop'
art = root/'artifacts'
runtime = Path(sys.argv[1]) if len(sys.argv)>1 else art
checks = {
    'arm64':'e1a97e14c99c803e96c7339403282ea05a499c32f8d83defe9ef5ec66f979ed1',
    'x64':'dfd0dbd3e721503434df7b7205e719f61b3a3a31b2bcf9729b8b91fea240f080'
}
manifest = (desktop/'setup.nsi').read_text(encoding='utf8')
version = re.search(r'"DisplayVersion" "([0-9.]+)"', manifest)[1]
files = re.findall(r'^\s*File "\.\.\\dist\\([^"]+)"', manifest, re.M)
if not files or not re.fullmatch(rb'[0-9a-f]{64}', (art/'access.key').read_bytes()):
    raise ValueError('Missing player files or existing release pass')
app = '云海圣城.app/Contents/'
output = art/'CloudSanctuary-Mac.zip'
def entry(name, executable=False, stored=False):
    item = zipfile.ZipInfo(app+name)
    item.create_system = 3
    item.external_attr = (0o100755 if executable else 0o100644) << 16
    item.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
    return item

def icon():
    # Wrap existing PNG renditions in an ICNS, without resampling the badge.
    records = b''
    for path in (root/'dist/media/city-icon.png',root/'production/city-badge.png'):
        png = path.read_bytes()
        width,height = struct.unpack('>II',png[16:24])
        tag = {128:b'ic07',256:b'ic08',512:b'ic09',1024:b'ic10'}.get(width)
        if width==height and tag:
            records += tag + struct.pack('>I',len(png)+8) + png
    if not records:raise ValueError('Missing icon')
    return b'icns'+struct.pack('>I',len(records)+8)+records

plist = dict(CFBundleName='云海圣城',CFBundleDisplayName='云海圣城',CFBundleExecutable='CloudSanctuary',
    CFBundleIconFile='city.icns',CFBundleIdentifier='app.cloudsanctuary.player',CFBundlePackageType='APPL',
    CFBundleShortVersionString=version,CFBundleVersion=version,CFBundleInfoDictionaryVersion='6.0',
    LSMinimumSystemVersion='13.5', LSUIElement=True, NSHighResolutionCapable=True)
temp = output.with_suffix('.zip.part')
with zipfile.ZipFile(temp,'w') as z:
    z.writestr(entry('Info.plist'),plistlib.dumps(plist))
    z.writestr(entry('Resources/city.icns'),icon())
    z.writestr(entry('MacOS/CloudSanctuary',True),(desktop/'mac-launch.sh').read_bytes().replace(b'\r\n',b'\n'))
    for arch,sha in checks.items():
        package = 'node-v24.18.0-darwin-'+arch
        file = runtime/(package+'.tar.gz')
        with file.open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()!=sha:raise ValueError('Unexpected runtime: '+arch)
        with tarfile.open(file,'r:gz') as tar:
            with tar.extractfile(package+'/bin/node') as src, z.open(entry('MacOS/node-'+arch,True),'w') as dst:
                shutil.copyfileobj(src,dst)
            if arch=='arm64':
                z.writestr(entry('Resources/node.LICENSE.txt'),tar.extractfile(package+'/LICENSE').read())
    for file in files:
        name = file.replace('\\','/')
        with (root/'dist'/name).open('rb') as src,z.open(entry('Resources/'+name,stored=name.startswith('media/')),'w') as dst:
            shutil.copyfileobj(src,dst)
    for path in [desktop/'host.mjs',art/'access.key']:
        z.writestr(entry('Resources/'+path.name),path.read_bytes())
    z.writestr('使用说明.txt', '云海圣城 '+version+' · macOS 13.5 及以上，Apple 芯片和 Intel\n'
        '解压后把「云海圣城.app」拖入「应用程序」，双击打开。优先使用已安装的 Google Chrome，否则使用系统默认浏览器。无需安装 Node。\n'
        '首次安装或升级后，默认从片头开始。可点下方「继续游戏」找回旧进度。本版有进度后，优先「继续游戏」，也可选「从头开始」。\n'
        '主片和三段互动可离线观看。拖动眼睛光点、按住莲灯或点指尖。点空白或空格暂停。关闭游戏后本地播放服务约三分钟退出。\n'
        '正片音轨随暂停、凝时同步暂停。每台设备首次联网启用有 20 次旁白对话和 6 次救援视频提交，按设备摘要记账，重装游戏或升级沿用余额。提交视频需确认。存档保存在本机浏览器。本测试包尚未签名和公证。\n')
temp.replace(output)
print(output,output.stat().st_size)
