// Helicópteros: modelo propio y vuelo sencillo (adelante, giro, subir y bajar).
import * as T from 'three';
import {Geo,col,matAuto} from './grafica.js';
const PI=Math.PI,{sin,cos,min,max,hypot,abs}=Math,cl=(x,a,b)=>x<a?a:x>b?b:x;
export const FH={civil:{n:'Helicóptero',c1:[.70,.71,.72],c2:[.30,.02,.03],heli:1},policia:{n:'Helicóptero de la Policía',c1:[.045,.13,.06],c2:[.62,.66,.60],heli:1,pol:1},negro:{n:'Helicóptero ejecutivo',c1:[.018,.02,.024],c2:[.42,.31,.09],heli:1}};
for(const f of Object.values(FH))Object.assign(f,{l:12.6,w:2.1,en:2.2,al:0,m:2400,vs:20,ojo:[.42,1.74,.72]});
export function mallaHeli(t){const f=FH[t],A=col(...f.c1,8),B=col(...f.c2,8),VI=col(.03,.045,.055,9),ME=col(.20,.21,.22,8),NE=col(.02,.02,.022,18),G=new Geo(),g=new T.Group(),n=26;
  // fuselaje: [z, centro y, medio ancho, medio alto]
  const F=[[3.42,1.02,.04,.04],[3.30,1.05,.30,.24],[3.0,1.13,.56,.44],[2.55,1.24,.78,.62],[2.0,1.36,.93,.80],[1.3,1.44,1.0,.92],[.4,1.47,1.0,.95],[-.6,1.48,.97,.93],[-1.3,1.56,.80,.76],[-1.95,1.74,.50,.48],[-2.5,1.86,.31,.31],[-4.2,1.99,.24,.24],[-6.2,2.12,.18,.18],[-7.9,2.24,.13,.14],[-8.1,2.25,.03,.03]];
  const an=([z,y,w,h])=>Array.from({length:n},(_,i)=>{const a=i/n*2*PI,s=sin(a),c=cos(a),e=.82;return[Math.sign(c)*abs(c)**e*w,y+Math.sign(s)*abs(s)**e*h,z]});
  G.loft(F.map(an).reverse(),(j,i)=>{const k=F.length-2-j,a=(i+.5)/n*360,up=a>8&&a<172,z=F[k][0];if(k<=3&&k>=1&&up&&a>22&&a<158)return VI;if((k===4||k===5||k===6)&&(a>12&&a<52||a>128&&a<168))return(k===5&&(i%6===0))?A:VI;if(a>195&&a<345)return k<9?B:A;if(k>=10)return k===12?B:A;return(a>345||a<8||a>172&&a<195)?B:A});
  // motor, mástil y toma de aire
  const M=[[1.1,2.32,.10,.05],[.8,2.42,.42,.22],[0,2.52,.52,.34],[-1.0,2.50,.48,.32],[-1.9,2.36,.30,.20],[-2.3,2.22,.08,.06]];G.loft(M.map(an).reverse(),(j,i)=>A);for(const s of[1,-1]){G.torno(s*.36,2.52,-1.55,[[0,.11],[.05,.12]],10,ME);G.caja(s*.50,2.38,.35,.05,.22,.42,NE)}G.torno(0,2.75,0,[[0,.13],[.32,.09],[.62,.07]],10,ME);
  // patines
  for(const s of[1,-1]){for(let i=0;i<8;i++){const z0=-1.5+i*.45;G.caja(s*1.12,.06,z0+.22,.08,.08,.46,ME)}G.caja(s*1.12,.13,2.2,.08,.08,.30,ME);for(const z of[-.8,1.2]){G.quad([s*1.16,.1,z],[s*1.16,.1,z+.08],[s*.5,.72,z+.08],[s*.5,.72,z],ME);G.quad([s*1.08,.1,z],[s*.44,.72,z],[s*.44,.72,z+.08],[s*1.08,.1,z+.08],ME)}}
  // cola: aleta vertical, estabilizadores y protector
  const al=(P,w,k)=>{const L=P.map(([y,z])=>[-w,y,z]),R=P.map(([y,z])=>[w,y,z]);G.quad(L[0],L[1],L[2],L[3],k);G.quad(R[3],R[2],R[1],R[0],k);for(let i=0;i<4;i++){const j=(i+1)%4;G.quad(L[i],R[i],R[j],L[j],k)}};al([[2.2,-7.3],[3.55,-8.15],[3.55,-8.65],[2.2,-8.05]],.05,B);al([[2.2,-7.6],[1.35,-8.05],[1.35,-8.35],[2.2,-8.05]],.045,B);for(const s of[1,-1]){G.caja(s*.75,2.06,-6.1,1.3,.05,.5,A);G.caja(s*1.4,1.85,-6.12,.04,.5,.62,B)}
  // puertas y luces
  for(const s of[1,-1]){for(const z of[.12,1.05])G.caja(s*1.005,.95,z,.012,1.15,.02,NE);G.caja(s*1.01,1.18,-.05,.03,.04,.16,ME)}G.torno(0,.40,1.9,[[0,.12],[.1,.16]],10,col(1,.95,.8,11));G.torno(0,.45,-.2,[[0,.05],[.12,.07]],8,col(1,.08,.05,11));
  const m=new T.Mesh(G.fin(),matAuto);m.castShadow=true;g.add(m);
  // rotores
  const R=new Geo(),rp=new T.Group();for(let i=0;i<4;i++){const a=i*PI/2,c=cos(a),s=sin(a),p=(r,w,y)=>[r*c-w*s,y,r*s+w*c];R.quad(p(.25,-.13,.02),p(5.4,-.13,-.10),p(5.4,.13,-.07),p(.25,.13,.06),NE);R.quad(p(.25,.13,.03),p(5.4,.13,-.10),p(5.4,-.13,-.13),p(.25,-.13,-.01),NE);R.quad(p(5.0,-.13,-.085),p(5.4,-.13,-.095),p(5.4,.13,-.065),p(5.0,.13,-.055),col(.7,.55,.05,18))}R.torno(0,-.1,0,[[0,.2],[.18,.16],[.24,.05]],10,ME);const rm=new T.Mesh(R.fin(),matAuto);rm.castShadow=true;rp.add(rm);rp.position.set(0,3.36,0);g.add(rp);
  const Q=new Geo();for(let i=0;i<2;i++){const c=cos(i*PI),r=.85;Q.quad([0,.05,.05],[0,r*c,.08],[0,r*c,-.08],[0,.05,-.05],NE);Q.quad([.01,.05,-.05],[.01,r*c,-.08],[.01,r*c,.08],[.01,.05,.05],NE)}const rc=new T.Mesh(Q.fin(),matAuto);rc.position.set(.22,2.32,-8.0);g.add(rc);
  const disco=new T.Mesh(new T.CircleGeometry(5.4,40),new T.MeshBasicMaterial({color:'#15181a',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));disco.rotation.x=-PI/2;disco.position.y=3.34;g.add(disco);
  // cabina para la vista de primera persona: tablero, parales, techo y mandos
  const K=new Geo(),DU=col(.035,.038,.042,18),PA=col(.10,.105,.11,18),LU=col(.35,.9,.45,11),LA=col(1,.62,.15,11),AZ=col(.12,.32,.62,11);
  K.caja(0,1.02,2.12,1.25,.34,.30,DU);K.caja(0,1.21,2.06,1.32,.04,.42,PA);K.caja(0,.75,1.75,.34,.5,.6,DU);K.caja(0,.55,1.2,1.9,.05,2.4,PA);
  for(const x of[-.44,-.22,0,.22,.44]){K.caja(x,1.10,1.965,.17,.13,.012,x?AZ:LU);K.caja(x,.95,1.965,.12,.08,.012,x>0?LA:LU)}
  for(const q of[1,-1]){K.quad([q*.93,1.0,2.25],[q*.98,1.0,2.18],[q*.74,2.24,1.18],[q*.68,2.24,1.24],DU);K.quad([q*.98,1.0,2.18],[q*.93,1.0,2.25],[q*.68,2.24,1.24],[q*.74,2.24,1.18],DU);K.caja(q*.96,.80,1.0,.06,.42,2.4,A);K.caja(q*.93,1.6,.32,.05,1.3,.07,DU);K.caja(q*.42,.86,.55,.5,.12,.5,PA);K.caja(q*.42,1.3,.28,.5,.8,.10,PA);K.caja(q*.42,.92,1.22,.035,.55,.035,PA);K.caja(q*.42,1.2,1.21,.05,.12,.06,NE)}
  K.caja(0,2.32,.7,1.5,.05,1.1,PA);K.caja(0,2.20,1.15,.24,.14,.4,DU);K.caja(0,1.72,1.72,.045,.045,.045,DU);K.quad([-.025,1.22,2.22],[.025,1.22,2.22],[.025,2.26,1.24],[-.025,2.26,1.24],DU);K.quad([.025,1.22,2.22],[-.025,1.22,2.22],[-.025,2.26,1.24],[.025,2.26,1.24],DU);
  const ca=new T.Mesh(K.fin(),matAuto);ca.visible=false;g.add(ca);g.userData={rp,rc,disco,cu:m,ca};return g}
/* m: ade, giro, sube (-1..1) */
export function volarH(e,f,m,dt,suelo){const vivo=e.vivo!==false,Y=suelo(e.x,e.z)+.08;e.toque=null;e.gas=cl(e.gas+(vivo&&(e.enc||m.sube>.05)?dt*.45:-dt*.25),0,1);if(m.sube>.05)e.enc=1;const lis=e.gas>.92&&vivo,s=sin(e.h),c=cos(e.h);
  if(e.tierra){e.vx*=max(0,1-dt*6);e.vz*=max(0,1-dt*6);e.ca+=(0-e.ca)*min(1,dt*4);e.ala+=(0-e.ala)*min(1,dt*4);e.y=Y;e.w=0;if(lis&&m.sube>.1){e.tierra=false;e.w=.6;e.y+=.05}}
  else{const sub=vivo?m.sube:-1,vm=vivo?1:.3;e.w+=((vivo?(sub>0?11*sub:9*sub):-26)-e.w)*min(1,dt*(vivo?1.5:.5));if(vivo&&sub<0){const lib=2.2+max(0,e.y-max(Y,e.ba??-1e9))*.55;if(e.w<-lib)e.w+=(-lib-e.w)*min(1,dt*7)}const ad=m.ade*vm*62,la=0;const a=.62;e.vx+=(s*ad-e.vx)*min(1,dt*a*(m.ade?1:.55));e.vz+=(c*ad-e.vz)*min(1,dt*a*(m.ade?1:.55));const vf=e.vx*s+e.vz*c;e.gi=(e.gi||0)+((vivo?m.giro*1.35/(1+abs(vf)*.012):3.2)-(e.gi||0))*min(1,dt*2.6);e.h-=e.gi*dt;
    // al girar arrastra la velocidad hacia donde mira
    const V=hypot(e.vx,e.vz),k=min(1,dt*1.3);if(V>2&&vf>0){e.vx+=(sin(e.h)*V-e.vx)*k;e.vz+=(cos(e.h)*V-e.vz)*k}
    e.ca+=((-cl(m.ade*.24+vf*.0018,-.3,.34))-e.ca)*min(1,dt*2.4);e.ala+=(cl(e.gi*(.10+vf*.007),-.55,.55)-e.ala)*min(1,dt*2.6);e.x+=e.vx*dt;e.z+=e.vz*dt;e.y=min(e.y+e.w*dt,6200);
    const p=suelo(e.x,e.z)+.08;if(e.y<=p){const go=-e.w;e.y=p;e.toque={go,mal:go>7.5||V>16&&go>1||!vivo};e.tierra=true;e.w=0}}
  e.u=hypot(e.vx,e.vz);return e}
export function sonidoH(C){const n=C.sampleRate,b=C.createBuffer(1,n,n),d=b.getChannelData(0);let a=0;for(let i=0;i<n;i++){const t=(i/n*13)%1;a=.82*a+.18*(Math.random()*2-1);d[i]=a*2.6*Math.exp(-t*7)+.5*sin(2*PI*46*t/13)*Math.exp(-t*9)}const s=C.createBufferSource(),f=C.createBiquadFilter(),g=C.createGain(),o=C.createOscillator(),g2=C.createGain();s.buffer=b;s.loop=true;f.type='lowpass';g.gain.value=g2.gain.value=0;s.connect(f).connect(g).connect(C.destination);s.start();o.type='triangle';o.connect(g2).connect(C.destination);o.start();return(v,on,dentro)=>{const t=C.currentTime,S=(p,x)=>p.setTargetAtTime(x,t,.12);if(!v||!on||v.hp<=0){S(g.gain,0);S(g2.gain,0);return}const r=v.e.gas;S(s.playbackRate,.25+.8*r);S(f.frequency,(dentro?500:1300)+500*r);S(g.gain,(.10+.30*r)*(dentro?.7:1));S(o.frequency,300+520*r);S(g2.gain,.010*r)}}
