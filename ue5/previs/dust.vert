#version 430
uniform float time;
uniform int scene;
out vec4 tone;
out float ang;
out float shape;
float rnd(int i) {
    uint x=uint(i)*747796405u+2891336453u;
    uint word=((x>>((x>>28u)+4u))^x)*277803737u;
    return float((word>>22u)^word)/4294967296.;
}
void main(){
    int n=gl_VertexID*7;
    float f=rnd(n), a=rnd(n+1), b=rnd(n+2), speed=rnd(n+3);
    float z=pow(f,3.);
    float drift=(scene==1?1.95:scene==2?.65:.28);
    float phase=time*drift*(.22+speed*.73);
    vec2 pos=vec2(a-.5,b-.5);
    float size=1.+2.*speed+z*10.;
    ang=2.*f + time*speed*3.;
    shape = rnd(n+4);
    if(scene==1){
        float rad=fract(phase*.8+a);
        pos=vec2(cos(6.28*b),sin(6.28*b))*rad*vec2(.67,.85);
        size*=2.6*rad;
    } else {
        pos.x = fract(a+phase*.48+.03*sin(ang))-.5;
        pos.y = fract(b-phase*.60+.06*sin(ang*1.6))-.5;
    }
    vec3 c=mix(vec3(1.,.59,.18),vec3(1.,.955,.79),speed);
    float alpha = (.28+.6*speed)*(1.-.67*z)*(.75+.25*sin(ang*1.4));
    if(shape>.92 && scene!=0){
        c=mix(vec3(.38,.052,.013),vec3(1.,.41,.078),speed);
        size*=2.1;
    }
    tone=vec4(c,alpha);
    gl_Position=vec4(pos*2.1,0.,1.);
    gl_PointSize=size;
}
