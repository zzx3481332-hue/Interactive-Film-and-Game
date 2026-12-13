"""Editable blocking animation. BVH in cm: Y up, +Z forward; no baked world travel."""
from math import cos, sin, pi
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys

from take import COUNTS, FPS, HOLD, ease

channels=("Body","Face","Wing","Bull","Bird")
SIDES=(("Left",-1),("Right",1))


def skeleton(rig):
    bones={"Hips":(None,(0,0,0))}
    def bone(parent,name,x,y,z):
        bones[name]=(parent,(x,y,z))
        return name
    if rig=="Body":
        p="Hips"
        for node,h in [("Spine",10),("Spine1",15),("Spine2",15),("Neck",13),("Head",11)]:
            p=bone(p,node,0,h,0)
        for side,s in SIDES:
            p=bone("Spine2",side+"Shoulder",6*s,7,0)
            p=bone(p,side+"Arm",14*s,0,0)
            p=bone(p,side+"ForeArm",31*s,0,0)
            hand=bone(p,side+"Hand",26*s,0,0)
            for j,finger in enumerate(["Thumb","Index","Middle","Ring","Pinky"]):
                p=hand
                for k in range(3):
                    p=bone(p,side+"Hand"+finger+str(k+1),s*([5 if j==0 else 9,3.6,2.4][k]),
                           0,4-j*1.9 if k==0 else 0)
            p=bone("Hips",side+"UpLeg",10*s,-3,0)
            p=bone(p,side+"Leg",0,-44,0)
            p=bone(p,side+"Foot",0,-43,0)
            bone(p,side+"ToeBase",0,-8,16)
    else:
        p=bone("Hips","Chest",0,10,50)
        p=bone(p,"Neck",0,28,30)
        bone(p,"Head",0,10,32)
        if rig=="Wing":
            p="Head"
            for i in range(6):
                p=bone(p,"Trunk"+str(i),0,-22,6)
        for side,s in SIDES:
            if rig!="Bull":
                p=bone("Chest",side+"WingBase",s*53,15,0)
                p=bone(p,side+"WingMid",s*153,0,-22)
                bone(p,side+"WingTip",s*191,0,-25)
            for limb in (["Back"] if rig=="Bird" else ["Front","Back"]):
                n=side+limb
                p=bone("Hips",n+"Thigh",s*35,-13,52 if limb=="Front" else -52)
                p=bone(p,n+"Shin",0,-51,0)
                bone(p,n+"Foot",0,-53,0)
    return bones


def perform(kind,film,index):
    side=film=="whitewing"
    f=HOLD if side else index
    w=sin(pi*index/95)**2 if side and 0<index<95 else 0
    drift=w*sin(index*pi*2/95)
    t=f/FPS
    grab=ease(f,18,36)
    jump=ease(f,218,242)
    sprint=ease(f,53,85)*(1-jump)
    dive=ease(f,279,335)
    seated=ease(f,342,370)
    leap=jump*(1-seated)
    turn=ease(f,36,54)-ease(f,66,90)
    phase=(f-81)*pi*2/13.1
    step=sin(phase)*sprint
    if kind=="Face":
        blink=max(0,1-min(abs(f-k) for k in (43,140,222,352,421))/2.6)
        return {"eyeBlinkLeft":blink,"eyeBlinkRight":blink,"browInnerUp":.14+.4*turn+.23*leap,
                "jawOpen":.05+.14*sprint+.22*leap+.05*drift,"browDownRight":.26*sprint,
                "eyeLookUpLeft":.35*jump,"eyeLookUpRight":.35*jump}

    if kind!="Body":
        a=2*pi*t*(.79 if kind=="Wing" else 1.11)+drift*4
        motion={"Hips":[0,0,0],"Chest":[0,3*sin(a),3*cos(a)],
                "Neck":[0,-5*sin(a),0],"Head":[2*sin(a),5*cos(a),-10*w]}
        for name,s in SIDES:
            motion[name+"WingBase"]=[s*(8+31*sin(a)),5*cos(a),-s*8]
            motion[name+"WingMid"]=[s*17*sin(a-.74),0,-s*6]
            motion[name+"WingTip"]=[s*13*sin(a-1.24),0,s*9]
            for limb in ("Front","Back"):
                n=name+limb
                lift=s*sin(a*pi/2)*(1 if limb=="Front" else -1)
                motion[n+"Thigh"]=[0,24*lift+18,0]
                motion[n+"Shin"]=[0,16-19*lift,0]
                motion[n+"Foot"]=[0,10*lift,0]
        for i in range(6):
            motion["Trunk"+str(i)]=[5*sin(a-.28*i),-8+3*cos(a-i*.4)-8*w,0]
        return motion
    p={"Hips":[4*step,-5*sprint,9*step],
       "Spine":[-4*step,8*sprint+13*ease(f,5,25)*(1-ease(f,40,56)),0],
       "Spine1":[0,5*sprint+5*seated,3*step],"Spine2":[-4*leap,4*step,-17*step-14*turn],
       "Neck":[0,-6*sprint,-20*turn],"Head":[-4*step,-11*leap+6*seated,-29*turn+17*drift]}
    for name,s in SIDES:
        swing=s*step
        tuck=max(0,s*cos(phase))*sprint
        p[name+"UpLeg"]=[s*(5+23*seated+6*leap),-18*sprint-48*swing+(-78 if s>0 else 13)*leap-72*seated,0]
        p[name+"Leg"]=[0,6+55*tuck+(48 if s>0 else 93)*leap+79*seated,0]
        p[name+"Foot"]=[0,9+17*tuck+16*leap,0]
        p[name+"Shoulder"]=[s*(2+7*leap),0,0]
        if s>0:
            # Right hand protects the flame while the free arm counters the stride.
            extend=grab*(1-ease(f,41,75))+leap
            p[name+"Arm"]=[-78+28*extend,0,-18*grab-33*extend]
            p[name+"ForeArm"]=[0,0,-74*grab+53*extend]
            p[name+"Hand"]=[9*grab,-14*grab,17*grab]
        else:
            p[name+"Arm"]=[76-65*leap,0,-40*swing-23*leap+23*seated]
            p[name+"ForeArm"]=[0,0,10+76*sprint+16*leap+43*seated]
        for finger in ("Thumb","Index","Middle","Ring","Pinky"):
            for j in range(3):
                curl=(.82*grab if s>0 else .49*sprint)+.09
                p[name+"Hand"+finger+str(j+1)]=[-s*curl*[47,63,39][j],0,s*30 if finger=="Thumb" else 0]
    return p


def bvh(kind,film):
    nodes=skeleton(kind)
    lines=["HIERARCHY"]
    order=[]
    def emit(key,indent):
        order.append(key)
        parent,offset=nodes[key]
        head="JOINT " if parent else "ROOT "
        prefix="3" if parent else "6 Xposition Yposition Zposition"
        lines.extend(indent+s for s in [head+key,"{","  OFFSET %g %g %g"%offset,
                                      "  CHANNELS "+prefix+" Zrotation Xrotation Yrotation"])
        kids=[n for n,(p,_) in nodes.items() if p==key]
        for n in kids:
            emit(n,indent+"  ")
        if not kids:
            lines.extend(indent+s for s in ["  End Site","  {","    OFFSET 0 1 0","  }"])
        lines.append(indent+"}")
    emit("Hips","")
    lines+=["MOTION",f"Frames: {COUNTS[film]}",f"Frame Time: {1/FPS:.10f}"]
    for i in range(COUNTS[film]):
        pose=perform(kind,film,i)
        frame=[0,98 if kind=="Body" else 0,0]
        for name in order:
            frame.extend(pose.get(name,[0,0,0]))
        lines.append(" ".join(f"{v:.5f}" for v in frame))
    return "\n".join(lines)+"\n"


if __name__=="__main__":
    with ZipFile(sys.argv[1],"w",compression=ZIP_DEFLATED) as out:
        for film,count in COUNTS.items():
            for part in channels:
                name=film+"_"+part
                if part=="Face":
                    rows=[perform(part,film,i) for i in range(count)]
                    csv="frame,"+",".join(rows[0])+"\n"
                    csv+="".join(str(i)+","+",".join(f"{v:.5f}" for v in row.values())+"\n"
                                 for i,row in enumerate(rows))
                    out.writestr(name+".csv",csv)
                else:
                    out.writestr(name+".bvh",bvh(part,film))
        out.write(Path(sys.argv[2]),"take.json")
