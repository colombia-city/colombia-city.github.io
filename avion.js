// Aviones: física de vuelo (adaptada de Bogotown, MIT), modelos y cabina.
import * as T from 'three';
import {matAuto} from './grafica.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,{sin,cos,exp,abs,min,max,hypot,atan2,sqrt,PI}=Math,GR=9.81;
export const FI={ // masa, ala, empuje (N), potencia (W, solo hélice), rueda libre…
 avioneta:{n:'Avioneta',l:8.3,w:1.5,en:5.5,m:1050,S:16.2,CL0:.30,CLa:5,CLm:1.6,CD0:.032,k:.057,E:2600,P:125000,bat:1.65,fr:.34,rol:.85,cab:.34,ojo:[.27,1.80,.06],al:0},
 jet:{n:'Avión de pasajeros',l:37.6,w:4,en:17,m:62000,S:125,CL0:.42,CLa:5.4,CLm:2.1,CD0:.030,k:.045,E:205000,P:0,bat:13,fr:.36,rol:.55,cab:.20,ojo:[0,4.4,18.6],al:3.7},
 grande:{n:'Avión de fuselaje ancho',l:56.7,w:5.9,en:30,m:165000,S:330,CL0:.42,CLa:5.3,CLm:2.1,CD0:.028,k:.042,E:520000,P:0,bat:22,fr:.34,rol:.42,cab:.16,ojo:[0,6,28.2],al:5},
 helice:{n:'Avión de hélice',l:27.2,w:2.9,en:13.5,m:19000,S:61,CL0:.40,CLa:5.4,CLm:2.0,CD0:.032,k:.040,E:78000,P:3.4e6,bat:10,fr:.36,rol:.6,cab:.24,ojo:[0,3.3,13.4],al:2.6}};
export const TIPOS3=['jet','grande','helice'];
for(const f of Object.values(FI)){f.a0=(f.CLm-f.CL0)/f.CLa;f.vs=sqrt(2*f.m*GR/(.95*f.S*f.CLm))}
const dens=y=>.95*exp(-max(0,y-2550)/9500);
/* estado: x,z,y,h (rumbo del juego), u horizontal, w vertical, ca cabeceo, ala alabeo (+ derecha), gas */
export function volar(e,f,m,dt,suelo){const W=f.m*GR,V=hypot(e.u,e.w),q=.5*dens(e.y)*V*V*f.S,mv=V/(f.vs*1.107),ma=cl(mv,0,1)**2,b=f.l*.2,Y=(x,z)=>suelo(x,z)+.08,pen=()=>(Y(e.x+sin(e.h)*b,e.z+cos(e.h)*b)-Y(e.x-sin(e.h)*b,e.z-cos(e.h)*b))/(2*b);
  e.gas=cl(e.gas+m.gas*.55*dt,0,1);const fd=f.P?1.132*dens(e.y)/1.225-.132:.72*dens(e.y)/.95+.28,Em=f.P?min(f.E,f.P*.8/max(V,1)):f.E*(1-min(.45,V/520)),TT=(e.vivo===false?0:e.gas)*fd*Em;
  const CL=a=>a>f.a0?max(.75,f.CLm-6*(a-f.a0)):max(-.9,f.CL0+f.CLa*a),CD=(c,a)=>f.CD0*(1+(V>150?((V-150)/55)**2:0))+f.k*c*c+1.4*max(0,abs(a)-f.a0);e.toque=null;
  if(e.tierra){const g=pen(),ba=Math.atan(g),vr=f.vs*.73;let r=e.ca-ba;const me=V>vr?max(0,m.ca)*.215*cl((V-vr)/(f.vs*.2),0,1):0;r+=(me-r)*(1-exp(-dt*2.6));e.ca=ba+r;e.ala*=exp(-dt*6);const c=CL(r),L=q*c,D=q*CD(c,r),N=max(0,W-L-TT*sin(r)),ro=(.03+(m.fr?f.fr:0))*N,ac=TT*cos(r)-D*Math.sign(e.u)-W*sin(ba);
    if(abs(e.u)<.15&&abs(ac)<=ro)e.u=0;else{const an=e.u,s=Math.sign(e.u)||Math.sign(ac);e.u+=(ac-s*ro)/f.m*dt;if(an*e.u<0)e.u=0}
    e.ti=(e.ti||0)+(m.ti-(e.ti||0))*(1-exp(-dt*5));const k=.6/f.bat;e.h-=e.ti*k/hypot(1,k*e.u*e.u/2.4)*e.u*dt;e.x+=sin(e.h)*e.u*dt;e.z+=cos(e.h)*e.u*dt;e.y=Y(e.x,e.z);e.w=e.u*g;e.perd=false;if(L*cos(ba)+TT*sin(e.ca)>W&&r>.02){e.tierra=false;e.y+=.03}return e}
  const se=atan2(e.w,max(e.u,.1)),al=cl((e.ca-se)/max(.5,cos(e.ala)),-.6,.9);e.perd=al>f.a0;const c=CL(al),L=q*c,D=q*CD(c,al),s=sin(se),k=cos(se);e.u=max(0,e.u+(TT*cos(e.ca)-D*k-L*cos(e.ala)*s)/f.m*dt);e.w+=((TT*sin(e.ca)-D*s+L*cos(e.ala)*k)/f.m-GR)*dt;
  e.ti=(e.ti||0)+(m.ti-(e.ti||0))*(1-exp(-dt*3));e.h-=(L*sin(e.ala)/(f.m*max(e.u,12))+e.ti*.09*ma)*dt;const ri=m.ca*f.cab*ma-(e.perd?.34+1.2*(al-f.a0):0);e.ca=cl(e.ca+ri*dt,-.75,.62);
  // sin tocar el mando, las alas se nivelan solas
  const ni=abs(m.al)<.08?-cl(e.ala*1.1,-.35,.35):0;e.ala=cl(e.ala+(m.al*f.rol*ma+ni)*dt,-1.05,1.05);e.x+=sin(e.h)*e.u*dt;e.z+=cos(e.h)*e.u*dt;e.y+=e.w*dt;
  const p=Y(e.x,e.z);if(e.y<=p){const g=pen(),go=max(0,e.u*g-e.w);e.y=p;const mal=go>5.5||abs(e.ala)>.24||e.ca-Math.atan(g)<-.13;e.toque={go,mal};if(mal){e.tierra=true}else if(go>=2.6)e.w=e.u*g+.35*go;else{e.tierra=true;e.w=e.u*g}}return e}

let J=null;const AE=[0xd4132c,0x1f1a7e,0x5e2a86,0x1b4f9c,0x174a9c,0x0c3f7d,0xc8102e,0x142a63,0x0b1f4d,0xc8102e,0xf26a21,0xd4132c,0x1f1a7e,0x4e3423,0x4d2a86,0x10335f,0x7b838a],ZO=[[0,0,0,1,1,2,3,5,0,1,4],[0,4,10],[11,12,13,14,15,11],[16,4],[16],[0,0,1,1,2,3,5]],GD=[0,6,7,8,9,0],ge=new Map();
export const cargarJets=()=>J?Promise.resolve(J):fetch('./modelos/aviones.json').then(r=>r.json()).then(d=>J=d).catch(()=>null);
export const pintura=(t,zo,k)=>t===1&&zo===0?GD[k%GD.length]:ZO[zo][k%ZO[zo].length];
function geo(t,a,lod){const id=t+'_'+a+lod;if(ge.has(id))return ge.get(id);const Q=J[t][lod],P=[],N=[],K=[],S=[],c=new T.Color(AE[a]).toArray();Q.forEach(([p,n,e],parte)=>{for(const v of p)P.push(v/100);for(const v of n)N.push(v/100);for(let i=0;i<p.length/9;i++){const r=[e[i*3]/255,e[i*3+1]/255,e[i*3+2]/255],k=parte?c:r,b=r[2]>r[0]+.03&&r[0]<.2;for(let j=0;j<3;j++){K.push(...k);S.push(parte?8:b?9:r[0]<.05?12:8)}}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setAttribute('sup',new T.Float32BufferAttribute(S,1));g.computeBoundingSphere();ge.set(id,g);return g}
export function mallaJet(t,a){const o=new T.Mesh(geo(t,a,'l'),matAuto);o.castShadow=true;o.userData.lod=d=>{const g=geo(t,a,d<160?'c':'l');if(o.geometry!==g)o.geometry=g};return o}
let mod=null;export const cargarAvioneta=()=>mod||(mod=import('./modeloAvioneta.js').catch(()=>null));
export async function mallaAvioneta(){const m=await cargarAvioneta();if(!m)return null;const A=m.modeloAvioneta(T),o=new T.Group();A.g.rotation.y=PI;o.add(A.g);A.g.traverse(q=>{if(q.isMesh)q.castShadow=true});A.piloto.visible=false;o.userData.av=A;return o}
/* motor de hélice y turbina, sintetizados */
export function crearSonido(C){const n=C.sampleRate,b=C.createBuffer(1,n*2,n),d=b.getChannelData(0);let a=0;for(let i=0;i<d.length;i++){a=.9*a+.1*(Math.random()*2-1);d[i]=2.4*a}for(let i=0;i<2000;i++){const k=i/2000;d[d.length-2000+i]=d[d.length-2000+i]*(1-k)+d[i]*k}
  const rui=C.createBufferSource();rui.buffer=b;rui.loop=true;const f1=C.createBiquadFilter(),g1=C.createGain();f1.type='lowpass';g1.gain.value=0;rui.connect(f1).connect(g1).connect(C.destination);rui.start();const o=C.createOscillator(),o2=C.createOscillator(),f2=C.createBiquadFilter(),g2=C.createGain();o.type='sawtooth';o2.type='triangle';f2.type='lowpass';g2.gain.value=0;o.connect(f2);o2.connect(f2);f2.connect(g2).connect(C.destination);o.start();o2.start();let r=0;
  return(dt,v,on,dentro)=>{const t=C.currentTime,S=(p,x)=>p.setTargetAtTime(x,t,.1);if(!v||!on||v.hp<=0){S(g1.gain,0);S(g2.gain,0);r=0;return}const G=v.e.gas,V=Math.abs(v.v);r+=(.25+.75*G-r)*min(1,dt*1.4);if(v.f.P){const h=22+58*r;S(o.frequency,h);S(o2.frequency,h*2.01);S(f2.frequency,dentro?420+500*r:700+1500*r);S(g2.gain,.055+.075*r);S(f1.frequency,300+12*V);S(g1.gain,min(.13,.02+V*.0012))}else{S(o.frequency,190+430*r);S(o2.frequency,900+2100*r);S(f2.frequency,900+2600*r);S(g2.gain,dentro?.004:.010+.012*r);S(f1.frequency,(dentro?260:500)+1500*r*r);S(g1.gain,(.07+.26*r)*(dentro?.7:1))}}}
