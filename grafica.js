// Gráfica: materiales con textura procedural, reflejos, formas suaves y posproceso.
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
export const U={tOg:{value:null},tOc:{value:null},uOx:{value:new T.Vector3()},uOz:{value:new T.Vector3()},uOn:{value:0},uOt:{value:Array.from({length:16},()=>new T.Vector2(1e6,1e6))},tSu:{value:null},uSo:{value:new T.Vector2(1e9,1e9)},uSl:{value:.001},noche:{value:0},moj:{value:0},t:{value:0},sd:{value:new T.Vector3(0,1,0)},sc:{value:new T.Color(1,1,1)},rt:{value:null},rm:{value:new T.Matrix4()},rh:{value:0},re:{value:0},av:{value:null}};
for(const[k,n]of[['tAs','asfalto'],['tCo','concreto'],['tPa','pasto']]){const t=new T.TextureLoader().load('./arte/'+n+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;U[k]={value:t}}
const PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t;

/* Color por vértice; la propiedad s del color dice de qué material es:
   1 asfalto 2 andén 3 pasto 4 pintura vial 5 piedra 6 destapado · 7 hojas 8 latonería 9 vidrio 10 metal 11 luz 12 caucho 13 farol 14 corteza 15 tela y piel 16 stop 17 hoja interior */
export const col=(r,g,b,s=0)=>{const a=[r,g,b];a.s=s;return a};
export const tinte=(h,s=0)=>{const c=new T.Color(h);return col(c.r,c.g,c.b,s)};
export class Geo{constructor(){this.p=[];this.c=[];this.n=[];this.s=[]}
  v(q,n,k){this.p.push(q[0],q[1],q[2]);this.n.push(n[0],n[1],n[2]);this.c.push(k[0],k[1],k[2]);this.s.push(k.s||0)}
  tri(a,b,c,k){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1,n=[x/l,y/l,z/l];this.v(a,n,k);this.v(b,n,k);this.v(c,n,k)}
  quad(a,b,c,d,k){this.tri(a,b,c,k);this.tri(a,c,d,k)}
  caja(x,y,z,w,h,d,k,th=0,tx=1,tz=1,off=0){const s=Math.sin(th),c=Math.cos(th),P=(a,b,e)=>[x+a*c+e*s,y+b,z-a*s+e*c],W=w/2,D=d/2;
    const A=P(-W,0,-D),B=P(W,0,-D),E=P(W,0,D),F=P(-W,0,D),a=P(-W*tx,h,-D*tz+off),b=P(W*tx,h,-D*tz+off),e=P(W*tx,h,D*tz+off),f=P(-W*tx,h,D*tz+off);
    this.quad(f,e,b,a,k);this.quad(F,E,e,f,k);this.quad(B,A,a,b,k);this.quad(E,B,b,e,k);this.quad(A,F,f,a,k)}
  // malla suave: filas de anillos cerrados; k puede ser función (fila, columna)
  loft(R,k,cerrar=true){const m=R.length,n=R[0].length,N=[];for(let j=0;j<m;j++){N.push([]);for(let i=0;i<n;i++){const a=R[j][(i+1)%n],b=R[j][(i+n-1)%n],c=R[Math.min(m-1,j+1)][i],d=R[Math.max(0,j-1)][i];const ux=a[0]-b[0],uy=a[1]-b[1],uz=a[2]-b[2],vx=c[0]-d[0],vy=c[1]-d[1],vz=c[2]-d[2];let x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux;const l=Math.hypot(x,y,z)||1;N[j].push([-x/l,-y/l,-z/l])}}
    const K=typeof k==='function'?k:()=>k;for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const e=(i+1)%n,q=K(j,i);const a=R[j][i],b=R[j][e],c=R[j+1][e],d=R[j+1][i];this.v(a,N[j][i],q);this.v(c,N[j+1][e],q);this.v(d,N[j+1][i],q);this.v(a,N[j][i],q);this.v(b,N[j][e],q);this.v(c,N[j+1][e],q)}
    if(cerrar)for(const[j,s]of[[0,1],[m-1,0]]){const o=[0,0,0];for(const p of R[j])for(let q=0;q<3;q++)o[q]+=p[q]/n;for(let i=0;i<n;i++){const a=R[j][i],b=R[j][(i+1)%n];s?this.tri(o,b,a,K(j,i)):this.tri(o,a,b,K(m-2,i))}}}
  cono(x,y,z,r0,r1,h,n,k){const an=(r,yy)=>Array.from({length:n},(_,i)=>{const a=-i/n*2*PI;return[x+Math.cos(a)*r,yy,z+Math.sin(a)*r]});this.loft([an(Math.max(r0,.001),y),an(Math.max(r1,.001),y+h)],k)}
  // tubo con radios por altura: perfil = [[y, radioX, radioZ, dz], …]
  torno(x,y,z,perfil,n,k){this.loft(perfil.map(([a,rx,rz=rx,dz=0])=>Array.from({length:n},(_,i)=>{const t=-i/n*2*PI;return[x+Math.cos(t)*rx,y+a,z+dz+Math.sin(t)*rz]})),k)}
  bola(x,y,z,rx,ry,rz,k,n=8,m=6,rug=0,sem=0){const R=[];for(let j=0;j<=m;j++){const f=-PI/2+PI*j/m,c=Math.max(.02,Math.cos(f)),s=Math.sin(f);R.push(Array.from({length:n},(_,i)=>{const t=-i/n*2*PI,q=1+rug*Math.sin(i*2.7+j*4.1+sem)*(j%m?1:0);return[x+Math.cos(t)*c*rx*q,y+s*ry*q,z+Math.sin(t)*c*rz*q]}))}this.loft(R,k,false)}
  arbol(x,y,z,s,k,fino=true){const T1=col(.17,.115,.07,14),h=col(k[0],k[1],k[2],fino?7:17),q=col(k[0]*.5,k[1]*.5,k[2]*.5,17);
    this.torno(x,y,z,[[-.2,.24*s],[.5*s,.15*s],[2.6*s,.1*s]],6,T1);const w=x*3.1+z*1.7;
    if(fino){for(let i=0;i<5;i++){const a=i*1.26+w,r=i<4?.85*s:0,yy=y+(i<4?2.5+.35*Math.sin(i*2+w):3.6)*s,R=(i<4?1.12:1.2)*s;this.bola(x+Math.cos(a)*r,yy,z+Math.sin(a)*r,R*.8,R*.68,R*.8,q,6,4);this.bola(x+Math.cos(a)*r,yy,z+Math.sin(a)*r,R*1.1,R*.92,R*1.1,h,8,5,.09,w+i)}}
    else{this.bola(x,y+2.7*s,z,1.75*s,1.15*s,1.75*s,h,7,4,.1,w);this.bola(x+.3*s,y+3.6*s,z,1.15*s,.95*s,1.15*s,h,6,4,.1,w)}}
  fin(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('sup',new T.Float32BufferAttribute(this.s,1));return g}}

/* ---------- Materiales ---------- */
const LIB=`varying vec3 vPM;varying vec3 vNM;uniform float uN,uM,uT;uniform vec3 uSd,uSc;
float h1(vec2 p){p=mod(p,1024.);vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.13+7.)*.28+ns(p*4.31+3.)*.17;}
vec3 relieve(vec3 n,float h,vec3 q){vec3 a=dFdx(q),b=dFdy(q),r=cross(b,n),s=cross(n,a);float d=dot(a,r);vec3 o=abs(d)*n-sign(d)*(dFdx(h)*r+dFdy(h)*s);float k=dot(o,o);return k>1e-20?o/sqrt(k):n;}
uniform sampler2D tOg,tOc;uniform vec3 uOx,uOz;uniform vec2 uOt[16];uniform float uOn;
/* foto aérea en un punto: color y cuánto confiar */
vec4 orto(vec2 w){if(uOn<.5)return vec4(0.);vec3 h=vec3(w,1.);vec2 b=vec2(dot(uOx,h),dot(uOz,h)),g=(b-vec2(-14464.,-15859.))/vec2(21000.,40200.),t=b/1280.,q=t*.25,qx=dFdx(q),qy=dFdy(q);vec3 c=texture2D(tOg,g).rgb;float ok=step(0.,g.x)*step(g.x,1.)*step(0.,g.y)*step(g.y,1.)*smoothstep(.0008,.004,c.r+c.g+c.b);vec2 i=floor(t),s=mod(i,4.);int k=int(s.x+s.y*4.+.5);if(ok>0.&&distance(uOt[k],i)<.5){vec3 d=textureGrad(tOc,q,qx,qy).rgb;float v=smoothstep(.0008,.004,d.r+d.g+d.b);c=mix(c,d,v);ok*=v;}else ok*=smoothstep(260.,800.,distance(cameraPosition.xz,w));
c=pow(c,vec3(.80))*vec3(1.20,1.12,.96);float l=dot(c,vec3(.3,.6,.1));return vec4(max(mix(vec3(l),c,1.18),0.),ok);}
float rg=.9,mt=0.,al=0.;vec3 em=vec3(0.);
`;
function material(o,{vd='',vm='',fd='',fm='',id}){const m=new T.MeshStandardMaterial({roughness:.9,metalness:0,...o});m.customProgramCacheKey=()=>id;
  m.onBeforeCompile=s=>{s.uniforms.uN=U.noche;s.uniforms.uM=U.moj;s.uniforms.uT=U.t;s.uniforms.uSd=U.sd;s.uniforms.uSc=U.sc;s.uniforms.uRT=U.rt;s.uniforms.uRM=U.rm;s.uniforms.uRh=U.rh;s.uniforms.uRe=U.re;s.uniforms.uAv=U.av;s.uniforms.tAs=U.tAs;s.uniforms.tCo=U.tCo;s.uniforms.tPa=U.tPa;s.uniforms.tSu=U.tSu;s.uniforms.uSo=U.uSo;s.uniforms.uSl=U.uSl;for(const k of['tOg','tOc','uOx','uOz','uOn','uOt'])s.uniforms[k]=U[k];
    s.vertexShader='varying vec3 vPM;varying vec3 vNM;uniform float uT;\n'+vd+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
${vm}
#ifdef USE_INSTANCING
vPM=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vNM=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2]))));
#else
vPM=(modelMatrix*vec4(transformed,1.)).xyz;vNM=normalize(mat3(modelMatrix)*normal+vec3(0.,1e-5,0.));
#endif`);
    s.fragmentShader=LIB+fd+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat dc=length(vViewPosition);\n{'+fm+'}').replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rg,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mt;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(dc<70.)normal=normalize(mix(relieve(normal,al,-vViewPosition),normal,smoothstep(25.,70.,dc)));').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=em;').replace('#include <opaque_fragment>','if(!(dot(outgoingLight,vec3(1.))<1e5))outgoingLight=diffuseColor.rgb*.4;outgoingLight=clamp(outgoingLight,0.,80.);\n#include <opaque_fragment>')};return m}
const VS='attribute float sup;varying float vS;\n',VSm='vS=sup;';
const defV={id:'uni',vd:VS,vm:VSm,fd:'varying float vS;\n',fm:`float s=floor(vS+.5);vec3 c=diffuseColor.rgb;vec2 q=abs(vNM.y)>.6?vPM.xz:vec2(vPM.x+vPM.z,vPM.y);
if(s<.5){float n=fb(q*1.7);c*=.86+.26*n;al=ns(q*14.)*.004;rg=.88;}
else if(s==7.){float n=ns(vec2(vPM.x+vPM.y*.6,vPM.z-vPM.y*.7)*7.5)*.65+ns(vec2(vPM.x-vPM.y,vPM.z+vPM.y)*15.)*.35;if(dc<90.&&n<.40)discard;c*=.55+1.05*n;c.r*=.85+.4*ns(vPM.xz*.8);al=n*.07;rg=.75;}
else if(s==17.){float n=ns(vec2(vPM.x+vPM.y,vPM.z-vPM.y)*3.);c*=.6+.75*n;al=n*.12;rg=.9;}
else if(s==8.){rg=.24;mt=.35;c*=1.06;}else if(s==9.){rg=.05;mt=.72;c=vec3(.13,.16,.18);}else if(s==10.){rg=.28;mt=.95;}
else if(s==18.){rg=.52;}else if(s==24.){vec2 D2=normalize(vNM.xz+vec2(1e-4)),pp=vec2(-D2.y,D2.x);float u=dot(vPM.xz,pp)/.23,v=dot(vPM.xz,D2)/.36,fd2=smoothstep(26.,75.,dc),t2=fract(u),k=sin(t2*3.1416),rw=smoothstep(0.,.16,fract(v));c*=mix((.45+.72*k)*(.62+.42*rw)*(.78+.42*h1(floor(vec2(u,v)))),.86,fd2);vec4 O=orto(vPM.xz);if(O.a>0.){float lk=dot(c,vec3(.33));c=mix(c,O.rgb*(.62+.55*clamp(lk/.12,0.,1.2)),.72*O.a);}c*=.72+.5*fb(vPM.xz*.6);al=k*.03*(1.-fd2);rg=.86;}else if(s==11.){em=c*(.25+uN*3.2);rg=.2;}else if(s==16.){em=c*(.15+uN*2.2);rg=.25;}else if(s==12.){rg=.95;}else if(s==13.){em=vec3(1.,.74,.40)*uN*5.;rg=.4;}
else if(s==14.){float n=ns(vec2((vPM.x+vPM.z)*9.,vPM.y*2.));c*=.6+.8*n;al=n*.02;}else if(s==15.){rg=.82;c*=.93+.12*ns(q*40.);}
vec3 D=normalize(vPM-cameraPosition);float con=max(dot(D,uSd),0.);
if(s==7.||(s==17.&&c.g>c.r*1.2)){float gro=.35+.65*ns(vec2(vPM.x-vPM.y,vPM.z+vPM.y)*5.);em+=c*vec3(1.25,1.15,.35)*uSc*(pow(con,3.)*.55+max(dot(-vNM,uSd),0.)*.13)*gro;}
else if(s==8.||s==9.||s==10.||s==15.){float bo=pow(1.-clamp(dot(vNM,-D),0.,1.),3.5);em+=uSc*bo*(.012+.20*pow(con,2.))*(s==15.?.55:1.)+vec3(.30,.36,.48)*bo*uN*.10;}
diffuseColor.rgb=c;`};
export const matV=material({vertexColors:true},defV),matAuto=material({vertexColors:true,side:T.DoubleSide},defV);
export const matHito=material({vertexColors:true,side:T.DoubleSide},{id:'hito',vd:VS+'attribute vec2 uf;varying vec2 vF;\n',vm:VSm+'vF=uf;',fd:defV.fd+'varying vec2 vF;\n',fm:defV.fm.replace('if(s<.5){',`float an=vPM.x*vNM.z-vPM.z*vNM.x,lh=length(vec2(fwidth(an),fwidth(vPM.y)));
if(s>19.5&&s<22.5){vec2 id=floor(vF),f=fract(vF),w=max(fwidth(vF),vec2(.001));float ap=1.-smoothstep(.25,.9,max(w.x,w.y)),h=h1(id+floor(cameraPosition.x*0.)),v,k=0.;vec3 vi=vec3(.10,.13,.155);
 if(s<20.5){vec2 d=abs(f-vec2(.5,.54))-vec2(.33,.25);v=smoothstep(w.x,-w.x,d.x)*smoothstep(w.y,-w.y,d.y);k=v*smoothstep(w.x*1.2+.02,.0,abs(f.x-.5)-.008);float al=smoothstep(w.y,-w.y,abs(f.y-.27)-.018)*smoothstep(w.x,-w.x,abs(f.x-.5)-.36);c*=1.+.25*al;float n=fb(q*1.7);c*=.86+.26*n;}
 else if(s<21.5){vec2 d=abs(f-vec2(.5,.56))-vec2(.5,.31);v=smoothstep(w.y,-w.y,d.y);k=v*smoothstep(w.x+.02,.0,abs(f.x-.5)*-1.+.5-.012);}
 else{vec2 d=abs(f-vec2(.5,.47))-vec2(.47,.46);v=smoothstep(w.x,-w.x,d.x)*smoothstep(w.y,-w.y,d.y);k=v*smoothstep(w.x+.02,.0,abs(f.x-.5)-.01);}
 vi*=.6+.9*h;vi=mix(vi,vec3(.40,.37,.32),step(.62,h1(id+7.))*.55*step(s,20.5));c=mix(c,mix(vi,vec3(.13),k),v*mix(.75,1.,ap));float g=v*(1.-k);rg=mix(.86,.08,g);mt=.45*g;em+=mix(vec3(1.,.68,.34),vec3(.84,.92,1.),step(.6,h1(id+3.)))*step(.66,h)*g*uN*.55;}
else if(s==23.){float cb=1.-smoothstep(.010,.040,lh);vec2 b=vec2(an,vPM.y)/vec2(.25,.085);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float j=smoothstep(0.,.07,f.x)*smoothstep(0.,.16,f.y);c*=mix(.95,.72+.5*h1(floor(b)),cb);c=mix(c,vec3(.36,.33,.29),mix(.08,(1.-j)*.5,cb));al=j*.008*cb;c*=.85+.28*fb(q*.8);rg=.9;}
else if(s<.5){`)});
export const matGente=(map,al)=>material({map,alphaTest:al?.45:0,side:al?T.DoubleSide:T.FrontSide},{id:'gente',fm:`rg=.74;em+=diffuseColor.rgb*.05;vec3 D=normalize(vPM-cameraPosition);float bo=pow(1.-clamp(dot(vNM,-D),0.,1.),3.5);em+=uSc*bo*(.012+.11*pow(max(dot(D,uSd),0.),2.))+vec3(.30,.36,.48)*bo*uN*.08;`});
const HUE='uniform sampler2D tSu;uniform vec2 uSo;uniform float uSl;\n',HUM='{vec2 h=(vPM.xz-uSo)*uSl+.5;if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.&&texture2D(tSu,h).r>.5)discard;}\n';
const viaDef=(f,su)=>material({vertexColors:true,...(su?{side:T.DoubleSide}:{polygonOffset:true,polygonOffsetFactor:-f,polygonOffsetUnits:-f*2})},{id:su?'viaS':'via',vd:VS,vm:VSm,fd:(su?'':HUE)+'varying float vS;uniform sampler2D uRT,tAs,tCo,tPa;uniform mat4 uRM;uniform float uRh,uRe;\n',fm:(su?'':HUM)+`float s=floor(vS+.5),ch=0.;vec3 c=diffuseColor.rgb;vec2 w=vPM.xz;float ce=1.-smoothstep(18.,60.,dc);bool bog=w.x>-17000.&&w.x<7600.&&w.y>-24500.&&w.y<15500.;vec2 g=bog?mat2(.9455,.3256,-.3256,.9455)*w:w;float gr=fb(w*.11);
if(s==1.){float f=texture2D(tAs,w/2.4).r*.62+texture2D(tAs,w.yx/7.3+.37).r*.38;c*=.78+.45*gr;c*=.52+.96*f;float k=abs(ns(w*.55+3.)-.5)+abs(ns(w*2.7)-.5)*.16;c*=mix(1.,.5+.5*smoothstep(.0,.022,k),ce*.9);vec2 pr=floor(w/vec2(7.,5.));if(h1(pr)>.93)c*=.78;float hu=ns(w*.42+31.)*ns(w*1.7);float hk=smoothstep(.70,.76,hu);c*=1.-.55*hk*ce;vec2 ac=w/6.;float aq=length((fract(ac)-.5+.25*(vec2(h1(floor(ac)),h1(floor(ac)+7.))-.5))*6.);c*=1.-.45*step(.72,h1(floor(ac)+3.))*smoothstep(.75,.1,aq+.3*ns(w*3.))*ce;al=f*.012;rg=.86;
 ch=smoothstep(.50,.62,fb(w*.23+9.))*uM;c*=1.-uM*.42;rg=mix(mix(rg,.42,uM),.04,ch);al*=1.-ch;}
else if(s==2.||s==5.){vec2 t=s==2.?vec2(.8,.8):vec2(1.6,1.1),p=g/t;p.x+=s==5.?.5*mod(floor(p.y),2.):0.;vec2 f=abs(fract(p)-.5)*t,b=t*.5-f;float j=min(b.x,b.y),l=fwidth(p.x)*t.x,k=smoothstep(.008,.02+l,j);k=mix(k,.94,smoothstep(.05,.3,l));c*=(.80+.3*h1(floor(p)))*(.8+.36*gr);c*=mix(.45,1.,k);{float tx=s==2.?texture2D(tCo,p/6.).r:texture2D(tAs,w/1.9).r;c*=.62+.76*tx;}if(s==2.){vec2 q=w*2.2;vec2 fq=fract(q)-.5-(vec2(h1(floor(q)),h1(floor(q)+9.))-.5)*.7;c*=1.-.5*step(.86,h1(floor(q)+4.))*smoothstep(.085,.05,length(fq))*ce;c*=1.-.4*smoothstep(.012,.0,abs(ns(w*.9+5.)-.5))*step(.55,ns(w*.21))*ce;}al=k*.012;rg=.84;c*=1.-uM*.3;rg=mix(rg,.35,uM);}
else if(s==3.){float n=ns(w*2.2)*.3+texture2D(tPa,w/2.7).r*.7;c*=.64+.70*n;c.r*=.8+.5*gr;al=n*.05;}
else if(s==4.){float n=ns(w*11.)*.6+ns(w*3.)*.4;c*=.9;c=mix(vec3(.09),c,smoothstep(.22,.42,n));rg=mix(.7,.3,uM);}
else if(s==6.){float n=fb(w*1.4),f=ns(w*13.);c*=.55+.8*n;c*=.8+.4*f;al=f*.03+n*.05;rg=mix(.95,.4,uM);}
if(uRe>.5&&uM>.03&&s!=3.&&s!=6.&&abs(vPM.y-uRh)<1.6){vec3 V=normalize(cameraPosition-vPM);float fr=.05+.95*pow(1.-clamp(V.y,0.,1.),3.6),am=mix(.22,.035,ch)*min(1.,dc*.08);vec2 o=(vec2(ns(w*5.+uT*2.3),ns(w*5.+19.-uT*2.1))-.5)*am;vec3 rf=vec3(0.);
 if(ch>.95){vec4 q=uRM*vec4(w.x+o.x,uRh,w.y+o.y,1.);rf=min(texture2D(uRT,q.xy/q.w).rgb,vec3(6.));}
 else{for(int i=0;i<5;i++){float e=(float(i)-2.+h1(w*90.+float(i))-.5)*(1.-ch);vec4 q=uRM*vec4(w.x+o.x-V.x*e*.55,uRh,w.y+o.y-V.z*e*.55,1.);rf+=min(texture2D(uRT,q.xy/q.w+vec2(0.,e*.012)).rgb,vec3(5.))*.2;}}
 float k=clamp(fr*uM*mix(.42,1.05,ch),0.,.93);em+=rf*k;c*=1.-k;rg=.85;}
diffuseColor.rgb=c;`});
export const matVia=viaDef(2),matVia2=viaDef(3),matVia3=viaDef(4),matSub=viaDef(0,1);
export const matAgua=material({color:'#1c3b3a'},{id:'agua',fm:`vec2 w=vPM.xz;float a=ns(w*.55+uT*.35)*.5+ns(w*1.7-uT*.6)*.3+ns(w*4.1+uT*.9)*.2;al=a*.05;vec2 q=w*.45;float k=0.;for(int i=0;i<3;i++){q=mat2(.8,.6,-.6,.8)*q+vec2(uT*.09,-uT*.07);k+=abs(ns(q*(1.+float(i)*.6))-.5);}float ca=pow(1.-clamp(k*.95,0.,1.),7.);diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.5*fb(w*.04)),vec3(.20,.33,.24),ca*.75);em+=uSc*ca*.045*(1.-uN);rg=.07;mt=.25;`});
export const matTer=material({vertexColors:true},{id:'ter',vd:'attribute float urb;varying float vU;\n',vm:'vU=urb;',fd:HUE+'varying float vU;uniform sampler2D tPa;\n',fm:HUM+`vec3 c=diffuseColor.rgb;vec2 w=vPM.xz;float a=ns(w*1.7)*.35+texture2D(tPa,w/3.1).r*.65,b=fb(w*.045),d=fb(w*.0065);float ce=1.-smoothstep(30.,220.,dc);
c*=.66+.68*b;c*=.72+.56*d;c*=mix(1.,.62+.76*a,ce);c.r*=.86+.36*ns(w*.021);float pe=1.-smoothstep(.70,.86,vNM.y);c=mix(c,vec3(.135,.105,.075)*(.6+.8*fb(vec2(w.x+w.y,vPM.y*3.)*.11)),pe*.75);
vec4 O=orto(w);float ol=dot(O.rgb,vec3(.3,.6,.1)),oq=O.a*mix(.62,.86,smoothstep(15.,120.,dc));O.rgb+=vec3(.040,.048,.024)*(1.-smoothstep(.02,.16,ol));c=mix(c,O.rgb*(.70+.55*mix(.5,a,ce)),oq);{float lj=smoothstep(350.,1100.,dc)*smoothstep(.35,.65,vU)*(1.-O.a);if(lj>.01){vec2 g=mat2(.9455,.3256,-.3256,.9455)*w,q=g/vec2(9.,13.),cu=abs(fract(g/vec2(62.,96.))-.5);float lw=fwidth(g.x)+fwidth(g.y),t=h1(floor(q)),me=clamp(lw/14.,0.,1.);vec3 te=t<.42?vec3(.27,.12,.075):t<.7?vec3(.30,.27,.24):t<.88?vec3(.20,.20,.20):vec3(.36,.34,.31);te*=.75+.5*h1(floor(q)+9.);te=mix(te,vec3(.25,.19,.15),me);float vi=max(smoothstep(.43,.46,cu.x),smoothstep(.45,.475,cu.y))*(1.-me);te=mix(te,vec3(.13,.13,.14),vi);c=mix(c,te,lj);em+=vec3(1.,.66,.32)*uN*lj*mix(step(.80,h1(floor(q)+3.))*.55,.10,me);}}
al=a*.09*ce;c*=1.-uM*.2;diffuseColor.rgb=c;rg=.96;`});
export const matTej=material({side:T.DoubleSide,color:'#94452a'},{id:'tej',vd:'varying vec2 vT;\n',vm:'vT=vec2(position.z*length(instanceMatrix[2].xyz),(1.-position.y)*length(vec2(length(instanceMatrix[0].xyz)*.5,length(instanceMatrix[1].xyz))));',fd:'varying vec2 vT;\n',fm:`vec3 c=diffuseColor.rgb;float l=fwidth(vT.x)+fwidth(vT.y),v=1.-smoothstep(.06,.25,l);if(abs(vNM.y)>.12){float o=abs(sin(vT.x*14.3)),r=fract(vT.y/.42);c*=mix(.8,(.42+.62*o)*(.72+.4*r),v);c*=.7+.6*h1(floor(vec2(vT.x*4.55,vT.y/.42)))*v+.3*(1.-v);al=(o*.045+r*.02)*v;}else c=vec3(.62,.58,.5);
c*=.72+.5*fb(vPM.xz*.7);diffuseColor.rgb=c;rg=mix(.88,.45,uM);`});
const fachada=`
vec3 c=diffuseColor.rgb;float y=vW.y,H=vW.w,sd=vE.y,e=floor(vE.x+.5);vec2 p=vec2(vW.x+vA*.5,y);float lo=length(vec2(fwidth(p.x),fwidth(p.y))),aa=max(lo*.7,.006),ce=1.-smoothstep(.02,.10,lo);
if(vW.z>.5){if(e==4.){float o=abs(sin(vPM.x*14.3)),t=fract(vPM.z/.42),v=1.-smoothstep(.06,.25,lo);c=vec3(.30,.075,.035)*(.75+.5*fb(vPM.xz*.7))*mix(.8,(.45+.6*o)*(.75+.35*t),v);}else{float re=step(11.,e);c=mix(mix(c,vec3(.26,.25,.24),.82),c,re)*(.66+.58*fb(vPM.xz*.6));c*=1.-.28*smoothstep(.5,.75,ns(vPM.xz*.23));
 if(re>.5){float zi=step(.5,fract(sd*17.3));vec2 z=mat2(.8,.6,-.6,.8)*vPM.xz;float on=abs(fract(z.x*1.1)-.5)*2.;c*=mix(1.,.80+.28*on,zi*ce);al=on*.02*zi*ce;vec2 ch=z/vec2(2.4,3.6);c*=mix(1.,.86+.24*h1(floor(ch)),zi*(1.-smoothstep(.3,1.2,lo)));}
 vec4 O=orto(vPM.xz);if(O.a>0.)c=mix(c,O.rgb*(.80+.34*fb(vPM.xz*2.3)),O.a*mix(.9,.9*smoothstep(110.,380.,dc),re));}rg=mix(.95,.3,uM);}
else{
 vec3 V=normalize(vPM-cameraPosition),N=normalize(vNM),R=normalize(cross(-N,vec3(0.,1.,0.)));vec3 g1=dFdx(vPM),g2=dFdy(vPM);float sg=dFdx(p.x)*dot(g1,R)+dFdy(p.x)*dot(g2,R)<0.?-1.:1.;vec3 vd=vec3(dot(V,R)*sg,V.y,max(dot(V,-N),.14));vec2 G1=dFdx(p),G2=dFdy(p);
 float n=fb(p*.9+sd*40.);bool lad=e!=4.&&c.r>c.g*2.2;float st=fract(sd*7.31),s3=fract(sd*23.7);
 if(lad){c*=mix(vec3(1.),s3<.33?vec3(.86,.80,.74):s3<.66?vec3(1.12,1.18,1.12):vec3(.95,1.05,1.1),.8);float cb=1.-smoothstep(.010,.040,lo);vec2 b=p/vec2(.25,.085);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float j=smoothstep(0.,.07,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.16,f.y);float hb=h1(floor(b));c*=mix(.95,(.70+.5*hb)*(.92+.16*ns(p*60.)),cb);c*=1.-.35*step(.93,hb)*cb;c=mix(c,vec3(.36,.33,.29),mix(.10,(1.-j)*.55,cb));al=j*.009*cb;}
 else{al=(ns(p*13.)*.004+ns(p*47.)*.002)*ce;float gr=smoothstep(.012,.0,abs(ns(p*.8+sd*90.)-.5));c*=1.-.18*gr*ce;}
 c*=.80+.36*n;float chor=smoothstep(.45,.8,ns(vec2(p.x*2.3,p.y*.16+sd*9.)));c*=1.-.30*chor*smoothstep(0.,1.,H-y)*(.5+.5*smoothstep(H*.3,H,y));c*=1.-.35*smoothstep(1.3,.0,y)*(.4+.6*ns(p*vec2(1.1,3.)));
 float gl=0.,luz=0.,fr=0.;vec3 vid=vec3(.24,.30,.34);vec2 id=vec2(0.);
 float sx=0.,ly=0.,hw=0.,hh=0.,cy=0.,rd=.13,cuP=3.,cuA=2.75,tie=0.;vec3 cfr=vec3(.55,.54,.5)*(sd<.5?.22:1.);bool ven=false;
 if(e==4.){ /* casa colonial */
  vec3 zo=sd<.33?vec3(.03,.10,.07):sd<.66?vec3(.17,.035,.025):vec3(.03,.07,.16);if(y<.85)c=mix(c,zo,.9);if(H-y<.32)c=mix(c,vec3(.12,.07,.04),.9);
  float P=2.9;float m=max(1.,floor(vA/P));P=vA/m;id=vec2(floor(p.x/P),floor(y/3.1));sx=(fract(p.x/P)-.5)*P;float dx=abs(sx),yy=y-id.y*3.1;bool pu=id.y<.5&&h1(id+floor(sd*777.))<.42;bool ok=(id.y+1.)*3.1<H+.45;
  if(ok){float w=pu?.62:.5,cc=pu?1.2:1.62,h=pu?1.25:.82,d=max(dx-w,abs(yy-cc)-h);float ma=smoothstep(aa,-aa,d-.11),v=smoothstep(aa,-aa,d);c=mix(c,vec3(.72,.68,.58),ma*(1.-v)*.8);
   vec3 ma1=sd<.4?vec3(.035,.11,.075):sd<.75?vec3(.13,.06,.03):vec3(.05,.09,.17);if(pu){float t=smoothstep(.02,.05,abs(fract(dx*3.4)-.5)*.3);c=mix(c,ma1*(.6+.5*t),v);al+=v*t*.02-v*.05;rg=mix(.9,.6,v);
     float hi=h1(id+floor(sd*331.));if(hi<.6){float w2=1.05;vec2 q=vec2(sg*sx/(2.*w2)+.5,(y-2.56)/.28);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float k=floor(h1(id+floor(sd*913.))*63.99);vec2 o=vec2(mod(k,4.),floor(k/4.)),es=vec2(sg/(2.*w2)*.25,-1./(.28*16.));vec3 t=textureGrad(uAv,(o+vec2(q.x,1.-q.y))/vec2(4.,16.),G1*es,G2*es).rgb;c=mix(c,t*.8,1.);em+=t*uN*.35;al=0.;rg=.5;}}}
   else{float r=smoothstep(aa+.012,.0,min(dx,abs(fract(yy*1.7)-.5)*.6)-.03);c=mix(c,ma1,v);ven=true;ly=yy;hw=w-.09;hh=h-.09;cy=cc;cuP=P;cuA=3.1;cfr=ma1;fr=r*smoothstep(aa,-aa,d+.09);rd=.2;}}
 }else if(e==1.||e==7.&&y<2.98){ /* apartamentos y comercio */
  if(y<2.98){float P=3.4;float m=max(1.,floor(vA/P));P=vA/m;id=vec2(floor(p.x/P),0.);sx=(fract(p.x/P)-.5)*P;float dx=abs(sx),h=h1(id+floor(sd*991.));c*=.8;
   if(h<.74){float v=smoothstep(aa,-aa,max(dx-P*.42,abs(y-1.2)-1.2));
     if(h<.30){float r=abs(fract(y*9.)-.5)*2.;vec3 k=h<.1?vec3(.10,.17,.24):h<.2?vec3(.28,.28,.27):vec3(.20,.06,.04);k*=mix(.85,.62+.45*r,ce);float gf=smoothstep(.56,.60,ns(p*vec2(1.6,2.2)+sd*70.))*step(.12,h);k=mix(k,.35+.3*cos(6.28*(h1(id+3.)+vec3(0.,.3,.6))),gf*.7*ce);c=mix(c,k,v);al=mix(al,r*.02*ce,v);rg=mix(rg,.45,v);}
     else{ven=true;tie=1.;ly=y;cy=1.2;hw=P*.42;hh=1.2;cuP=P;cuA=2.5;rd=.18;cfr=vec3(.42,.43,.44);fr=smoothstep(aa+.03,.0,abs(abs(sx)-P*.14)-.02)*v;}
     float w2=P*.45;vec2 q=vec2(sg*sx/(2.*w2)+.5,(y-2.44)/.52);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float k=floor(h1(id+floor(sd*913.))*63.99);vec2 o=vec2(mod(k,4.),floor(k/4.)),es=vec2(sg/(2.*w2)*.25,-1./(.52*16.));vec3 t=textureGrad(uAv,(o+vec2(q.x,1.-q.y))/vec2(4.,16.),G1*es,G2*es).rgb;c=t*(.72+.25*n);em+=t*uN*.38;al=0.;rg=.45;ven=ven&&y<2.42;}}
   else{float v=smoothstep(aa,-aa,max(dx-.55,abs(y-1.1)-1.1));vec3 k=h<.87?vec3(.10,.06,.035):vec3(.16,.17,.18);float pn=smoothstep(aa,-aa,abs(max(dx-.36,abs(abs(y-1.1)-.5)-.36))-.02);c=mix(c,k*(1.-.35*pn),v);al-=v*.05;}}
  else{float P=st<.4?3.05:st<.72?3.7:2.2,A=2.75;float m=max(1.,floor(vA/P));P=vA/m;id=vec2(floor(p.x/P),floor((y-2.95)/A));float yy=y-2.95-id.y*A;sx=(fract(p.x/P)-.5)*P;float dx=abs(sx);bool ok=2.95+(id.y+1.)*A<H+.3;
   float lo2=smoothstep(aa,-aa,abs(yy-.06)-.10);c=mix(c,lad?vec3(.42,.38,.33)*(.8+.3*n):c*.78,lo2*.85);al+=lo2*.03;if(lad&&st>.55){float pil=smoothstep(aa,-aa,abs(dx-P*.5)-.16);c=mix(c,vec3(.40,.37,.32)*(.8+.3*n),pil*.8);}
   if(ok){cuP=P;cuA=A;ly=yy;ven=true;if(st<.4){hw=1.05;hh=.68;cy=1.5;}else if(st<.72){hw=1.25;hh=1.08;cy=1.22;}else{hw=.52;hh=.78;cy=1.48;}
     float al2=smoothstep(aa,-aa,max(dx-hw-.1,abs(yy-(cy-hh-.06))-.05));c=mix(c,vec3(.5,.48,.44),al2);al+=al2*.03;float mug=smoothstep(.9,.0,cy-hh-yy)*step(yy,cy-hh-.1)*smoothstep(.35,.7,ns(vec2(p.x*6.,id.y+sd*30.)))*step(dx,hw+.1);c*=1.-.28*mug;fr=smoothstep(aa+.02,0.,abs(st<.4?abs(sx)-hw*.02:abs(sx)-.0)-.022);}}
 }else if(e==2.){ /* torres */
  float A=3.35,P=sd>.5?1.5:2.6;float m=max(1.,floor(vA/P));P=vA/m;id=vec2(floor(p.x/P),floor(y/A));float yy=y-id.y*A;sx=(fract(p.x/P)-.5)*P;float dx=abs(sx);
  if(sd>.5){gl=1.;float s=smoothstep(aa,-aa,yy-.75);vid=mix(mix(vec3(.30,.40,.46),c*1.1,.45),c*.45,s*.75);fr=max(smoothstep(aa,-aa,P*.5-dx-.045),smoothstep(aa,-aa,abs(yy-.75)-.03));if(y<4.2){vid*=.7;}
    if(s<.5&&lo<.12){vec2 q0=vec2(sx,yy);float mu=h1(floor(vec2(id.x*.25,id.y))+floor(sd*577.));vec3 cu=cuarto(vec2(mod(p.x,6.)-3.,yy),vec2(-3.,.75),vec2(3.,A),vd,5.,mu,0.);vid=mix(vid,cu*.55,.42*(1.-smoothstep(.04,.12,lo))*vd.z);}}
  else{ven=true;ly=yy;cy=1.95;hw=P*.40;hh=1.05;cuP=P;cuA=A;rd=.22;fr=smoothstep(aa,-aa,dx-.03);cfr=vec3(.10,.11,.12);c*=mix(1.,.8,smoothstep(aa,-aa,abs(yy-.1)-.12));}
  if(H-y<1.3){gl=0.;ven=false;}
 }else if(e==3.){float dx=abs(fract(p.x/2.4)-.5)*2.4;gl=step(.7,y)*step(y,H-.6);vid=vec3(.42,.5,.52);fr=smoothstep(aa,-aa,1.2-dx-.05);em+=vec3(.8,.9,1.)*gl*uN*.5;}
 else if(e==6.){c*=.9;}
 else{vec2 b=p/vec2(1.3,.55);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float j=smoothstep(0.,.025+lo,f.x)*smoothstep(0.,.05+lo*2.,f.y);c*=mix(.96,(.9+.16*h1(floor(b)))*mix(.72,1.,j),1.-smoothstep(.05,.3,lo));al=j*.01*ce;}
 float ap=1.-smoothstep(.15,.6,lo);
 if(ven){float v=smoothstep(aa,-aa,max(abs(sx)-hw,abs(ly-cy)-hh));if(v>0.){float h=h1(id+floor(sd*997.)),h2=h1(id*1.7+floor(sd*313.)),pf=1.-smoothstep(.03,.14,lo);
   vec2 q=vec2(sx,ly)+vd.xy/vd.z*rd*pf;float di=max(abs(q.x)-hw,abs(q.y-cy)-hh),de=smoothstep(aa,-aa,di);vec3 ja=c*(q.y-cy>hh?.30:q.y-cy<-hh?1.05:.62);float bo=max(smoothstep(aa,-aa,-di-.05),tie>.5?smoothstep(aa,-aa,abs(q.y-2.0)-.03):0.);fr=clamp(max(bo,fr),0.,1.)*ap;
   float on=step(.70,h)*step(.08,uN);if(tie>.5)on=step(.25,h2)*step(.08,uN);vec3 cu=vec3(.10,.10,.095);if(lo<.14)cu=mix(cuarto(q,vec2(-cuP*.5,0.),vec2(cuP*.5,cuA),vd,tie>.5?3.2:4.,h2,tie),cu,smoothstep(.05,.14,lo));
   vec3 lu=mix(vec3(1.,.70,.38),vec3(.86,.92,1.),tie>.5?.7:step(.8,h2));float day=1.-uN;vec3 g=cu*mix(.30,tie>.5?.75:.42,day);
   float cor=tie>.5?0.:step(.38,h2)*step(hw*(1.05-1.0*fract(h*9.3)),abs(q.x)+.001);vec3 kc=mix(vec3(.52,.48,.40),vec3(.34+.3*h,.33,.32+.2*h2),step(.75,fract(h*5.1)))*(.72+.28*sin(q.x*46.+3.*sin(q.y*2.)));g=mix(g,kc*.8,cor*.92);cu=mix(cu,kc*.7,cor);
   float ref=pow(1.-vd.z,3.)*.75+.10;g=mix(g,vec3(.34,.42,.48)*(.75+.5*ns(p*.35+vd.xy*2.)),ref*.8);g=mix(vec3(.16,.19,.21)*(.7+.7*h),g,1.-smoothstep(.10,.5,lo));
   c=mix(c,ja,v);c=mix(c,g,v*de);c=mix(c,cfr,v*de*fr);float gg=v*de*(1.-fr);rg=mix(rg,.06+.06*ns(p*.4),gg);mt=mix(0.,.30+ref*.5,gg);al*=1.-v;em+=cu*lu*on*uN*gg*1.5*(.7+.4*ns(p*2.1));
   if(e==1.&&st>=.4&&st<.72&&y>2.98){float bh=smoothstep(aa,-aa,max(abs(sx)-hw-.18,abs(ly-1.02)-.03)),ba=smoothstep(aa,-aa,max(abs(sx)-hw-.18,abs(ly-.56)-.46))*mix(.45,smoothstep(.09,.05,abs(fract(sx*7.5)-.5)*.26+.03),1.-smoothstep(.02,.06,lo));c=mix(c,s3<.5?vec3(.05,.055,.06):vec3(.55,.55,.53),max(bh,ba*.95));rg=mix(rg,.5,max(bh,ba));mt*=1.-max(bh,ba);}}
 }else if(gl>0.){float h=h1(id+floor(sd*997.)),h2=h1(id*1.7+floor(sd*313.));vec3 g=vid*(.8+.35*h);
   c=mix(c,g,gl);c=mix(c,e==2.?vec3(.10,.11,.12):cfr,fr*ap);float q=gl*(1.-fr*ap);rg=mix(rg,.05+.07*ns(p*.4),q);mt=mix(0.,.78,q);
   if(e!=3.){al*=1.-q;float on=step(.70,h)*step(.08,uN);em+=mix(vec3(1.,.66,.30),vec3(.86,.92,1.),step(.8,h2))*q*on*uN*(y>4.?.42:.7)*(.65+.5*ns(p*2.1));}}
 float ao=mix(.52,1.,smoothstep(-.2,2.4,y))*mix(.68,1.,smoothstep(0.,.9,H-y));c*=mix(1.,ao,.85);em+=c*vec3(1.,.62,.30)*uN*.34*exp(-max(y,0.)*.16);
 c*=1.-uM*.12;}
diffuseColor.rgb=c;`;
const FDF=(matchMedia('(pointer:coarse)').matches?'#define SIMPLE\n':'')+`varying vec4 vW;varying vec2 vE;varying float vA;uniform sampler2D uAv;
/* cuarto detrás del vidrio: el rayo de la vista choca con pared, piso o techo */
vec3 cuarto(vec2 q,vec2 b0,vec2 b1,vec3 v,float D,float h,float tie){
#ifdef SIMPLE
return tie>.5?vec3(.34,.31,.27)*(.6+.5*h1(floor(q*vec2(5.,2.6))+floor(h*90.))):vec3(.2);
#endif
float tx=((v.x>0.?b1.x:b0.x)-q.x)/(abs(v.x)<.001?.001:v.x),ty=((v.y>0.?b1.y:b0.y)-q.y)/(abs(v.y)<.001?.001:v.y),tz=D/v.z,t=min(abs(tx),min(abs(ty),tz));vec3 r=vec3(q,0.)+v*t,k=mix(vec3(.62,.56,.46),vec3(.42+.3*h,.5,.62-.25*h),step(.5,fract(h*7.)));
 if(tie>.5){k=vec3(.55,.54,.5);vec3 a=r;vec2 w=t==tz?a.xy:a.zy;float al=(w.y-b0.y)*2.6;vec2 g=vec2(w.x*5.5,al);float es=smoothstep(.0,.10,fract(al))*step(al,5.6);float hk=h1(floor(g)+floor(h*90.));vec3 co=mix(vec3(.42,.38,.32),.40+.30*cos(6.283*(hk*.35+vec3(0.,.22,.42))),.38)*(.6+.7*h1(floor(g)+5.));if(t<abs(ty)-.0001)k=mix(vec3(.30,.26,.2),co*step(.12,fract(g.x)),es*step(al,5.4));else if(v.y>0.)k=vec3(.8)+1.6*step(abs(fract(a.x*.7)-.5),.12);else k=vec3(.32,.30,.28);return k*mix(1.,.55,r.z/D);}
 if(t==tz){float m=smoothstep(.02,.0,max(abs(r.x-(h-.5)*1.2)-.34,abs(r.y-b0.y-1.65)-.24));k=mix(k,vec3(.25+.4*h,.22,.3),m);k=mix(k,vec3(.16,.11,.08)*(1.+h),step(r.y-b0.y,.85)*step(fract(r.x*.31+h),.62));}else if(t<abs(tx)-.0001){k=v.y>0.?vec3(.72)+1.4*smoothstep(.35,.2,length(vec2(r.x-(b0.x+b1.x)*.5,r.z-D*.45))):vec3(.24,.16,.10);}else k*=.78;return k*mix(1.,.45,r.z/D);}
`;
export const matEdi=material({},{id:'edi',vd:'attribute vec2 est;varying vec4 vW;varying vec2 vE;varying float vA;\n',vm:`vec3 es=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));bool la=abs(normal.x)>.5;vA=la?es.z:es.x;vW=vec4((la?position.z:position.x)*vA,position.y*es.y-3.,normal.y,es.y-3.);vE=est;`,fd:FDF,fm:fachada});
export const matPol=material({vertexColors:true},{id:'pol',vd:'attribute vec2 est;attribute vec4 mur;varying vec4 vW;varying vec2 vE;varying float vA;\n',vm:'vA=mur.w;vW=vec4(mur.x-vA*.5,mur.y,normal.y,mur.z);vE=est;',fd:FDF,fm:fachada});
const lam=new T.TextureLoader().load('./arte/hojas.webp');lam.colorSpace=T.SRGBColorSpace;lam.anisotropy=6;
export const matHoja=(()=>{const m=material({map:lam,vertexColors:true,alphaTest:.42,side:T.DoubleSide},{id:'hoja',vm:`float fz=smoothstep(1.5,8.,position.y);
#ifdef USE_INSTANCING
float fa=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;
#else
float fa=0.;
#endif
transformed.x+=(sin(uT*1.1+fa)*.07+sin(uT*3.7+fa+position.z*2.3)*.022)*fz;transformed.z+=(cos(uT*.9+fa*1.3)*.06+sin(uT*4.3+fa+position.x*2.1)*.022)*fz;`,fm:`float co=step(vMapUv.x,.5)+step(.75,vMapUv.x)+step(.5,vMapUv.y);bool ho=co>.5;vec2 tp=fwidth(vMapUv)*vec2(2048.,1024.);diffuseColor.a*=1.+clamp(log2(max(max(tp.x,tp.y),1.)),0.,4.)*.24;vec3 c=diffuseColor.rgb;
if(ho){c*=vec3(.80,.86,.62)*(.85+.3*ns(vPM.xz*.35));vec3 D=normalize(vPM-cameraPosition);em+=c*vec3(1.35,1.25,.40)*uSc*(pow(max(dot(D,uSd),0.),3.)*.30+max(dot(-vNM,uSd),0.)*.07);rg=.62;}else{c*=.62;rg=.95;}diffuseColor.rgb=c;`});const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f(s,r);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m})();
export const matRotulo=map=>material({map,alphaTest:.4},{id:'rot',fm:'em=diffuseColor.rgb*uN*.5;rg=.42;'});
export const matPasto=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,vertexColors:true});matPasto.onBeforeCompile=s=>{s.uniforms.uT=U.t;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed*=smoothstep(.9,4.,distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition));float fz=position.y*position.y;transformed.x+=sin(uT*1.9+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3)*.16*fz;transformed.z+=cos(uT*1.4+instanceMatrix[3].z*.5)*.10*fz;').replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};

export const matCharco=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,fog:false});

/* ---------- Vehículos ---------- */
export function geoVeh(t,c,q){const g=new Geo(),C=tinte(c,8),{l,w}=q,V=col(.05,.07,.08,9),N=col(.022,.023,.025,12),Cr=col(.62,.63,.65,10),Os=col(.05,.052,.056,0),LB=col(1,.95,.82,11),LR=col(.8,.02,.015,16),PL=col(.85,.62,.05,0),pt=(x,y,z)=>[x,y,z];
  // contorno rectangular redondeado visto desde arriba, ns tramos por costado
  const aro=(W,L,r,y,dz=0,ns=6)=>{const P=[],a=W/2,b=L/2,A=(cx,cz,g0)=>{for(let i=0;i<=3;i++){const t=g0+i/3*PI/2;P.push([cx+Math.cos(t)*r,y,cz+dz+Math.sin(t)*r])}};const S=(x0,z0,x1,z1)=>{for(let i=1;i<ns;i++)P.push([mix(x0,x1,i/ns),y,mix(z0,z1,i/ns)+dz])};
    A(a-r,b-r,0);S(a-r,b,-a+r,b);A(-a+r,b-r,PI/2);S(-a,b-r,-a,-b+r);A(-a+r,-b+r,PI);S(-a+r,-b,a-r,-b);A(a-r,-b+r,PI*1.5);S(a,-b+r,a,b-r);return P.reverse()};
  const NS=6,TT=4*(4+NS-1),lado=i=>{const j=TT-1-i,m=j%(4+NS-1),z=Math.floor(j/(4+NS-1));return m<4?-1:z*10+m-3}; // esquina=-1; si no lado*10+tramo
  const rueda=(x,z,r,a=.22)=>{const s=Math.sign(x)||1,n=16,A=(R,X)=>Array.from({length:n},(_,i)=>{const t=-i/n*2*PI*s;return[x+s*X,r+Math.sin(t)*R,z+Math.cos(t)*R]});g.loft([A(r*.7,-a/2),A(r*.95,-a/2),A(r,-a*.36),A(r,a*.36),A(r*.95,a/2),A(r*.68,a/2)],N);g.loft([A(r*.68,a*.5),A(r*.60,a*.30),A(r*.2,a*.34),A(r*.01,a*.44)],Os,false);
    for(let i=0;i<5;i++){const t=i/5*2*PI,p=(R,d,X)=>[x+s*X,r+Math.sin(t+d)*R,z+Math.cos(t+d)*R],Q=[p(r*.12,-.9,a*.46),p(r*.66,-.17,a*.46),p(r*.66,.17,a*.46),p(r*.12,.9,a*.46)];s>0?g.quad(...Q.reverse(),Cr):g.quad(...Q,Cr)}};
  const arco=(x,z,r)=>{const s=Math.sign(x),n=14,A=(R,X)=>Array.from({length:n},(_,i)=>{const t=-i/n*2*PI*s;return[x+s*X,r+Math.sin(t)*R,z+Math.cos(t)*R]});g.loft([A(r+.075,-.12),A(r+.075,.006),A(r*.4,.006)],col(.012,.012,.014,12),false)};
  if(t==='moto'){const tubo=(a,b,r,k)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),u=Math.abs(d[1])>L*.8?[1,0,0]:[0,1,0];let e=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];const m=Math.hypot(...e);e=e.map(v=>v/m);const f=[(d[1]*e[2]-d[2]*e[1])/L,(d[2]*e[0]-d[0]*e[2])/L,(d[0]*e[1]-d[1]*e[0])/L];const A=o=>Array.from({length:7},(_,i)=>{const t=i/7*2*PI;return[0,1,2].map(n=>o[n]+(e[n]*Math.cos(t)+f[n]*Math.sin(t))*r)});g.loft([A(a),A(b)],k)};
    rueda(.001,.69,.32,.12);rueda(.001,-.67,.32,.15);for(const s of[-1,1]){tubo([s*.09,.32,.69],[s*.09,.98,.42],.026,Cr);tubo([s*.09,.32,-.67],[s*.1,.5,-.12],.03,Os);tubo([s*.1,.62,-.55],[s*.09,.34,-.67],.03,Cr);tubo([s*.02,1.02,.4],[s*.36,1.06,.3],.018,Os);tubo([s*.22,1.06,.33],[s*.4,1.05,.27],.027,N);tubo([s*.2,1.07,.36],[s*.3,1.26,.38],.009,Os);g.bola(s*.31,1.29,.38,.075,.05,.02,V,7,5)}
    g.bola(0,.44,.05,.17,.2,.25,Cr,9,6);tubo([.14,.35,.1],[.17,.42,-.75],.045,Cr);g.bola(0,.83,.16,.17,.16,.31,C,12,8);g.torno(0,.72,-.42,[[0,.12,.38],[.07,.15,.44],[.12,.13,.42]],12,N);g.bola(0,.72,-.72,.1,.09,.24,C,9,6);g.bola(0,.93,.52,.13,.14,.11,C,10,7);g.bola(0,.93,.6,.09,.09,.05,LB,9,6);g.caja(0,.7,-.95,.15,.07,.04,LR);g.bola(0,.66,.7,.075,.04,.25,C,8,5);g.caja(0,.5,-.97,.18,.13,.02,PL);return g.fin()}
  const grande=t==='buseta'||t==='bus'||t==='camion';
  if(grande){const r=.47,cuerpo=(z,L,H,W=w)=>{const y=.42,ps=[[y,.97],[y+.12,1],[y+H*.40,1],[y+H*.43,.995],[y+H*.77,.975],[y+H*.80,.98],[y+H*.93,.95],[y+H,.80]];g.loft(ps.map(([a,f])=>aro(W*f,L-(1-f)*W,.28*f+.02,a,z,NS)),(j,i)=>{const k=lado(i);return j===3&&k!==-1?(k%10===0?C:V):j===3?C:C});for(const s of[-1,1])for(let i=1;i<6;i++)g.caja(s*W*.4925,y+H*.43,z-L/2+L*i/6,.035,H*.34,.09,C,0,.6,1)};
    if(t==='camion'){cuerpo(2.95,1.95,2.15,w*.94);g.caja(0,.62,-1,w*.5,.25,5.9,Os);const M=col(.33,.17,.07,14);for(let i=0;i<6;i++)for(const s of[-1,1]){g.caja(s*(w/2-.04),.95+i*.31,-1,.06,.24,5.5,i%2?M:C)}for(const s of[-1,1])for(let i=0;i<5;i++)g.caja(s*(w/2),.9,-3.6+i*1.3,.09,1.95,.1,M);for(let i=0;i<6;i++){g.caja(0,.95+i*.31,-3.75,w,.24,.06,i%2?M:C);g.caja(0,.95+i*.31,1.72,w,.24,.06,M)}for(let i=0;i<14;i++)g.bola(((i*7)%5-2)*.42,2.0+(i%3)*.16,-3.2+i*.34,.36,.32,.36,col(.30,.33+(i%3)*.06,.06,15),7,5)}
    else if(t==='bus'){cuerpo(4.35,8.6,2.75);cuerpo(-4.75,8,2.75);for(let i=0;i<7;i++)g.loft([aro(w*(i%2?.86:.93),.1,.04,.62,-.52+i*.17,NS),aro(w*(i%2?.86:.93),.1,.04,2.95,-.52+i*.17,NS)],Os)}
    else{cuerpo(0,l,2.35);for(const s of[-1,1]){g.caja(s*(w/2+.005),1.02,0,.02,.16,l-.7,col(.92,.62,.04,8));g.caja(s*(w/2+.005),.82,0,.02,.12,l-.7,col(.6,.03,.03,8))}g.caja(.35,2.8,-1,.5,.16,2.6,Cr)}
    if(t!=='camion'){g.caja(0,2.42,l/2-.02,w*.72,.27,.05,col(1,.62,.08,11))}
    const F=t==='bus'?8.65:t==='camion'?3.93:l/2,B=t==='bus'?-8.75:-l/2+(t==='camion'?.1:0);g.caja(0,.48,F-.01,w*.9,.2,.12,Os);g.caja(0,.48,B+.01,w*.9,.2,.12,Os);g.caja(0,.85,F+.005,w*.4,.18,.03,Os);for(const s of[-1,1]){g.bola(s*w*.36,.92,F-.02,.17,.12,.07,LB,9,6);g.caja(s*w*.40,.85,B-.01,.16,.3,.05,LR);g.caja(s*(w/2+.16),1.6,F-.15,.08,.42,.2,Os);const zs=t==='bus'?[6.3,1.6,-6.4]:t==='camion'?[2.9,-2,-2.95]:[l*.31,-l*.29];for(const z of zs){arco(s*(w/2-.02),z,r);rueda(s*(w/2-.13),z,r,.28)}}g.caja(0,.55,F+.07,.5,.15,.02,PL);g.caja(0,.55,B-.07,.5,.15,.02,PL);return g.fin()}
  /* livianos: latonería por secciones a lo largo */
  const alto=t==='camioneta',lat=t==='cuatro',r=alto?.385:.325,y0=alto?.34:.23,be=alto?1.10:lat?.86:.90,te=alto?1.80:lat?1.45:1.43,L=l/2;
  const S=lat?[[-1,.80,.30,.62],[-.97,.93,.05,.84],[-.6,1,0,.97],[0,1,0,1],[.40,1,0,.98],[.80,.95,0,.90],[.97,.90,.05,.80],[1,.80,.25,.62]]:alto?[[-1,.86,.25,.7],[-.975,.95,.04,.93],[-.6,1,0,.99],[0,1,0,1],[.42,1,0,.98],[.80,.97,0,.92],[.965,.91,.05,.82],[1,.82,.25,.62]]:[[-1,.78,.32,.72],[-.965,.90,.06,.93],[-.62,.985,0,.99],[0,1,0,1],[.34,1,0,.97],[.74,.965,0,.84],[.955,.86,.05,.70],[1,.72,.28,.55]];
  const pf=(f,wx,a,b)=>{const lo=y0+(be-y0)*a,hi=y0+(be-y0)*b,W=w/2*wx,m=16;return Array.from({length:m},(_,i)=>{const t=i/m*2*PI+PI/16,e=.42,X=Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),e)*W,Y=Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),e);return[X*(Y>0?1-.07*Y:1),(lo+hi)/2+Y*(hi-lo)/2,f*L]})};
  const fino=[];for(let i=0;i<S.length-1;i++)for(let k=0;k<(i>0&&i<S.length-2?2:1);k++){const u=k/2,a=S[i],b=S[i+1];fino.push(pf(...a.map((v,n)=>mix(v,b[n],u))))}fino.push(pf(...S[S.length-1]));g.loft(fino,C);
  const zc=alto?-.36:lat?-.16:-.22,L0=l*(alto?.70:lat?.64:.60),L1=l*(alto?.52:lat?.44:.33),z1=zc-(alto?.10:lat?.12:.16),W0=w*.91,W1=w*(alto?.76:.70),cab=[aro(W0,L0,.12,be-.05,zc,NS),aro(mix(W0,W1,.93),mix(L0,L1,.93),.16,te-.06,mix(zc,z1,.93),NS)];
  g.loft(cab,(j,i)=>{const k=lado(i);return k===-1?C:V},false);g.loft([cab[1],aro(W1*.98,L1*.99,.18,te-.01,z1,NS),aro(W1*.8,L1*.8,.2,te+.03,z1,NS),aro(W1*.3,L1*.3,.1,te+.045,z1,NS)],C);
  for(const s of[-1,1]){const a=[s*W0*.503,be-.04,zc-.02],b=[s*mix(W0,W1,.95)*.503,te-.06,z1+.05];for(const o of[0,...(alto?[-L1*.36]:[])]){const P=[[a[0],a[1],a[2]+o-.05],[a[0],a[1],a[2]+o+.05],[b[0],b[1],b[2]+o+.05],[b[0],b[1],b[2]+o-.05]];s>0?g.quad(...P.reverse(),C):g.quad(...P,C)}
    g.bola(s*(w/2+.09),be+.07,zc+L0*.36,.10,.075,.07,C,8,6);g.caja(s*(w/2-.004),y0+.10,0,.02,.07,l*.42,Os);for(const z of[-.02,.95])g.caja(s*(w/2+.002),be-.17,zc+z*L0*.34-.28,.022,.028,.15,Cr);for(const z of[zc+.0,zc+L0*.36])g.caja(s*(w/2-.0035),y0+.17,z,.012,(be-y0)*.78,.012,col(.01,.01,.01,12));
    g.bola(s*w*.335,y0+(be-y0)*.60,L*.935,.19,.075,.10,LB,10,6);g.bola(s*w*.365,y0+(be-y0)*.68,-L*.965,.14,.09,.065,LR,9,6);for(const z of[.61,-.60]){arco(s*(w/2-.008),z*L,r);rueda(s*(w/2-.09),z*L,r)}}
  g.caja(0,y0+(be-y0)*.40,L*.975,w*.46,(be-y0)*.22,.07,Os);g.caja(0,y0+(be-y0)*.52,L*.99,w*.40,.018,.07,Cr);g.caja(0,y0+.02,L*.95,w*.80,.10,.14,Os);g.caja(0,y0+.02,-L*.96,w*.80,.12,.12,Os);g.caja(0,y0+.13,L+.035,.42,.13,.015,PL);g.caja(0,y0+(be-y0)*.5,-L-.012,.42,.13,.02,PL);
  if(t==='taxi'){g.caja(0,te+.03,z1,.55,.17,.2,col(1,.9,.55,11));for(const s of[-1,1])for(let i=0;i<9;i++)g.caja(s*(w/2+.001),be-.30-(i%2)*.05,-.95+i*.22,.018,.05,.11,col(.015,.015,.015,12))}
  if(t==='patrulla'){const v=col(.02,.20,.075,8);for(const s of[-1,1])g.caja(s*(w/2+.001),y0+.26,0,.018,.25,l*.72,v);g.caja(0,te+.03,z1,1.15,.05,.3,Os);g.caja(0,be-.005,L*.6,w*.62,.02,.7,v)}
  if(alto){for(const s of[-1,1])g.caja(s*W1*.40,te+.03,z1,.04,.05,L1*.85,Cr)}return g.fin()}

/* ---------- Personas: una sola malla con esqueleto de 13 huesos ---------- */
// 0 cadera 1 torso 2 cabeza 3-4 brazo izq 5-6 brazo der 7-8-9 pierna izq 10-11-12 pierna der (izquierda = +x, mira a +z)
export const HUESOS=[[-1,0,.93,0],[0,0,.15,0],[1,0,.42,0],[1,.195,.34,0],[3,0,-.28,0],[1,-.195,.34,0],[5,0,-.28,0],[0,.092,-.03,0],[7,0,-.41,0],[8,0,-.40,0],[0,-.092,-.03,0],[10,0,-.41,0],[11,0,-.40,0]];
export function geoPersona({ropa,piel,pant,pelo='#1b130d',mujer,gorra,ruana,morral,falda}){const R=tinte(ropa,15),P=tinte(piel,15),A=tinte(pant,15),H=tinte(pelo,15),Z=col(.03,.028,.027,12),B=col(.02,.02,.022,15),g=new Geo(),W=[];
  const parte=(f,peso)=>{const a=g.p.length;f();for(let i=a;i<g.p.length;i+=3)W.push(peso(g.p[i],g.p[i+1],g.p[i+2]))},uno=h=>()=>[h,h,0],mez=(h,k,y0,y1)=>(x,y)=>{const t=Math.max(0,Math.min(1,(y-y0)/(y1-y0)));return[k,h,t]}; // t=1 → h
  const c=mujer?.92:1;
  parte(()=>{g.torno(0,0,0,[[.80,.13,.10],[.86,.162*(mujer?1.05:1),.118],[.95,.165*(mujer?1.03:1),.12],[1.03,.150*c,.112]],14,A);g.caja(0,.965,0,.335*(mujer?1:1),.04,.245,B);g.torno(0,0,0,[[1.00,.158*c,.116],[1.10,.155*c,.114],[1.22,.180*c,.128,.004],[1.32,.196*c,.128+(mujer?.018:0),mujer?.012:0],[1.40,.192*c,.112],[1.45,.135,.09],[1.485,.07,.065]],16,R);if(ruana){g.torno(0,0,0,[[.93,.34,.20],[1.15,.32,.19],[1.36,.24,.15],[1.47,.10,.09],[1.50,.085,.08]],16,R);g.torno(0,0,0,[[.99,.342,.202],[1.03,.338,.2]],16,tinte('#d9cdb4',15))}if(morral){g.bola(0,1.24,-.20,.15,.20,.10,tinte(morral,15),10,7);g.bola(0,1.14,-.28,.10,.09,.05,tinte(morral,15),8,5);for(const s of[-1,1])g.caja(s*.11,1.08,.11,.035,.36,.03,tinte(morral,15),0,1,1,-.02)}},mez(1,0,.98,1.12));
  parte(()=>{g.torno(0,0,0,[[1.45,.056,.056,-.004],[1.56,.052,.054,.004]],10,P);g.torno(0,1.545,.008,[[0,.030,.036,.034],[.025,.055,.066,.022],[.07,.070,.086,.012],[.13,.077,.096,.004],[.19,.077,.097,-.002],[.24,.060,.076,-.006],[.265,.022,.03,-.008]],16,P);
    g.torno(0,1.655,-.014,[[-.075,.066,.062,-.022],[-.02,.082,.086,-.018],[.045,.086,.103,-.004],[.10,.084,.104,-.002],[.145,.062,.078,-.006],[.168,.02,.026,-.008]].map(([y,a,b,d])=>[y,a,b*(y<.045?.93:1),d-(y<.05?.018:0)]),16,H);
    if(mujer)g.torno(0,1.38,-.066,[[0,.05,.022],[.08,.085,.04],[.20,.088,.055],[.33,.075,.06]],12,H);if(gorra){g.torno(0,1.715,-.004,[[0,.094,.112],[.05,.092,.108],[.10,.05,.06],[.112,.01,.01]],14,tinte(gorra,15));g.bola(0,1.722,.115,.075,.010,.075,tinte(gorra,15),10,5)}
    g.bola(0,1.665,.104,.013,.020,.017,P,7,5);g.bola(0,1.652,.110,.017,.010,.011,P,7,4);g.caja(0,1.613,.1035,.048,.009,.012,col(.26,.07,.06,15),0,.85,1);for(const s of[-1,1]){g.bola(s*.030,1.688,.0935,.0135,.0085,.008,col(.75,.74,.70,15),7,5);g.bola(s*.030,1.688,.1000,.0062,.0068,.004,col(.02,.012,.008,9),6,4);g.caja(s*.031,1.704,.0985,.032,.007,.01,H);g.bola(s*.079,1.672,-.002,.011,.028,.018,P,6,5)}},(x,y)=>y<1.5?[1,2,.5]:[2,2,0]);
  for(const[s,h]of[[1,3],[-1,5]]){const x=s*.195;
    parte(()=>{g.bola(s*.183,1.405,0,.066,.062,.068,R,10,7);g.torno(x,0,0,[[1.15,.043,.046],[1.20,.050,.053],[1.30,.055,.058],[1.41,.055,.060]],11,R);if(mujer){g.torno(x,0,0,[[1.06,.036,.038],[1.17,.040,.043]],10,P)}else g.torno(x,0,0,[[1.05,.042,.044],[1.10,.047,.05],[1.17,.046,.049]],11,R);
      g.torno(x,0,0,[[.875,.024,.030],[.93,.030,.034],[1.02,.037,.040],[1.08,.038,.041]],10,P);g.bola(x,.835,.006,.020,.048,.038,P,9,6);g.bola(x-s*.018,.845,.034,.011,.030,.012,P,6,4);for(let i=0;i<4;i++)g.torno(x+s*.004,0,-.022+i*.017+.004,[[.735+Math.abs(i-1.6)*.008,.0065],[.775,.0085],[.81,.0085]],5,P)},mez(h,h+1,1.08,1.17))}
  for(const[s,h]of[[1,7],[-1,10]]){const x=s*.092;
    parte(()=>{g.torno(x,0,0,[[.12,.053,.060,-.006],[.30,.056,.066,-.010],[.42,.058,.066,-.004],[.49,.062,.069,.004],[.56,.066,.074],[.72,.080,.090],[.87,.088,.102],[.93,.07,.09]],12,A);if(falda)g.torno(x*.55,0,0,[[.52,.15,.15],[.75,.145,.145],[.95,.14,.115]],12,R)},(x,y)=>y>.56?[h,h,0]:y<.42?[h+1,h+1,0]:[h+1,h,(y-.42)/.14]);
    parte(()=>{g.loft([[-.075,.03,.030,.045],[-.05,.042,.045,.055],[.03,.046,.052,.055],[.10,.050,.040,.045],[.16,.046,.030,.035],[.195,.025,.018,.025]].map(([z,w,h2,cy])=>Array.from({length:10},(_,i)=>{const t=i/10*2*Math.PI;return[x+Math.cos(t)*w,Math.max(.004,cy+Math.sin(t)*h2),z]})),Z)},uno(h+2))}
  const G2=g.fin(),n=W.length,si=new Uint16Array(n*4),sw=new Float32Array(n*4);W.forEach(([a,b,t],i)=>{si[i*4]=a;si[i*4+1]=b;sw[i*4]=1-t;sw[i*4+1]=t});G2.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));G2.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));return G2}

/* ---------- Reflejos y posproceso ---------- */
export function crearReflejos(R,uniforms,geomMat){const pm=new T.PMREMGenerator(R),S=new T.Scene();S.add(new T.Mesh(new T.SphereGeometry(60,24,16),geomMat));const p=new T.Mesh(new T.CircleGeometry(58,24),new T.MeshBasicMaterial({color:'#4a4a42'}));p.rotation.x=-PI/2;p.position.y=-1.5;S.add(p);let v=null;return(escena,dia)=>{p.material.color.setRGB(.10*dia+.006,.10*dia+.006,.085*dia+.008);const n=pm.fromScene(S,.02,.1,200);escena.environment=n.texture;v?.dispose();v=n}}
/* Escena + oclusión ambiental + niebla volumétrica con rayos de sol, a media resolución */
const VQ='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const N={a:{value:.0003},b:{value:2600},H:{value:55},c:{value:new T.Color()},ray:{value:1}};
class PaseEscena extends Pass{constructor(R,E,cam,sol,w,h,ms){super();Object.assign(this,{E,cam,sol});
    this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:ms});this.rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);const op={type:T.HalfFloatType,depthBuffer:false};this.a=new T.WebGLRenderTarget(w/2,h/2,op);this.b=new T.WebGLRenderTarget(w/2,h/2,op);
    const com={tD:{value:this.rt.depthTexture},iP:{value:cam.projectionMatrixInverse},P:{value:cam.projectionMatrix},CW:{value:cam.matrixWorld},px:{value:new T.Vector2()}};this.com=com;
    const DEF=`varying vec2 u;uniform sampler2D tD;uniform mat4 iP,P,CW;uniform vec2 px;vec3 vp(vec2 q){vec4 a=iP*vec4(vec3(q,texture2D(tD,q).x)*2.-1.,1.);return a.xyz/a.w;}\n`;
    const m=(f,un)=>new FullScreenQuad(new T.ShaderMaterial({uniforms:{...com,...un},vertexShader:VQ,fragmentShader:DEF+f,depthTest:false,depthWrite:false}));
    this.q1=m(`#include <packing>
uniform sampler2D tS;uniform mat4 SM;uniform float a,b,H,ray,hs,uT;uniform vec3 sd;
float h2(vec2 p){p=mod(p,1024.);vec3 k=fract(vec3(p.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float z0=texture2D(tD,u).x;vec3 p=vp(u);float d=length(p),ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),ao=1.;
 if(z0<1.&&d<130.){vec3 l=p-vp(u-vec2(px.x,0.)),r=vp(u+vec2(px.x,0.))-p,t=vp(u+vec2(0.,px.y))-p,o=p-vp(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(o.z)<abs(t.z)?o:t));
  float s=0.,R=1.5,es=min(R*P[1][1]/(-p.z)*.5,.22);for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,f=k*18.85+ig*6.283;vec2 q=u+vec2(cos(f)*P[0][0]/P[1][1],sin(f))*k*es;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 v=vp(q)-p;float L=dot(v,v);s+=max(0.,dot(v,n)-.012-d*.0012)/(L+.06)*max(0.,1.-L/(R*R));}
  ao=clamp(1.-s*.30,0.,1.);ao=mix(ao*ao,1.,smoothstep(60.,130.,d));}
 vec3 C=CW[3].xyz,w=(CW*vec4(p,1.)).xyz,D=w-C;float L=z0>=1.?30000.:length(D);D=normalize(D);
 float e0=exp(clamp(-(C.y-b)/H,-6.,1.4)),k=D.y/H;k=abs(k)<1e-5?1e-5:k;float op=e0*(1.-exp(clamp(-k*L,-20.,3.2)))/k;
 vec3 me=C+D*min(L,420.);float nb=n2(me.xz*.006+uT*.012)*.6+n2(me.xz*.019-uT*.02)*.4;float T=exp(-min(a*op*(.45+1.1*nb),1.55));
 float ra=0.;if(ray>.01){float M=min(L,92.),st=M/16.;for(int i=0;i<16;i++){vec3 q=C+D*(float(i)+ig)*st;vec4 sc=SM*vec4(q,1.);vec3 g=sc.xyz/sc.w;float v=1.;if(hs>.5&&g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.&&g.z<1.)v=step(g.z,unpackRGBAToDepth(texture2D(tS,g.xy))+.001);ra+=v*exp(clamp(-(q.y-b)/H,-4.,1.));}
  ra*=st*ray*(.0012+a*.9);float cs=max(dot(D,sd),0.);ra*=.02+1.15*pow(cs,7.)+.16*cs*cs;}
 gl_FragColor=vec4(ao,T,min(ra,1.2),min(d,60000.));}`,{tS:{value:null},SM:{value:sol.shadow.matrix},hs:{value:0},a:N.a,b:N.b,H:N.H,ray:N.ray,sd:U.sd,uT:U.t});
    this.q2=m(`uniform sampler2D tA;void main(){vec4 c=texture2D(tA,u);vec3 s=vec3(0.);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec4 q=texture2D(tA,u+vec2(i,j)*px*2.);float k=exp(-abs(q.a-c.a)/(c.a*.03+.05));s+=q.rgb*k;w+=k;}gl_FragColor=vec4(s/w,c.a);}`,{tA:{value:this.a.texture}});
    this.q3=m(`uniform sampler2D tC,tB;uniform vec3 fc,sc;void main(){vec3 c=texture2D(tC,u).rgb;float d=min(length(vp(u)),60000.);vec3 s=vec3(0.);float w=0.;for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec4 q=texture2D(tB,u+(vec2(i,j)*2.-1.)*px);float k=.0001+exp(-abs(q.a-d)/(d*.03+.05));s+=q.rgb*k;w+=k;}s/=w;
 c*=mix(vec3(s.r),vec3(1.),.10+.12*s.r);c=c*s.g+fc*(1.-s.g)+sc*s.b;gl_FragColor=vec4(c,1.);}`,{tC:{value:this.rt.texture},tB:{value:this.b.texture},fc:N.c,sc:U.sc})}
  setSize(w,h){this.rt.setSize(w,h);const a=Math.max(1,w>>1),b=Math.max(1,h>>1);this.a.setSize(a,b);this.b.setSize(a,b);this.com.px.value.set(1/w,1/h)}
  render(R,wb){R.setRenderTarget(this.rt);R.clear();R.render(this.E,this.cam);const s=this.q1.material.uniforms,mp=this.sol.shadow.map;s.tS.value=mp?mp.texture:null;s.hs.value=mp&&this.sol.castShadow?1:0;R.setRenderTarget(this.a);this.q1.render(R);R.setRenderTarget(this.b);this.q2.render(R);R.setRenderTarget(this.renderToScreen?null:wb);this.q3.render(R)}}
/* Espejo en el plano del piso, para calles mojadas */
export function crearEspejo(R,E,cam){const rt=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType}),v=new T.PerspectiveCamera(),nada=new T.DataTexture(new Uint8Array(4),1,1);nada.needsUpdate=true;U.rt.value=nada;const pl=new T.Plane(),n=new T.Vector3(0,1,0),d=new T.Vector3(),q=new T.Vector4(),cp=new T.Vector4();
  return{tam(w,h){rt.setSize(Math.max(2,w>>1),Math.max(2,h>>1))},apagar(){U.re.value=0;U.rt.value=nada},pinta(h,ocultar){cam.updateMatrixWorld();if(cam.position.y<h+.1){U.re.value=0;return}
    v.position.set(cam.position.x,2*h-cam.position.y,cam.position.z);cam.getWorldDirection(d);v.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(n);v.lookAt(v.position.x+d.x,v.position.y-d.y,v.position.z+d.z);v.far=cam.far;v.updateMatrixWorld();v.projectionMatrix.copy(cam.projectionMatrix);
    U.rm.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);U.rh.value=h;
    pl.setFromNormalAndCoplanarPoint(n,d.set(0,h-.03,0)).applyMatrix4(v.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const e=v.projectionMatrix.elements;q.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const vis=ocultar.map(o=>o.visible);ocultar.forEach(o=>o.visible=false);U.re.value=0;U.rt.value=nada;const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(rt);R.clear();R.render(E,v);R.setRenderTarget(null);R.shadowMap.autoUpdate=au;ocultar.forEach((o,i)=>o.visible=vis[i]);U.rt.value=rt.texture;U.re.value=1}}}
export function crearPost(R,E,cam,sol){const s=R.getSize(new T.Vector2()),rt=new T.WebGLRenderTarget(s.x,s.y,{type:T.HalfFloatType}),C=new EffectComposer(R,rt);C.addPass(new PaseEscena(R,E,cam,sol,s.x,s.y,4));const bl=new UnrealBloomPass(s,.2,.55,1);C.addPass(bl);C.addPass(new OutputPass());
  C.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.22);c+=mix(vec3(-.006,.002,.014),vec3(.014,.006,-.008),l);vec2 d=u-.5;c*=1.-dot(d,d)*.42;gl_FragColor=vec4(c,1.);}`}));
  return{pinta(){bl.strength=.12+U.noche.value*.3;C.render()},tam(w,h,p){C.setPixelRatio(p);C.setSize(w,h)}}}
