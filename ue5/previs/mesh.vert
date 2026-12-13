#version 430
uniform sampler2D relief;
uniform int scene;
uniform float t;
out vec2 uv;
out float proximity;
out float eye;
out float dof;
out float lightPower;
const float aspect = 1.7777778;
float sat(float v){return clamp(v,0.,1.);}
float bell(vec2 p,vec2 q,vec2 rad){
    vec2 d = (p-q)/rad;
    return exp(-dot(d,d));
}
float ease(float x){
    return x*x*(3.-2.*x);
}
void main(){
    int i = gl_VertexID;
    uv = vec2(i%925,i/925)/vec2(924,518);
    float z = textureLod(relief,uv,0.).r;
    vec2 p = uv;
    vec2 center,truck;
    float roll,zoom,reference;
    lightPower = 1.;
    eye = 0.;
    if(scene==0){
        float pan = smoothstep(.55,2.48,t);
        float hit = smoothstep(2.6,3.47,t);
        float move = smoothstep(.12,3.2,t);
        float shadow = smoothstep(1.05,1.42,t)-smoothstep(1.68,2.23,t);
        vec2 head = vec2(.536,.246);
        float h = bell(p,head,vec2(.118,.229));
        float turn = smoothstep(.94,1.32,t);
        float chest = bell(p,vec2(.511,.503),vec2(.164,.21));
        p.y -= chest * (.009*sin(t*4.) + .042*hit);
        p += h*vec2(.018*turn-.014*hit, .017*turn-.049*hit-.005*sin(5.*t));
        p.x += .005*sin(8.*uv.x+6.*t)*bell(uv,vec2(.543,.066),vec2(.11,.066));
        float wrist = bell(uv,vec2(.213,.562),vec2(.213,.37));
        p += wrist*vec2(.025,-.064)*hit;
        p.x += .007*sin(24.*p.y+t*8.)*bell(uv,vec2(.574,.693),vec2(.047,.20));
        center = mix(vec2(.328,.482),vec2(.522,.337),pan)+vec2(.026*hit,.039*hit);
        zoom = 1.65 + .195*sin(2.3*move) - .27*hit;
        truck = vec2(.023-.045*move,.008*cos(1.35*t));
        roll = .033-.074*move + .044*hit;
        reference = mix(.80,.40,pan);
        eye = turn;
        dof = mix(.82,.42,smoothstep(.67,1.85,t));
        lightPower = 1.-.32*shadow;
    }

    else if(scene==1){
        float run = 10.*t;
        float impact = 1.-smoothstep(0.,.4,abs(t-1.28));
        float rush = smoothstep(1.44,2.,t);
        float stride = sin(run);
        float actor = bell(p,vec2(.518,.433),vec2(.123,.305));
        float wing = smoothstep(.18,.315,abs(uv.x-.332))*(1.-smoothstep(.12,.33,p.y));
        p.y += .032*wing*sin(t*4.7+.3)*smoothstep(0.,.09,p.y);
        p.y += .015*sin(5.*t)*bell(uv,vec2(.31,.335),vec2(.1,.23));
        p.x += .023*stride*bell(uv,vec2(.493,.69),vec2(.051,.138));
        p.y -= .043*stride*bell(uv,vec2(.51,.824),vec2(.057,.143));
        p.y -= .036*cos(run)*bell(uv,vec2(.536,.422),vec2(.057,.10));
        p.x += .018*stride*bell(uv,vec2(.41,.40),vec2(.034,.14));
        p.y += .025*sin(17.*uv.x-8.*t)*bell(uv,vec2(.624,.311),vec2(.06,.079));
        p.y += actor*(.012*sin(2.*run)+.018*stride);
        p.x += .013*cos(run)*actor;
        center = mix(vec2(.446,.489),vec2(.505,.469),ease(sat(t*.5)))+vec2(.006*stride,.004*cos(2.*run));
        zoom = 1.31 -.098*sin(t*1.94)+.34*rush;
        roll = -.021+.018*sin(run)+.026*t+.041*rush;
        truck = vec2(.026-.029*t,.009*cos(t*2.1));
        reference = .53;
        dof = .50;
        lightPower = 1.-.1*cos(run)+.18*impact;
    }
    else {
        float lift = 1.-exp(-4.7*t);
        float crane = t/2.5;
        float tilt = smoothstep(.05,2.5,t);
        float hero = smoothstep(.13,.46,z);
        float scarf = bell(uv,vec2(.291,.223),vec2(.13,.065));
        p.y += .027*scarf*sin(uv.x*24.+t*5.6);
        p.x += .009*sin(t*6.+p.y*5.)*scarf;
        p.xy += vec2(.02,-.029)*lift*bell(p,vec2(.764,.419),vec2(.18,.182));
        p.y += (.032*lift+.009*sin(4.*t))*bell(p,vec2(.284,.731),vec2(.132,.188));
        p.y += (.057*(1.-lift)+.006*sin(4.*t))*hero;
        p.y -= (.014*crane)*bell(p,vec2(.536,.275),vec2(.073,.112));
        center = mix(vec2(.508,.49),vec2(.601,.394),tilt);
        zoom = 1.20+.18*(1.-lift)+.35*tilt;
        roll = -.039+.106*crane;
        truck = vec2(.027-.046*crane,-.011+.022*crane);
        reference = .56;
        dof = .54;
        lightPower = 1.+.28*(1.-lift);
    }
    // Unproject the surface then displace the camera in 3D.
    float invDepth = .56 + z;
    float dist = 1./invDepth;
    vec2 plane = (p-center)*dist + truck * (z-reference)*dist;
    plane.x *= aspect;
    plane = mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*plane;
    plane.x /= aspect;
    proximity=z;
    gl_Position = vec4(plane*2.*zoom,(.8-z)*dist,dist);
}
