from pathlib import Path
import subprocess
import numpy as np

def score():
    # Original synthesized ambience: metal, footfalls, a horn, and a pursuing winged elephant.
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

    for side in (-.9,.9):
        add(.016*noise(78,374)*(.58+.11*np.sin(3.3*t+side)+wind(4.1,.6)+wind(6.5,1.8)),side)
        add(.010*noise(470,4900)*(.28+wind(1.43,.22)+wind(4.75,.37)+wind(6.25,2.)),side)
    # Resonant hall and a small metal lamp being lifted.
    for at,pitch in [(.04,293.66),(.92,1174.65),(1.05,880.),(4.735,440.)]:
        for k in [1.,2.04,2.82,4.17]:
            add(.052/k*np.sin(phase*pitch*k*t)*hit(at,2.65/k,.003),-.38)
    for f in [73.416,110.,146.73,220.5]:
        add(.043*np.sin(phase*f*t)*(.40+wind(1.6,1.13)+wind(4.83,.88)+wind(7.3,.52)))
    for at in [.52,1.52,3.40,4.70,6.48,7.28,7.87]:
        dt=np.maximum(t-at,0)
        add(.219*hit(at,.48)*np.sin(phase*(43*dt+2.4*(1.-np.exp(-24*dt)))))
        add(.060*noise(43,210)*hit(at,.37))
    # Alternating stone impacts. The reflected sound drops away at the gate.
    slap = noise(128,630)
    grit = noise(630,5800)
    steps = [1.55,1.86,2.11,2.31,2.51,2.72,2.94,3.16,3.36,3.585,3.79,4.,4.15,4.33,4.51,4.68,
             4.91,5.17,5.44,5.68,5.92,6.17,6.4,6.64,6.87,7.11,7.32,7.57,7.81]
    for i,at in enumerate(steps):
        level=(.39+.62*np.exp(-((at-2.12)/1.25)**2))*rng.uniform(.82,1.1)
        foot=(.17*slap*hit(at,.056,.003)+.076*grit*hit(at+.005,.027,.001))
        add(foot*level,(-1)**i*.16)
        if at<3.34:
            add(np.roll(foot,3900)*.25,(-1)**i*-.44)
            add(np.roll(foot,7700)*.13,(-1)**i*.60)

    # Distant call and building brass, then two wing beats moving across the stereo field.
    for k in range(1,6):
        add(.051/k*np.sin(phase*k*(109.2*t+.65*np.sin(t*2.3)))*wind(.66,.36),.36)
        add(.076/k*np.sin(phase*k*(146.6*t+.32*np.sin(t*2.)))*wind(4.97,.89),-.3)
        add(.053/k*np.sin(phase*k*(221*t+.95*np.sin(t*3.55)))*wind(6.99,.514),-.56)
    for at,pan in [(6.23,-.88),(7.19,-.46),(7.84,.59)]:
        add(.096*noise(48,240)*wind(at,.158),pan)
        add(.047*noise(240,810)*wind(at-.062,.111),pan)
        add(.015*noise(1260,6300)*wind(at+.02,.18),pan)
    fade=np.minimum(1.,np.minimum(t*15.,(8.-t)*8.))
    pcm=(np.tanh(1.29*mix)*fade[:,None]*31200).astype('<i2')
    return pcm.tobytes()


def soundtrack():
    """Carry a D/A motif from the opening across the five cuts; do not loop the opening."""
    from scipy.signal import butter, sosfilt
    sr = 48000
    rng = np.random.default_rng(731)
    t = np.arange(48*sr)/sr
    mix = np.zeros((len(t),2))
    mix[:8*sr] = np.frombuffer(score(),'<i2').reshape(-1,2)/32768
    tau = 2*np.pi
    def layer(at,dur,signal,pan=0.):
        i=int(at*sr)
        x=t[i:i+int(sr*dur)]-at
        buf=signal(x)*np.clip(x/.009,0,1)*np.clip((dur-x)/.08,0,1)
        mix[i:i+len(x)]+=buf[:,None]*np.sqrt([1-pan,1+pan])
    def noise(x,lo,hi):
        n=sosfilt(butter(3,[lo,hi],fs=sr,btype='band',output='sos'),rng.normal(size=len(x)))
        return n/n.std()
    def swell(x,d):
        return np.sin(np.pi*x/d)**2
    for pan in [-.76,.76]:
        layer(7.1,41,lambda x:(.012*noise(x,90,640)+.004*noise(x,710,5300))*
              np.minimum(x,1)*(1+.37*np.sin(.92*x)+2*np.exp(-((x-27)/2.1)**2)),pan)
    # Drone, rising tension, pitch suspended as the bridge falls, bright harmonic resolution.
    for i,(at,d,chord) in enumerate([
        (7,6,[73.42,110,220]),(10,7,[65.4,98,146.8]),(14,8,[55,82.4,116.5]),
        (18,8,[58.27,87.3,130.8]),(22,7,[73.42,110,146.83]),(26,8,[110,164.8,220]),
        (31,7,[55,82.4,110]),(35,7,[58.27,116.5,146.83,174.6]),(39,7,[65.4,98,130.8,164.8]),
        (43,5,[73.42,110,146.83,220,293.66,369.99])]):
        for j,f in enumerate(chord):
            for side in [-1,1]:
                layer(at,d,lambda x:.036*swell(x,d)*sum(np.sin(tau*k*(x*(f+side*.28)+.06*np.sin(x*4)))/k**1.6
                                                        for k in range(1,6)),side*.63)
    for i,at in enumerate(np.r_[np.arange(8.,13.,.244),np.arange(13.5,18.9,.23),np.arange(19.4,23.65,.26)]):
        layer(at,.22,lambda x:np.exp(-20*x)*(.092*noise(x,115,460)+.034*noise(x,720,3750)),(-1)**i*.21)
    for at in [8.2,9.6,11.5,13.,14.7,16.05,17.65,18.96,19.29,20.8,22.83,23.62,24.27,31.98,36.6,39.95,42.,44.6]:
        amp=.36 if at in (18.96,23.62,39.95) else .155
        layer(at,1.9,lambda x:amp*np.exp(-x*2.9)*(np.sin(tau*(43*x+2.5*(1-np.exp(-28*x))))+.38*noise(x,45,186)))
    for at,d in [(7.5,1.4),(12.45,1.1),(17.5,1.6),(18.85,2),(22.5,2.1),(30.9,3),(35.2,2.6),(39,2),(41.15,1.6),(43,2),(45,2)]:
        for pan in (-.75,.75):
            layer(at+.12*pan,d,lambda x:swell(x,d)*(.048*noise(x,50,270)+.011*noise(x,500,3600)),pan)
    for at in [18.96,20.4,22.65,23.1,23.77,24.2]:
        for _ in range(8):
            layer(at+rng.uniform(0,.5),.52,lambda x:.046*noise(x,180,3100)*np.exp(-14*x),rng.uniform(-.8,.8))
    for i,at in enumerate([9.2,12.9,15.1,15.45,15.8,17.7,23.94,25.6,28.1,29.7,31.4,35.7,38.9,41,42.5,44,44.6,45.4,46.15]):
        f=[587.33,440,293.66,440,587.33,220][i%6]
        layer(at,3.,lambda x:.054*np.exp(-1.4*x)*sum(np.sin(tau*k*f*x)/k for k in (1,2.008,3.14,5.2)),.48*(-1)**i)
    mix*=np.clip((48-t)/1.25,0,1)[:,None]
    return (np.tanh(mix)*32200).astype('<i2').tobytes()

if __name__=='__main__':
    import argparse,json
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    inputs=['CloudSanctuary-theft-8s-original.mp4']+['six-'+a+'.mp4' for a in ('chase','storm','bridge','fall','rescue')]
    cmd=['ffmpeg','-v','error','-n','-xerror']
    graph=''
    for i,name in enumerate(inputs):
        src=str(args.source/name)
        s=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_streams','-of','json',src]))['streams'][0]
        if (s['width'],s['height'],s['avg_frame_rate'])!=(1920,1080,'24/1') or int(s['nb_frames']) not in (192,193):
            raise ValueError(name)
        cmd+=['-i',src]
        graph+=f'[{i}:v]trim=end_frame=192,setpts=PTS-STARTPTS[v{i}];'
    graph+=''.join(f'[v{i}]' for i in range(6))+'concat=n=6:v=1:a=0[film]'
    cmd+=['-f','s16le','-ar','48000','-ac','2','-i','pipe:0','-filter_complex',graph,'-map','[film]','-map','6:a',
          '-c:v','h264_nvenc','-preset','p6','-rc','vbr','-cq','19','-b:v','9800k','-maxrate','13M','-bufsize','23M',
          '-g','24','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','-map_metadata','-1',
          '-metadata','title=云海圣城 · 灯火归途',str(args.out)]
    subprocess.run(cmd,input=soundtrack(),check=True)
