"""Local OpenGL previs, not an MRQ renderer or a UE render receipt."""
from pathlib import Path
import subprocess
import tempfile

import moderngl as gl
import numpy as np

HERE = Path(__file__).resolve().parent
SIZE = (1920,1080)


def program(ctx, name):
    def shader(ext):
        return (HERE / ('previs/'+name+'.'+ext)).read_text(encoding='utf8')
    return ctx.program(vertex_shader=shader('vert'), fragment_shader=shader('frag'))


def render(plates, shot, path):
    ctx = gl.create_standalone_context(require=430)
    renderer = ctx.info['GL_RENDERER']
    print(renderer, flush=True)
    if 'NVIDIA' not in renderer:
        raise RuntimeError('No local NVIDIA graphics context')
    target = ctx.simple_framebuffer(SIZE,components=3)
    target.use()
    mesh = program(ctx,'mesh')
    dust = program(ctx,'dust')
    mesh['plate'] = 0
    mesh['relief'] = 1
    cells = np.arange(924*518, dtype='i4')
    base = (cells + cells//924)[:,None]
    faces = base + np.array([0,1,925,925,1,926],dtype='i4')
    stage = ctx.vertex_array(mesh, [], ctx.buffer(faces.tobytes()))
    motes = ctx.vertex_array(dust,[])
    ctx.enable(gl.PROGRAM_POINT_SIZE)
    ctx.blend_func = gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        audio = Path(tmp)/'score.wav'
        score(audio)
        args=['ffmpeg','-hide_banner','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080',
              '-framerate','24','-i','pipe:0','-i',str(audio),'-c:a','aac','-b:a','224k',
              '-pix_fmt','yuv420p','-c:v','h264_nvenc','-preset','p6','-cq','15','-b:v','0',
              '-movflags','+faststart','-metadata','title=云海圣城 · 神殿盗灯 | Previs',str(path)]
        with subprocess.Popen(args,stdin=subprocess.PIPE) as enc:
            last = None
            for frame in range(192):
                name, index = shot(frame)
                if name != last:
                    if last:
                        rgb.release()
                        relief.release()
                    pixels, geometry = plates[name]
                    rgb = ctx.texture((1672,941),3,pixels,alignment=1)
                    rgb.build_mipmaps()
                    rgb.repeat_x = rgb.repeat_y = False
                    relief = ctx.texture((924,518),1,geometry,dtype='f4')
                    relief.repeat_x = relief.repeat_y = False
                    rgb.use(0)
                    relief.use(1)
                    scene = ('theft','chase','pause').index(name)
                    mesh['scene'] = dust['scene'] = scene
                    last = name
                    print(frame,name,flush=True)
                ctx.clear(.009,.01,.012,1.,depth=1.)
                ctx.enable(gl.DEPTH_TEST)
                ctx.disable(gl.BLEND)
                mesh['t'] = index/24
                stage.render(gl.TRIANGLES)
                ctx.disable(gl.DEPTH_TEST)
                ctx.enable(gl.BLEND)
                dust['time'] = frame/24
                motes.render(gl.POINTS,vertices=(350,530,460)[scene])
                enc.stdin.write(target.read(components=3,alignment=1))
            enc.stdin.close()
            if enc.wait():
                raise RuntimeError("NVENC failed")
    ctx.release()

def score(path):
    # Original synthesized ambience: metal, footfalls, a horn, and falling air.
    from scipy.signal import butter, sosfilt
    rate=48000
    t=np.arange(rate*8)/rate
    rng=np.random.default_rng(1324)
    phase=2*np.pi
    mix=np.zeros((len(t),2))
    def noise(low, high):
        n=sosfilt(butter(3,[low,high],fs=rate,btype='band',output='sos'),rng.normal(size=len(t)))
        return n/n.std()
    def add(sound, pan=0.):
        mix[:] += sound[:,None]*np.sqrt([1.-pan,1.+pan])
    def hit(at, release, attack=.012):
        dt=np.maximum(t-at,0)
        return (1-np.exp(-dt/attack))*np.exp(-dt/release)
    def wind(at,width):
        return np.exp(-((t-at)/width)**2)
    for side in (-.84,.84):
        add(.016*noise(90,450)*(.75+.34*np.sin(3.2*t+side)+wind(6.4,1.6)),side)
        add(.009*noise(820,5600)*(wind(3.32,.23)+wind(5.57,.28)+.45*wind(7.,1.)),side)
    for freq in [73.416,110.,146.73,220.5]:
        add(.036*np.sin(phase*freq*t)*(.47+wind(2.9,1.42)+wind(5.5,.4)))
    for at,pitch in [(.28,880.),(1.44,1174.65),(2.85,587.32),(5.65,440.)]:
        for k in [1.,2.04,2.82,4.17]:
            add(.055/k*np.sin(phase*pitch*k*t)*hit(at,2./k,.003),-.37)
    for at in [1.79,3.5,4.78,5.47]:
        dt=np.maximum(t-at,0)
        add(.27*hit(at,.44)*np.sin(phase*(43*dt+2.4*(1.-np.exp(-24*dt)))))
        add(.085*noise(43,210)*hit(at,.37))
    for at in [3.61,3.93,4.24,4.53,4.85,5.17]:
        add((.095*noise(85,380)+.026*noise(560,4200))*hit(at,.079,.004))
    for at in [3.4,4.32,5.43]:
        add(.076*noise(55,360)*wind(at,.164))
    for k in range(1,6):
        add(.071/k*np.sin(phase*k*(109.2*t+.66*np.sin(t*2.3)))*wind(2.68,.53),.4)
    add(noise(800,3500)*.018*hit(5.43,.44))
    fade=np.minimum(1.,np.minimum(t*4.,(8.-t)*2.6))
    pcm=(np.tanh(1.38*mix)*fade[:,None]*32000).astype('<i2')
    subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(rate),'-ac','2','-i','pipe:0',
                    str(path)],input=pcm.tobytes(),check=True)
