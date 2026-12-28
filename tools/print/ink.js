// Prints a 3D scene instead of lighting it. Geometry pass: flat paint, light, normals, depth, line fields.
// Print pass: one of five period techniques. No soft shading reaches the screen.
import { T } from './kit.js'
T.ColorManagement.enabled = false
const v2 = (x = 0, y = 0) => new T.Vector2(x, y), v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const rgb = c => { const q = new T.Color(c); return v3(q.r, q.g, q.b) }
export const G = { tSh: { value: null }, shM: { value: new T.Matrix4() }, lDir: { value: v3(0, 1, 0) }, gap: { value: 5 }, lane: { value: v3(1, 1, 1) }, face: { value: 0 }, beat: { value: 0 }, zoff: { value: 0 } }

// o: c colour, pat (1 brick, 2 ashlar, 3 scales), glow, map, floor, fig
export function ink(o) {
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...G, col: { value: rgb(o.c || '#fff') }, col2: { value: rgb(o.c2 || o.c || '#fff') }, map: { value: o.map || null }, mt: { value: new T.Vector4(o.map?.repeat.x || 1, o.map?.repeat.y || 1, o.map?.offset.x || 0, o.map?.offset.y || 0) }, glow: { value: o.glow || 0 }, pat: { value: o.pat || 0 }, flr: { value: o.floor ? 1 : 0 }, fig: { value: o.fig ? 1 : 0 } }, defines: o.map ? { MAP: 1 } : {},
    vertexShader: `out vec3 vW,vN,vP;out vec2 vU;void main(){vU=uv;vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `precision highp float;precision highp sampler2DShadow;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
in vec3 vW,vN,vP;in vec2 vU;uniform vec3 col,col2,lDir,lane;uniform float glow,pat,flr,fig,gap,face,beat,zoff;uniform sampler2D map;uniform vec4 mt;uniform sampler2DShadow tSh;uniform mat4 shM;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float sh(vec3 n){vec4 q=shM*vec4(vW+n*.05,1.);vec3 c=q.xyz*.5+.5;if(c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.)return 1.;c.z-=.0012;float s=0.;for(int i=0;i<4;i++)s+=texture(tSh,vec3(c.xy+(vec2(i&1,i>>1)-.5)/2048.,c.z));return s*.25;}
// distance to the nearest line, spaced about 'gap' pixels whatever the distance
float field(float x,float k){float w=max(fwidth(x),1e-5);float f=exp2(floor(log2(1./(w*gap*k))));return abs(fract(x*f)-.5)*2.;}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=col;float g=glow,joint=0.;vec2 u=vU;
#ifdef MAP
a=texture(map,vU*mt.xy+mt.zw).rgb;
#endif
float lift=0.;
#ifdef MAP
lift=(1.-flr)*.7;
#endif
if(pat==1.){vec2 b=vec2(u.x/.52,u.y/.17);b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5);vec2 w=fwidth(b);joint=max(smoothstep(.5-.05-w.x,.5-.02,f.x),smoothstep(.5-.12-w.y,.5-.07,f.y));joint*=smoothstep(.55,.2,w.y);a=mix(col,col2,step(.62,h1(floor(b))));}
if(pat==2.){vec2 b=vec2(u.x/.95,u.y/.5);b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5),w=fwidth(b);joint=max(smoothstep(.48-w.x,.5,f.x),smoothstep(.47-w.y,.49,f.y));}
if(pat==3.){vec2 b=vU/vec2(.26,.2);float r=floor(b.y);b.x+=.5*mod(r,2.);vec2 f=vec2(fract(b.x)-.5,fract(b.y));float e=length(vec2(f.x,(f.y-.55)*.8));joint=smoothstep(.40,.46,e)*step(f.y,.6)+smoothstep(.44,.49,abs(f.x))*step(.5,f.y);float m=mod(floor(b.x)+r*2.,4.);a=m<1.?col2:m<2.?col:mix(col,col2,0.);}
float nl=dot(n,lDir),L=smoothstep(-.05,.75,nl);L*=mix(1.,sh(n),step(.001,L));L=max(L,.10+.16*max(n.z,0.)+.10*max(n.y,0.));L=max(L,lift);
if(fig>.5)L=max(.14,smoothstep(-.45,.5,dot(n,normalize(vec3(-.55,.6,.62))))*mix(.72,1.,sh(n)));
if(flr>.5&&face>.5){float r=length(vW.xz);if(r>.75&&-vW.z>abs(vW.x)*2.4142){float bar=fract((r-1.)/.52);if(bar<.62||r<1.)a=lane;else a*=.35;g=max(g,.6);}}
if(glow>0.)L=1.;
float y=flr>.5?length(vP.xy):u.y;float x=flr>.5?atan(vP.y,vP.x)*2.5:u.x;
o0=vec4(a,L);vec3 vn=mat3(viewMatrix)*n;o1=vec4(vn.xy,-(viewMatrix*vec4(vW,1.)).z-zoff,fig);o2=vec4(field(y,1.),field(x,1.),joint,g);}` })
  m.opt = o; return m
}
const figs = new Map(), asFig = m => { if (!figs.has(m)) figs.set(m, ink({ ...m.opt, fig: 1 })); return figs.get(m) }
export const figure = g => (g.traverse(o => { if (o.isMesh) o.material = asFig(o.material) }), g)

const LIB = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tG,tN,tF,tA,tP;uniform vec2 res;uniform vec4 pj;uniform mat4 cw;uniform vec3 paper,black,pa,pb;uniform float u1,time,beat,card,orth,mask;
#define PI 3.14159265
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec4 pap(vec2 p){return texture(tP,p/512./u1);}
float wide(float t,float k,float g){return clamp((k-t)*g*u1*.5+.5,0.,1.);} // t: 0 on the line, 1 between lines; k: how much is inked
float hatch(vec2 p,float a,float gap){float s=dot(p,vec2(cos(a),sin(a)))/(gap*u1);return abs(fract(s)-.5)*2.;}
vec4 N(vec2 u){return texture(tN,u);}
// creases and outlines, w in design pixels: x outline, y crease, z change of paint
vec3 edge(vec2 u,float w){vec2 e=w*u1/res;vec4 c=N(u);vec3 a=texture(tG,u).rgb;float dz=0.,dn=0.,dc=0.;for(int i=0;i<4;i++){float t=float(i)*PI/2.+.6;vec2 q=u+vec2(cos(t),sin(t))*e;vec4 s=N(q);float ref=orth>.5?15.:max(c.z,1.);float ds=(s.z<=0.?99.:s.z)-(c.z<=0.?99.:c.z);dz=max(dz,smoothstep(.02,.035,abs(ds)/ref*(.35+.65*sqrt(max(0.,1.-dot(c.xy,c.xy))))));dn=max(dn,smoothstep(.35,.7,length(s.xy-c.xy)));dc=max(dc,smoothstep(.12,.3,length(texture(tG,q).rgb-a)));}return vec3(dz,dn,dc);}
// 1 just outside a figure
float halo(vec2 u,float w){vec4 c=N(u);if(c.w>.5)return 0.;float m=0.;for(int i=0;i<12;i++){float t=float(i)*PI/6.;vec4 s=N(u+vec2(cos(t),sin(t))*w*u1/res);if(s.w>.6&&(c.z<=0.||s.z<c.z+.2))m+=1.;}return smoothstep(.5,2.,m);}
struct Px{vec3 a;float L,ao,T,d,fig,glow,joint,t1,t2,y,low;vec3 n;};
Px get(vec2 u){Px p;vec4 g=texture(tG,u),n=N(u),f=texture(tF,u);vec2 h=1./res;p.a=g.rgb;p.L=g.a;p.ao=(texture(tA,u+h).r+texture(tA,u-h).r+texture(tA,u+vec2(h.x,-h.y)).r+texture(tA,u+vec2(-h.x,h.y)).r)*.25;p.d=n.z;p.fig=n.w;p.n=vec3(n.xy,sqrt(max(0.,1.-dot(n.xy,n.xy))));p.t1=f.x;p.t2=f.y;p.joint=f.z;p.glow=f.w;vec3 v=vec3((u*2.-1.)*pj.xy*(orth>.5?1.:n.z),-n.z);p.y=(cw*vec4(v,1.)).y;p.low=n.z<=0.||N(u+h*3.5).z<=0.||N(u-h*3.5).z<=0.?1.:smoothstep(-1.,-8.5,p.y);if(card>.5){p.low=0.;if(n.z<=0.){p.L=p.T=1.;p.ao=1.;}}p.T=max(p.L*mix(.3,1.,p.ao),p.glow);return p;}
float alp(vec2 u,float w){return clamp(max(halo(u,w),smoothstep(.25,.7,N(u).w)),0.,1.);}
vec2 wob(vec2 u,float k,float s){vec2 q=gl_FragCoord.xy;vec4 a=pap(q*s+floor(time*7.)*37.),b=pap(q*s+vec2(211.,97.)+floor(time*7.)*37.);return u+(vec2(a.r,b.r)-.5)*k*u1/res;}
`
const PRINTS = {
  depth: `void main(){float d=clamp((texture(tN,vUv).z)/40.,0.,1.);float a=floor(d*255.);o=vec4(a/255.,d*255.-a,0.,1.);}`,
  // Two colour blocks and a key block, cut in end grain. Light is what the gouge took away.
  woodcut: `void main(){vec2 u=wob(vUv,5.,1.3);Px p=get(u);vec2 fc=gl_FragCoord.xy;vec4 q=pap(fc);
    vec3 a=get(u+vec2(1.6,-1.2)*u1/res).a; // colour block slightly out of register
    float T=p.T*(1.-p.low*.96);T=mix(T,T*.86,p.joint);
    float k=1.-smoothstep(.10,.46,T);float cut=p.t1+(pap(fc*vec2(.5,1.6)).r-.5)*.7;
    float K=wide(cut,k*1.35-.12,5.);K=max(K,step(.93,k));
    K=max(K,p.joint*(1.-p.glow)*step(.12,T)*(p.fig>.5?.0:1.)*step(.25,q.r));
    // stray gouge marks left in the black
    float stray=(1.-step(.1,p.low))*step(.66,k)*smoothstep(.80,.9,p.t1)*smoothstep(.52,.6,pap(fc*vec2(.22,.7)+50.).r)*step(.02,p.d);
    vec3 c=mix(a,black,K);c=mix(c,a*.62,stray*.8);
    vec3 e=edge(u,1.5);float ln=max(e.x,max(e.y*.85,e.z*.9*step(p.joint,.3)));c=mix(c,black,ln*step(.05,1.-p.glow*.6));
    // white line round figures, and on the lit side of blacks
    if(p.d<=0.)c=black;
    c=mix(c,paper,halo(u,3.4));
    float grain=smoothstep(.62,.8,pap(fc*vec2(.12,1.9)).r);c=mix(c,c+.05,grain*.8);
    c=mix(c,paper*.9,smoothstep(.72,.9,q.b)*.35*step(.2,length(c-black)));c*=.94+.1*q.g;o=vec4(c,mix(1.,alp(u,3.4),mask));}`,
  // Reed pen, black ink and two washes. A plane is paper, hatched, or solid; nothing in between.
  pen: `void main(){vec2 u=wob(vUv,3.2,.7);Px p=get(u);vec2 fc=gl_FragCoord.xy;vec4 q=pap(fc);
    float T=p.T*mix(1.,.45,p.low);vec3 qn=floor(p.n*5.+.5);float an=h1(qn.xy+3.)*PI;
    float lv=T>.40?0.:T>.25?1.:T>.15?2.:3.;
    vec2 hp=fc+(pap(fc*.4).rg-.5)*7.*u1;float g=5.4;
    float ink=0.;if(lv==1.)ink=wide(hatch(hp,an,g),.30,g);if(lv==2.)ink=max(wide(hatch(hp,an,g),.52,g),wide(hatch(hp,an+1.1,g*1.15),.34,g));if(lv==3.)ink=1.-.9*wide(hatch(hp,an,g*2.3),.10,g*2.);
    if(p.glow>.9)ink=0.;
    vec3 a=p.a;float wash=.80+.34*pap(fc*.35).r;vec3 c=lv==0.?mix(paper,a,.92):a*wash;c=mix(c,black,ink);
    vec3 e=edge(u,1.9);float ln=max(e.x,max(e.y,e.z));vec3 e2=edge(wob(vUv,9.,.35),.8);ln=max(ln,max(e2.x,e2.y)*.3);
    c=mix(c,black,ln);if(p.d<=0.)c=black;
    float h=halo(u,3.2);c=mix(c,paper,h);float h2=halo(u,5.2)*(1.-h);c=mix(c,black,h2);
    c*=.92+.13*q.g;c=mix(c,paper,smoothstep(.75,.95,q.b)*.12);o=vec4(c,mix(1.,alp(u,5.2),mask));}`,
  // Copperplate on vellum, hand coloured like a sea chart
  engrave: `void main(){vec2 u=wob(vUv,1.6,1.);Px p=get(u);vec2 fc=gl_FragCoord.xy;vec4 q=pap(fc);
    float T=max(p.T,p.L*.75);if(card>.5&&p.d<=0.){T=1.;p.a=paper;}float fog=p.low;float k=1.-smoothstep(.08,.86,T);
    vec3 pc=paper*(.90+.16*pap(fc*.21).r);
    vec3 tint=p.a;float blot=smoothstep(.25,.65,pap(fc*.17+80.).r);vec3 c=pc*mix(vec3(1.),tint/max(paper,.01),.80+.2*blot);c=mix(c,pc*pa*1.0,fog*.9);
    float g=4.4;float K=wide(p.t1+(q.r-.5)*.25,k*.98-.04,g);K=max(K,wide(p.t2,(k-.45)*1.05,g));K=max(K,wide(hatch(fc,.9,g),(k-.72)*1.6,g));K=max(K,p.joint*.75*(1.-p.glow));
    if(p.glow>.5||(card>.5&&p.d<=0.))K=0.;
    // the deep: ruled sea with swells
    float sea=smoothstep(.35,.8,fog);float w=sin(fc.x/(26.*u1)+sin(fc.y/(31.*u1))*1.7+time*.6)*3.*u1;float s=abs(fract((fc.y+w)/(5.2*u1))-.5)*2.;K=mix(K,wide(s,.30+.35*sin(fc.x/(90.*u1)+fc.y/(40.*u1)),5.2),sea);
    vec3 e=edge(u,1.05);float ln=max(e.x,max(e.y*.8,e.z*.9))*(1.-sea)*step(p.low,.8);K=max(K,ln);
    c=mix(c,black,K*(.93-.35*fog));
    float h=halo(u,2.6);c=mix(c,pc*1.03,h);c=mix(c,black,halo(u,3.7)*(1.-h));
    vec2 v=vUv-.5;c*=1.-.28*smoothstep(.35,.75,length(v*vec2(1.,.9))+.12*(q.r-.5));c*=.95+.08*q.g;o=vec4(c,mix(1.,alp(u,3.7),mask));}`,
  // Oil pastel and white pencil on night blue paper; light rubbed outwards from the open door
  pastel: `void main(){vec2 u=wob(vUv,4.,.9);Px p=get(u);vec2 fc=gl_FragCoord.xy;vec4 q=pap(fc),q2=pap(fc*1.7+31.);
    float tooth=q.r*.35+q2.b*.35+q2.a*.12+.18*q2.g;vec2 ctr=vec2(.5,.60);vec2 r=(vUv-ctr)*vec2(1.,res.y/res.x);float an=atan(r.y,r.x),rl=length(r);
    vec3 c=black*(.85+.35*q.r);
    float lum=max(p.T*1.05,p.glow);lum*=1.-p.low*.75;float st=.16*(1.-p.t1);
    float cov=smoothstep(tooth-.10,tooth+.10,lum*.80+.10-st);vec3 a=p.a*(.50+.62*lum);
    if(p.d>0.)c=mix(c,a,cov*.94);
    float sec=floor((an+PI)/(2.*PI)*40.);float ray=smoothstep(.35,1.,h1(vec2(sec,3.)))*(1.-smoothstep(.1,1.25,rl));float f=fract((an+PI)/(2.*PI)*40.);ray*=smoothstep(0.,.08,f)*smoothstep(1.,.92,f);
    float rs=abs(fract(an*46.)-.5)*2.;vec3 rc=mix(pa,pb,h1(vec2(sec,9.)));float back=p.fig>.5?.15:p.y<.05&&p.d>0.?.25:1.;c=mix(c,c+rc*.55,ray*back*smoothstep(tooth-.1,tooth+.1,.62-rs*.25));
    vec3 e=edge(u,p.fig>.5?1.25:.8);float ln=max(e.x,max(e.y,e.z*.5));ln*=step(p.low,.93);c=mix(c,p.fig>.5?paper:mix(paper,p.a,.45),ln*smoothstep(tooth-.22,tooth+.02,.62)*(1.-p.low*.7)*(p.fig>.5?.95:.62));
    float h=halo(u,3.6);c=mix(c,black*.55,h);
    c+=(q.a-.5)*.03;o=vec4(c,mix(1.,alp(u,3.6),mask));}`,
  // Silk on black felt. Every mark is one stitch, coloured from the scene under its middle.
  stitch: `vec4 thread(vec2 fc,float ang,float w,float l,out vec2 mid){vec2 d=vec2(cos(ang),sin(ang)),e=vec2(-d.y,d.x);vec2 s=vec2(dot(fc,d)/(l*u1),dot(fc,e)/(w*u1));float row=floor(s.y);s.x+=h1(vec2(row,7.))*.9+.5*mod(row,2.);float cel=floor(s.x);vec2 f=vec2(fract(s.x),fract(s.y));vec2 m=vec2(cel+.5-(h1(vec2(row,7.))*.9+.5*mod(row,2.)),row+.5);mid=(d*m.x*l+e*m.y*w)*u1;float prof=1.-pow(abs(f.y-.5)*2.,2.2);float en=smoothstep(0.,.10,f.x)*smoothstep(1.,.90,f.x);return vec4(prof,en,h1(vec2(row,cel)),f.y);}
    void main(){vec2 fc=gl_FragCoord.xy;vec4 q=pap(fc);Px p=get(vUv);
    float wv=.5+.5*sin(fc.x*PI/(1.6*u1))*sin(fc.y*PI/(1.6*u1));vec3 felt=black*(.72+.38*wv*q.r+.35*pap(fc*.8).g);
    float key=floor(p.a.r*4.+.5)*1.7+floor(p.a.g*4.+.5)*3.1+floor(p.a.b*4.+.5)*5.3+floor(p.n.x*1.6+.5)*2.3+floor(p.n.y*1.6+.5)*4.1;float ang=floor(h1(vec2(key,1.))*6.)*PI/6.+.26;
    vec2 mid;vec4 t=thread(fc,ang,2.9,13.,mid);Px m=get(mid/res);if(m.d<=0.||length(m.a-p.a)>.35)m=p;
    float T=m.T*(1.-m.low*.8);float sat=max(m.a.r,max(m.a.g,m.a.b));float on=step(.16,sat)*step(.02,p.d);
    float tone=T>.55?1.:T>.27?.66:.36;float sheen=pow(abs(cos(ang-.9)),3.)*.16;
    vec3 c=felt;vec3 th=m.a*tone*(.55+.55*t.x)+sheen*t.x*tone;th*=.88+.24*t.z;c=mix(c,th,on*smoothstep(.05,.35,t.x)*mix(.45,1.,t.y)*(tone<.4?step(.22,t.z):1.));
    if(p.joint>.4&&p.fig<.5)c*=.35;
    vec3 e=edge(vUv,1.1);c=mix(c,black*.5,max(e.x,e.z*.7)*on);
    float h=halo(vUv,4.6);if(h>.0){vec2 z;float a2=.8;vec4 s=thread(fc,a2,3.2,6.,z);c=mix(c,paper*(.6+.45*s.x)*(.85+.2*s.z),h*smoothstep(.05,.3,s.x));}
    c*=.95+.1*q.g;o=vec4(c,mix(1.,alp(vUv,4.6),mask));}`
}
const AO = `precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tN;uniform vec4 pj;uniform float orth;vec3 P(vec2 u,float d){return vec3((u*2.-1.)*pj.xy*(orth>.5?1.:d),-d);}
void main(){vec4 g=texture(tN,vUv);if(g.z<=0.){o=vec4(1.);return;}vec3 p=P(vUv,g.z),n=vec3(g.xy,sqrt(max(0.,1.-dot(g.xy,g.xy))));vec2 b=floor(mod(gl_FragCoord.xy,4.));float a0=mod(b.x*5.+b.y*7.,16.)*.39,s=0.;for(int i=0;i<12;i++){float a=a0+float(i)*2.4,r=sqrt((float(i)+.5)/12.)*.85/(orth>.5?1.:g.z);vec2 u=vUv+vec2(cos(a),sin(a))*r/pj.xy*.5;float e=texture(tN,u).z;if(e<=0.)continue;vec3 v=P(u,e)-p;float l=length(v);s+=max(0.,dot(n,v/max(l,.001))-.12)*smoothstep(1.3,.2,l);}o=vec4(clamp(1.-s/12.*2.4,0.,1.));}`

function paperTex() {
  const n = 512, d = new Uint8Array(n * n * 4); let sd = 99; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647
  const noise = c => { const g = Float32Array.from({ length: c * c }, rnd), f = t => t * t * (3 - 2 * t); return (x, y) => { const u = x / n * c, v = y / n * c, i = u | 0, j = v | 0, s = f(u - i), t = f(v - j), I = (i + 1) % c, J = (j + 1) % c; return (g[j * c + i] * (1 - s) + g[j * c + I] * s) * (1 - t) + (g[J * c + i] * (1 - s) + g[J * c + I] * s) * t } }
  const a = noise(16), b = noise(64), c = noise(128), e = noise(256), fib = new Float32Array(n * n).fill(.5)
  for (let i = 0; i < 1500; i++) { let x = rnd() * n, y = rnd() * n, w = rnd() * 6.28; const v = rnd() < .5 ? .28 : -.28; for (let k = 10 + rnd() * 34; k > 0; k--) { fib[(y & 511) * n + (x & 511)] += v; x += Math.cos(w); y += Math.sin(w); w += (rnd() - .5) * .3 } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = 255 * (a(x, y) * .45 + b(x, y) * .55); d[i + 1] = 255 * Math.max(0, Math.min(1, fib[y * n + x])); d[i + 2] = 255 * (c(x, y) * .55 + e(x, y) * .45); d[i + 3] = 255 * rnd() }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}

export class Press {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true }); r.outputColorSpace = T.LinearSRGBColorSpace
    this.cam = new T.PerspectiveCamera(47, 1, 3, 60); this.sun = new T.OrthographicCamera(-7.5, 7.5, 8, -8, 1, 40)
    this.tri = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.tri.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.tri); this.qc = new T.Camera()
    this.sh = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType) }); const dt = this.sh.depthTexture; dt.compareFunction = T.LessEqualCompare; dt.minFilter = dt.magFilter = T.LinearFilter; G.tSh.value = dt
    this.dm = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
    this.u = { tG: { value: null }, tN: { value: null }, tF: { value: null }, tA: { value: null }, tP: { value: paperTex() }, res: { value: v2() }, pj: { value: new T.Vector4() }, cw: { value: new T.Matrix4() }, paper: { value: v3() }, black: { value: v3() }, pa: { value: v3() }, pb: { value: v3() }, u1: { value: 1 }, time: { value: 0 }, card: { value: 0 }, orth: { value: 0 }, mask: { value: 0 }, beat: G.beat }
    const M = f => new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f })
    this.ao = M(AO); this.prints = {}; this.mk = k => this.prints[k] ||= M(LIB + PRINTS[k])
  }
  // gap: line spacing in design pixels (the frame is 400 wide)
  size(w, h, dpr) {
    const W = Math.round(w * dpr), H = Math.round(h * dpr); this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.g?.dispose(); this.a?.dispose()
    this.g = new T.WebGLRenderTarget(W, H, { count: 3, samples: 4, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.g.textures[1].type = T.HalfFloatType
    this.a = new T.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false }); const u = this.u; u.res.value.set(W, H); u.u1.value = W / 400
    this.cam.aspect = W / H; this.cam.updateProjectionMatrix()
  }
  run(m, t) { this.tri.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc) }
  draw(scene, look) {
    const { r, u, cam, sun } = this, d = G.lDir.value.set(...look.light).normalize(); cam.updateMatrixWorld()
    sun.position.copy(d).multiplyScalar(20); sun.lookAt(0, 0, -1); sun.updateMatrixWorld(); G.shM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse); G.lane.value.copy(rgb(look.lane || '#fff')); G.gap.value = (look.gap || 5) * u.u1.value
    scene.overrideMaterial = this.dm; const off = this.noCast || [], was = off.map(o => o.visible); off.forEach(o => o.visible = false); r.setRenderTarget(this.sh); r.clear(); r.render(scene, sun); off.forEach((o, i) => o.visible = was[i]); scene.overrideMaterial = null
    r.setRenderTarget(this.g); r.setClearColor(0, 0); r.clear(); r.render(scene, cam)
    const t = Math.tan(cam.fov * Math.PI / 360); u.pj.value.set(t * cam.aspect, t, 0, 0); if (cam.isOrthographicCamera) { u.orth.value = 1; u.pj.value.set(cam.right, cam.top, 0, 0) } u.cw.value.copy(cam.matrixWorld); [u.tG.value, u.tN.value, u.tF.value] = this.g.textures; u.tA.value = this.a.texture
    for (const [k, c] of [['paper', look.paper], ['black', look.black], ['pa', look.pa || '#fff'], ['pb', look.pb || '#fff']]) u[k].value.copy(rgb(c))
    this.run(this.ao, this.a); this.run(this.mk(look.print), null)
  }
}
