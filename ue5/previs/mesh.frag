#version 430
uniform sampler2D plate;
uniform int scene;
uniform float t;
in vec2 uv;
in float proximity;
in float eye;
in float dof;
in float lightPower;
out vec4 color;
float bell(vec2 p,vec2 q,vec2 r){
    vec2 d = (p-q)/r;
    return exp(-dot(d,d));
}
vec2 blink(vec2 p, vec2 pupil, float tilt){
    vec2 d = p - pupil;
    float y = d.y-tilt*d.x;
    float a = exp(-pow(abs(t-1.081)*21.,2.));
    float radius = length(vec2(d.x/.0137,y/.011));
    float m = 1.-smoothstep(.64,1.32,radius);
    // Lower both eyelids and change the direction of the gaze.
    p.y += a*m*.018;
    p.x -= eye*m*.0019;
    p.y += eye*m*.001;
    return p;
}
void main(){
    vec2 p=uv;
    vec2 fire;
    float size;
    float flicker=.62+.18*sin(t*25.)+.12*sin(t*40.+1.6)+.08*sin(t*10.);
    if(scene==0){
        fire=vec2(.251,.364);
        size=.027;
        p=blink(p,vec2(.505,.216),.34);
        p=blink(p,vec2(.562,.239),.37);
        p.x+=.0025*sin(24.*p.y-3.*t)*bell(uv,vec2(.181,.22),vec2(.063,.088));
        p.y+=.0017*sin(5.*t)*bell(uv,vec2(.529,.349),vec2(.028,.012));
    } else if(scene==1){
        fire=vec2(.536,.398);
        size=.012;
    } else {
        fire=vec2(.859,.213);
        size=.025;
    }
    vec2 d=(p-fire)/size;
    float hot=exp(-dot(d*vec2(3.,1.),d*vec2(3.,1.)));
    p.x+=hot*size*.15*sin(5.*d.y+18.*t);
    p.y+=hot*size*(flicker-.56)*.42;
    float r=min(6.,max(0.,abs(proximity-dof)-.09)*(scene==0?14.:6.));
    vec3 c=textureLod(plate,p,0.).rgb;
    if(r>.25){
        vec2 off=vec2(.4,.0);
        for(int i=0;i<12;i++){
            off=mat2(-.737,.676,-.676,-.737)*off;
            c+=textureLod(plate,p+off*sqrt(float(i+1)*.52)*r/vec2(1672.,941.),.75).rgb;
        }
        c/=13.;
    }
    c=pow(c,vec3(1.035,1.026,1.012))*lightPower;
    c=c*1.035+vec3(-.012,-.006,.002);
    c+=vec3(1.,.44,.115)*(.16*flicker*exp(-dot(d,d)*.18)+hot*.18);
    if(scene==0){
        c+=vec3(.09,.046,.012)*flicker*bell(uv,vec2(.414,.357),vec2(.28,.29));
        c+=vec3(.09,.065,.034)*pow(max(0.,sin(48.*(uv.x+uv.y*.60)+.8*t)),3.)*
           bell(uv,vec2(.80,.26),vec2(.15,.34))*(1.-proximity);
    }
    color=vec4(c,1.);
}
