"""Deterministic UE world-space blocking. Centimetres, +X travel, +Z up, 24 fps."""
from math import atan2, cos, degrees, dist, hypot, isfinite, pi, sin
from pathlib import Path
import hashlib
import json
import sys

FPS, HOLD = 24, 270
COUNTS = {"sanctuary":468, "whitewing":96}


def ease(f, a, b):
    t = min(1., max(0., (f-a)/(b-a)))
    return t*t*(3-2*t)


def curve(f, keys):
    """Non-uniform monotone cubic, continuous velocity, no overshoot at a stop."""
    i = next((i for i in range(len(keys)-1) if f <= keys[i+1][0]), len(keys)-2)
    a,b = keys[i:i+2]
    span = b[0]-a[0]
    t = min(1.,max(0.,(f-a[0])/span))
    def slope(j,k):
        if j==0 or j==len(keys)-1:
            return 0.
        p,q,r = keys[j-1:j+2]
        l = (q[k]-p[k])/(q[0]-p[0])
        h = (r[k]-q[k])/(r[0]-q[0])
        return 2*l*h/(l+h) if l*h>0 else 0.
    return [a[k]+(b[k]-a[k])*t*t*(3-2*t)+span*t*(1-t)*(
        (1-t)*slope(i,k)-t*slope(i+1,k)) for k in range(1,len(a))]


# frame, actor origin x/y/z, roll, pitch, yaw. Body clip must be in-place.
ROOT = [
    (0,0,0,0,0,0,0),(40,0,0,0,0,0,0),(65,58,66,0,0,0,13),
    (84,374,55,0,0,0,-4),(150,2010,-38,0,0,0,0),
    (201,3300,18,0,0,0,0),(224,3890,8,0,0,0,-2),
    (240,4115,0,92,-9,-8,-3),(270,4140,0,93,-10,-10,-4),
    (285,4165,0,86,-11,-14,-4),(310,4320,38,-184,-36,-32,-13),
    (335,4490,92,-952,-57,-45,-23),(357,4735,29,-1350,-11,-9,0),
    (369,4980,0,-1370,3,0,4),(393,5640,56,-1270,12,2,5),
    (438,7010,250,-530,-11,12,9),(467,7760,343,-220,0,4,0)]

# Camera orbit radius, azimuth, height, three look-at offsets, roll, focal length.
# The lens and the subject have separate velocities, including around HOLD.
LENS = [
    (0,110,39,120,47,30,105,0,53),(36,177,18,135,25,15,136,1,45),
    (55,123,5,166,0,0,162,0,63),(78,245,-30,112,0,0,114,-2,35),
    (111,285,-14,36,0,0,70,-3,30),(145,343,1,62,-40,15,110,2,27),
    (170,462,22,75,-75,55,205,4,26),(195,501,55,139,-100,32,184,3,27),
    (223,407,82,120,0,0,105,0,32),(241,353,78,127,0,0,118,-4,31),
    (260,211,39,155,8,4,144,-2,37),(270,155,18,162,15,6,150,0,42),
    (281,203,1,180,0,0,142,1,35),(315,410,-50,496,0,0,91,17,29),
    (339,599,-26,480,0,-50,60,11,26),(369,545,17,159,0,0,47,-5,32),
    (404,690,50,120,95,1,40,4,35),(444,1010,118,197,185,80,64,-3,30),
    (467,1280,167,372,375,90,179,0,28)]


def snap(f, branch=None):
    w = sin(pi*branch/95)**2 if branch is not None and 0<branch<95 else 0.
    turn = w*sin(2*pi*branch/95) if branch is not None else 0.
    x,y,z,roll,pitch,yaw = curve(f,ROOT)
    x+=153*w
    y+=70*turn
    z-=108*w
    hero=[x,y,z,roll+14*w,pitch+12*w,yaw-17*turn]
    r,az,h,dx,dy,dz,tilt,lens = curve(f,LENS)
    r+=501*w
    az=(az+56*turn-9*w)*pi/180
    h+=74*w
    dz-=123*w
    cx,cy=r*cos(az),r*sin(az)
    angle=degrees(atan2(dy-cy,dx-cx))
    angle+=360*round((degrees(az)-180-angle)/360)
    camera=[x+cx,y+cy,z+h,tilt+5*turn,
            degrees(atan2(dz-h,hypot(dx-cx,dy-cy))),angle]
    focus=dist([cx,cy,h],[dx,dy,dz])
    approach=ease(f,75,171)
    arrival=ease(f,119,207)
    catch=ease(f,312,365)
    def near(dx,dy,dz,amount):
        return [x+dx*(1-amount),y+dy*(1-amount),z+dz*(1-amount)]

    # Branch takes over the space immediately underneath the frozen player.
    wing=near(-1560+740*approach,530-395*approach,765-432*approach,w)
    wing[2]-=94*w
    bull=[-1470+4460*arrival,590,1050-956*arrival]
    bird=near(1060,-1260,-1790,catch)
    bird[2]-=104*catch
    tracks={
        "Hero":hero, "Camera":camera, "Wing":wing+[-12*turn,-6*w,0],
        "Bull":bull+[0,0,0], "Bird":bird+[roll*catch,pitch*catch,yaw*catch],
        "focus":focus, "lens":lens-12*w,
    }
    for i in range(9):
        phase=(i*47)%13
        q=max(0,min(2.7,(f-219-phase)/24))
        # Dilate simulation time during the dolly, including the collapse.
        q=min(q,.55)+max(0,q-.55)*.046+max(0,f-282)/30
        q+=w*.3
        lane=i%3-1
        tracks["Stone%02d"%i]=[3900+200*(i//3)+90*q,lane*(202+85*q),
                               (60+phase*16)*q-360*q*q,42*lane*q,11*phase*q,15*lane*q]
    return {k:[round(x,5) for x in v] if isinstance(v,list) else round(v,5)
            for k,v in tracks.items()}


def plan():
    return {"fps":FPS,"hold":HOLD,"format":1,
            "sanctuary":[snap(i) for i in range(468)],
            "whitewing":[snap(HOLD,i) for i in range(96)]}


def validate(data):
    if (data["fps"],data["hold"],data["format"])!=(FPS,HOLD,1):
        raise ValueError("unexpected timebase")
    for name,count in COUNTS.items():
        clip=data[name]
        if len(clip)!=count:
            raise ValueError(name+" duration")
        for i,row in enumerate(clip):
            if row.keys()!=clip[0].keys() or not 18<=row["lens"]<=100 or not 35<row["focus"]<3000:
                raise ValueError(f"{name} invalid lens at {i}")
            for k,pose in row.items():
                if k in ("lens","focus"):
                    continue
                if len(pose)!=6 or not all(map(isfinite,pose)):
                    raise ValueError(f"{name} invalid {k} at {i}")
                if i and k in ("Hero","Camera"):
                    before=clip[i-1][k]
                    if dist(before[:3],pose[:3])>115 or dist(before[3:],pose[3:])>16:
                        raise ValueError(f"{name} discontinuous {k} at {i}")
    if not data["whitewing"][0]==data["whitewing"][-1]==data["sanctuary"][HOLD]:
        raise ValueError("detour join mismatch")


if __name__=="__main__":
    job=plan()
    validate(job)
    payload=json.dumps(job,sort_keys=True,allow_nan=False,separators=(",",":")).encode()
    Path(sys.argv[1]).write_bytes(payload)
    print(hashlib.sha256(payload).hexdigest(), "468+96 frames, hold 270")
