#version 430
in vec4 tone;
in float ang;
in float shape;
out vec4 color;
uniform int scene;
void main(){
    vec2 p=(gl_PointCoord-.5)*2.;
    p=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*p;
    p.y*=scene==1?3.4:1.35;
    float d=length(p);
    float weight=1.-smoothstep(.02,1.,d);
    if(shape>.92 && scene!=0){
        weight=1.-smoothstep(.56,.95,d+.18*cos(4.*atan(p.y,p.x)));
    }
    color=vec4(tone.rgb,tone.a*weight);
}
