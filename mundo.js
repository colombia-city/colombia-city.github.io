// Mundo: relieve, carreteras, manzanas y edificios. 1 unidad = 1 metro.
import * as SUB from './subsuelo.js';
import * as EST from './estaciones.js';
import * as AERO from './aero.js';
import {crearLejos} from './lejos.js';
import * as INT from './interior.js';
import {detalla,tejado} from './casas.js';
import * as ESP from './espacio.js';
import * as FOSO from './foso.js';
import {parche,parches,hondo} from './relieve2.js';
import * as SIT from './sitios.js';
import * as CAB from './cables.js';
import * as T from 'three';
import {clamp,mix,smooth,hash,rng} from './util.js';
import * as RED from './red.js';
export {clamp,mix,smooth,hash,rng,RED};
import {crearHitos} from './hitos.js';
import {ESPECIES} from './flora.js';
import {atlasBarrio,rotulos,rotulosCelda,marcarCentros,abrevia} from './letreros.js';
import {matHoja,matAgua,matPol,matVia2,matVia3,U,Geo,col,matV,matVia,matTer,matTej,matEdi,matPasto,matCharco} from './grafica.js';
export {U,Geo};
import {DISTRITO,MUNICIPIOS,LIMITE,BOGOTA,CERROS,RELIEVE,PORTALES,VIAS} from './datos.js';

const LAT0=4.5981,LON0=-74.0760; // Plaza de Bolívar = (0,0)
export const aXZ=(la,lo)=>[(lo-LON0)*110980,-(la-LAT0)*110574];
function noise(x,z,s){const i=Math.floor(x),j=Math.floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hash(i,j,s),hash(i+1,j,s),f),mix(hash(i,j+1,s),hash(i+1,j+1,s),f),g)*2-1}
const ridged=(x,z,s)=>1-2*Math.abs(noise(x,z,s));

export const pueblos=MUNICIPIOS.map(([n,la,lo,pop,alt])=>{const[x,z]=aXZ(la,lo);return{n,x,z,pop,alt,r:clamp(170+Math.sqrt(pop)*4.2,270,1800)}});
export const distrito=DISTRITO.map(p=>aXZ(...p)),limite=LIMITE.map(p=>aXZ(...p)), polBog=BOGOTA.map(p=>aXZ(...p));
const cerros=CERROS.map(p=>aXZ(...p));
export function dentro(P,x,z){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r}return r}
function dSeg(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function dLinea(P,x,z,cerrada){let m=1e9;for(let i=cerrada?0:1;i<P.length;i++)m=Math.min(m,dSeg(x,z,P[(i+P.length-1)%P.length],P[i]));return m}

/* ---------- Carreteras: un punto cada 25 m ---------- */
export const RX=[],RZ=[],RV=[],RCorte=[];
const porNombre=Object.fromEntries(pueblos.map(p=>[p.n,p]));
export const vias=VIAS.map(v=>({n:v[0]}));
const conectados=new Set();
function tender(id,A,B,altA,altB){
  const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(2,Math.round(L/25)),px=-(B[1]-A[1])/L,pz=(B[0]-A[0])/L;
  const plano=Math.abs(altA-2560)<130&&Math.abs(altB-2560)<130,a1=Math.min(L*(plano?.03:.07),900),a2=plano?0:Math.min(110,L*.03),s=(A[0]+B[1])|0;
  let abierto=false;
  for(let i=0;i<=n;i++){const t=i/n,e=Math.min(1,t*5,(1-t)*5),d=L*t;
    const o=e*(noise(d/3200,3.3,s)*a1+Math.sin(d/210+s)*noise(d/900,7.7,s)*a2);
    const x=A[0]+(B[0]-A[0])*t+px*o,z=A[1]+(B[1]-A[1])*t+pz*o;
    if(dentro(polBog,x,z)){if(abierto)RCorte[RX.length-1]=1;abierto=false;continue}
    RX.push(x);RZ.push(z);RV.push(id);RCorte.push(0);abierto=true}
  RCorte[RX.length-1]=1;
}
const nodo=n=>n[0]==='@'?[aXZ(...PORTALES[n]),2560]:[[porNombre[n].x,porNombre[n].z],porNombre[n].alt];
VIAS.forEach((v,id)=>{for(let i=2;i<v.length;i++){const[a,ha]=nodo(v[i-1]),[b,hb]=nodo(v[i]);tender(id,a,b,ha,hb);conectados.add(v[i-1]);conectados.add(v[i])}});
{ // los demás pueblos se unen al vecino ya conectado más cercano
  const id=vias.push({n:'Vía veredal'})-1;let falta=pueblos.filter(p=>!conectados.has(p.n));
  while(falta.length){let m=1e9,a,b;for(const p of falta)for(const q of pueblos)if(conectados.has(q.n)){const d=Math.hypot(p.x-q.x,p.z-q.z);if(d<m){m=d;a=q;b=p}}
    tender(id,[a.x,a.z],[b.x,b.z],a.alt,b.alt);conectados.add(b.n);falta=falta.filter(p=>p!==b)}
}
const RH=new Map(),RG=new Map(),kk=(a,b)=>a*100003+b;
RX.forEach((x,i)=>{const k=kk(Math.floor(x/500),Math.floor(RZ[i]/500));(RH.get(k)||RH.set(k,[]).get(k)).push(i);if(i%6===0){const q=kk(Math.floor(x/2400),Math.floor(RZ[i]/2400));(RG.get(q)||RG.set(q,[]).get(q)).push(i)}});
export function viaCerca(x,z){let m=1e9,id=-1;const a=Math.floor(x/500),b=Math.floor(z/500);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const L=RH.get(kk(i,j));if(L)for(const p of L){const d=(RX[p]-x)**2+(RZ[p]-z)**2;if(d<m){m=d;id=p}}}
  if(id<0)return{d:1e9,id};let d=Math.sqrt(m);
  if(d<60)for(const o of[id-1,id])if(o>=0&&!RCorte[o]&&o+1<RX.length)d=Math.min(d,dSeg(x,z,[RX[o],RZ[o]],[RX[o+1],RZ[o+1]]));
  return{d,id}}
function dVia(x,z){let m=5.8e6;const a=Math.floor(x/2400),b=Math.floor(z/2400);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const L=RG.get(kk(i,j));if(L)for(const p of L){const d=(RX[p]-x)**2+(RZ[p]-z)**2;if(d<m)m=d}}return Math.sqrt(m)}

/* ---------- Relieve ---------- */
const apoyos=[...pueblos.map(p=>[p.x,p.z,p.alt]),...RELIEVE.map(([a,b,h])=>[...aXZ(a,b),h])];
export function altura(x,z){
  const real=RED.relieve(x,z);if(real&&real[1]>.995)return real[0];
  let s=0,w=0;for(const p of apoyos){const dx=x-p[0],dz=z-p[1],d=dx*dx+dz*dz+1.4e6,q=1/(d*d);s+=p[2]*q;w+=q}
  let h=s/w;
  let bog=x>-16500&&x<7000&&z>-24500&&z<15500?(dentro(polBog,x,z)?0:dLinea(polBog,x,z,true)):1e5;
  let q=smooth(120,2100,dVia(x,z));if(bog<1500)q=Math.min(q,smooth(0,1500,bog));
  for(const p of pueblos){const d=Math.abs(x-p.x)<4000&&Math.abs(z-p.z)<4000?Math.hypot(x-p.x,z-p.z):1e5;if(d<p.r+1500)q=Math.min(q,smooth(p.r+60,p.r+1500,d))}
  const rel=smooth(30,240,Math.abs(h-2565)),am=(.03+.97*q)*(.05+.95*rel);
  h+=am*(ridged(x/6100,z/6100,1)*330+ridged(x/1900,z/1900,2)*110+noise(x/620,z/620,3)*22);
  if(x>-3000&&x<14000&&z>-29000&&z<20000){const d=dLinea(cerros,x,z),t=clamp(1-d/1650,0,1);if(t>0){const c=mix(3000,3160,noise(x/900,z/900,5)*.5+.5);if(c>h)h+=(c-h)*Math.pow(t,1.9)}
    }
  return Math.max(real?mix(h,real[0],real[1]):h,170)}
const mm=aXZ(4.6058,-74.0555);export const enBog=RED.calleReal;export const MONS={x:mm[0],z:mm[1],h:RED.relieve(mm[0],mm[1])[0]+4};
const C=32;let HC=new Map();
function hl(i,j){const k=i*1000003+j;let h=HC.get(k);if(h===undefined){if(HC.size>400000)HC=new Map();h=altura(i*C,j*C);HC.set(k,h)}return h}
export function suelo(x,z){const p=parches.length?parche(x,z):null;if(p&&p[1]>=1)return p[0];const s=suelo0(x,z);return p?mix(s,p[0],p[1]):s}
function suelo0(x,z){const i=Math.floor(x/C),j=Math.floor(z/C),f=x/C-i,g=z/C-j,b=hl(i+1,j),c=hl(i,j+1);
  if(f+g<1){const a=hl(i,j);return a+(b-a)*f+(c-a)*g}const d=hl(i+1,j+1);return d+(c-d)*(1-f)+(b-d)*(1-g)}

// piso real para quien está a la altura y: terreno, puente, andén de estación…
export const piso=(x,z,y)=>{if(INT.act&&INT.es(y))return INT.act.y;const s=suelo(x,z);{const q=SIT.piso(x,z,y,s);if(q>s+.02)return q}if(y>s+3.2&&RED.calleReal(x,z)){const t=INT.techo(x,z,y);if(t!==null)return t}if(SUB.listo){const b=SUB.pisoS(x,z,y,s);if(b!==s)return b}if(!RED.calleReal(x,z))return s;const t=RED.pisoT(x,z,y+.6,s,suelo);return EST.listo?Math.max(t,EST.pisoE(x,z,y,s)):t};
await ESP.carga;RED.ponCarril(ESP.enCarril);ESP.ponHueco(SUB.enHueco);EST.ponRed(RED);await ESP.ponPuentes(suelo,hash);
export{SUB,EST,AERO,INT,ESP,SIT,CAB};
/* ---------- Mallas urbanas ---------- */
const G19=19*Math.PI/180;
const GRANDES_CRA=new Set([7,10,14,30,50,68,72,86,104]),GRANDES_CLL=new Set([-25,-12,1,6,13,19,26,45,53,63,72,80,100,116,127,134,147,170,183]);
function malla(o){o.th=Math.atan2(-o.uz,o.ux);o.memo=new Map();
  o.xz=(u,v)=>[o.cx+u*o.ux+v*o.vx,o.cz+u*o.uz+v*o.vz];o.uv=(x,z)=>{x-=o.cx;z-=o.cz;return[x*o.ux+z*o.uz,x*o.vx+z*o.vz]};
  o.hay=(i,j)=>{const k=kk(i,j);let r=o.memo.get(k);if(r===undefined){r=o._hay(i,j);o.memo.set(k,r)}return r};
  o.tramo=(i,j,d)=>d===0?o.hay(i+1,j)||o.hay(i+1,j+1):d===1?o.hay(i,j+1)||o.hay(i+1,j+1):d===2?o.tramo(i-1,j,0):o.tramo(i,j-1,1);
  o.nudo=(i,j)=>o.xz((i+.5)*o.bu,(j+.5)*o.bv);return o}
export const bogota=malla({id:0,n:'Bogotá',cx:0,cz:0,bu:100,bv:110,ux:-Math.cos(G19),uz:-Math.sin(G19),vx:Math.sin(G19),vz:-Math.cos(G19),
  cra:i=>i+8,cll:j=>j+11,hu(i){return GRANDES_CRA.has(i+8)?13:5},hv(j){return GRANDES_CLL.has(j+11)?13:5},
  _hay(i,j){const[x,z]=this.xz(i*100,j*110);return dentro(polBog,x,z)}});
export const mallas=[...pueblos.map((p,q)=>malla({id:q+1,n:p.n,p,cx:p.x,cz:p.z,bu:90,bv:90,ux:-1,uz:0,vx:0,vz:-1,cra:i=>i+5,cll:j=>j+5,
  hu:i=>p.pop>4e4&&i%6===0?13:5,hv:j=>p.pop>4e4&&j%6===0?13:5,
  _hay(i,j){const[x,z]=this.xz(i*90,j*90);return Math.hypot(i*90,j*90)*(1+.12*Math.sin(Math.atan2(j,i)*5+q))<p.r&&!RED.urbano(x,z)}}))];
export const nomCra=c=>c>0?'Carrera '+c:'Carrera '+(1-c)+' Este', nomCll=c=>c>0?'Calle '+c:'Calle '+(1-c)+' Sur';
export const esquina=(c,k)=>{const n=RED.esquinaReal(c,k);return[n.x,n.z]};
export function mallasCerca(x,z,R){return mallas.filter(g=>g.p?Math.hypot(x-g.cx,z-g.cz)<g.p.r+R:x>-17000&&x<8000&&z>-25500&&z<16500)}
export function mallaEn(x,z){for(const g of mallasCerca(x,z,60)){const[u,v]=g.uv(x,z);const i=Math.round(u/g.bu),j=Math.round(v/g.bv);if(g.hay(i,j))return{g,i,j,u,v}}return null}
export function enCalle(x,z){const q=RED.cerca(x,z,16);if(q&&q.d<q.e.hw+.3)return true;const m=mallaEn(x,z);if(m){const{g,u,v}=m,a=Math.round(u/g.bu-.5),b=Math.round(v/g.bv-.5);if(Math.abs(u-(a+.5)*g.bu)<g.hu(a)||Math.abs(v-(b+.5)*g.bv)<g.hv(b))return true}return viaCerca(x,z).d<5.5}

/* Lotes: {u,v,w,d,h,c:[r,g,b],s estilo,y,x,z,techo} */
const COL={colonial:['#f2ead8','#e8b94a','#4f86b5','#c9543c','#6aa58a','#efe3c4','#d98a4a','#f7f4ec'],ladrillo:['#a5553a','#b4653f','#96492f','#bd7650','#8d4a35'],torre:['#c9ccca','#8fa3ad','#a5553a','#d8cfbf','#66757d','#b9a78c'],sur:['#b8683f','#a85c3a','#c4835a','#cfc6b8','#8fb0a8','#d9b45c'],bodega:['#b9bcb8','#d4d2c8','#7f97a6','#c5a27d']};
const RGB=Object.fromEntries(Object.entries(COL).map(([k,v])=>[k,v.map(h=>new T.Color(h).toArray())]));
const hex=h=>new T.Color(h).toArray();
const ESPECIAL={ // manzanas alrededor de la Plaza de Bolívar
 '0,0':[], '-1,0':'catedral','0,-1':'capitolio','1,0':[[0,0,46,96,17,'#d9c9a2',2,0]],'0,1':[[0,0,80,86,24,'#d6c7a0',2,0]]};
const bloques=new Map();
export function esParque(g,i,j){if(!g.p){const c=g.cra(i)-.5,k=g.cll(j)-.5;if(i===0&&j===0)return true;if(c>50&&c<66&&k>53&&k<64)return true;if(c<7&&k>35&&k<39)return true;if(i>=-1&&i<=1&&Math.abs(j)<2)return false}else if(!i&&!j)return true;else if(i===-1&&!j)return false;return hash(i,j,g.id+9)<.045}
export function bloque(g,i,j){
  const k=g.id+':'+i+':'+j;let b=bloques.get(k);if(b)return b;
  if(bloques.size>7000){let n=0;for(const q of bloques.keys()){bloques.delete(q);if(++n>2500)break}}
  const cu=i*g.bu,cv=j*g.bv,u0=cu-g.bu/2+g.hu(i-1),u1=cu+g.bu/2-g.hu(i),v0=cv-g.bv/2+g.hv(j-1),v1=cv+g.bv/2-g.hv(j);
  b={g,i,j,k,u0,u1,v0,v1,lotes:[],parque:esParque(g,i,j),tienda:null,esp:null};bloques.set(k,b);
  const r=rng(i,j,g.id*7+1),pick=a=>a[Math.floor(r()*a.length)];
  const lote=(u,v,w,d,h,c,s,techo=0)=>{const[x,z]=g.xz(u,v);if(g.p&&viaCerca(x,z).d<7+Math.max(w,d)*.55)return null;
    const l={u,v,w,d,h,c,s,x,z,y:suelo(x,z),techo,seed:r()};b.lotes.push(l);return l};
  if(!g.p){ // estación de bus articulado en la Caracas
    if(g.cra(i)===14&&j%4===0&&g.hay(i+1,j))lote(cu+50,cv,5,58,4.2,hex('#d8dfe0'),3)}
  const esp=!g.p&&ESPECIAL[i+','+j];
  if(esp){if(typeof esp==='string'){b.esp=esp;if(esp==='catedral')lote(cu-4,cv,52,74,19,hex('#dccda6'),0);else lote(cu,cv,74,62,15,hex('#e0d3b0'),2)}
    else for(const e of esp)lote(cu+e[0],cv+e[1],e[2],e[3],e[4],hex(e[5]),e[6],e[7]);return b}
  if(b.parque)return b;
  if(g.p&&i===-1&&j===0){b.esp='iglesia';lote(cu+18,cv,18,40,12,hex('#f4efe2'),0,1)}
  const c=g.cra(i)-.5,q=g.cll(j)-.5;let pal,hmin,hmax,an=[11,18],s=1,techo=0,alto=0;
  if(g.p){pal=RGB.colonial;hmin=3.6;hmax=6.8;techo=.85;s=4;if(g.p.pop>2e4){hmax=10;if(r()<.5){pal=RGB.sur;s=1}}
    if(g.n==='Soacha'){pal=RGB.sur;hmax=14;techo=0;s=1}}
  else if(c<7&&q>4&&q<15){pal=RGB.colonial;hmin=4;hmax=8;techo=.92;s=4}
  else if(c<14&&q>=11&&q<31){pal=RGB.torre;hmin=14;hmax=34;an=[17,30];s=2;alto=.22}
  else if(c>31&&c<66&&q>8&&q<23){pal=RGB.bodega;hmin=7;hmax=12;an=[36,60];s=0}
  else if(c<16&&q>=31&&q<68){pal=r()<.6?RGB.ladrillo:RGB.torre;hmin=8;hmax=26;an=[14,24];alto=.08}
  else if(c<20&&q>=68&&q<117){pal=r()<.7?RGB.ladrillo:RGB.torre;hmin=15;hmax=38;an=[18,30];s=2;alto=.12}
  else if(q>=117||c<45&&q>=68){pal=RGB.ladrillo;hmin=8;hmax=24;an=[16,28]}
  else if(q<5){pal=RGB.sur;hmin=4;hmax=10}
  else{pal=r()<.5?RGB.ladrillo:RGB.sur;hmin=5;hmax=13}
  if(!g.p){if(i===-1&&j===14){lote(cu+8,cv,34,34,196,hex('#5f6b72'),2);return b}if(i===-4&&j===8){lote(cu,cv,36,36,216,hex('#9fb4bf'),2);return b}}
  const m=3,D=(u1-u0)/2-m,W=v1-v0-2*m;
  for(const lado of[0,1]){let v=v0+m;while(v<v1-m-4){let w=Math.min(mix(an[0],an[1],r()),v1-m-v);if(v1-m-v-w<an[0]*.6)w=v1-m-v;
    const esq=v===v0+m||v+w>v1-m-1,d=D*(.72+r()*.24);let h=mix(hmin,hmax,r()*r());if(r()<alto)h=mix(38,g.p?40:115,r());
    if(r()>.04&&!(b.esp==='iglesia')){const l=lote(lado?u1-m-d/2:u0+m+d/2,v+w/2,d,w-.15,h,pick(pal),h>30?2:s,r()<techo?1:0);
      if(l&&esq&&!b.tienda&&hash(i,j,77)<.4&&h<30){const uu=lado?u1-1.4:u0+1.4,[x,z]=g.xz(uu,v+w/2);b.tienda={x,z,k,l,lado}}}
    v+=w}}
  return b}
/* choque círculo contra edificios */
export function chocar(x,z,r,h=0,solo){if(INT.act&&h&&INT.es(h))return INT.choca(x,z,r,h);{const c=SIT.choca(x,z,r,h||suelo(x,z),suelo);if(c)return c}if(SUB.listo){const b=SUB.choca(x,z,r,h);if(b)return b.libre?null:b}let ch=RED.chocarS(x,z,r,h,solo);if(ch){x=ch.x;z=ch.z}for(const g of mallasCerca(x,z,60)){let[u,v]=g.uv(x,z);const a=Math.round(u/g.bu),e=Math.round(v/g.bv);let hit=false,nu=0,nv=0;
  for(let i=a-1;i<=a+1;i++)for(let j=e-1;j<=e+1;j++){if(Math.abs(i*g.bu-u)>g.bu/2+16||Math.abs(j*g.bv-v)>g.bv/2+8||!g.hay(i,j))continue;
    for(const l of bloque(g,i,j).lotes){const du=u-l.u,dv=v-l.v,pu=l.w/2+r-Math.abs(du),pv=l.d/2+r-Math.abs(dv);if(pu>0&&pv>0&&h<l.y+l.h+3){hit=true;if(pu<pv){nu=Math.sign(du)||1;nv=0;u+=nu*pu}else{nv=Math.sign(dv)||1;nu=0;v+=nv*pv}}}}
  if(hit){const p=g.xz(u,v);x=p[0];z=p[1];ch={x,z,nx:nu*g.ux+nv*g.vx,nz:nu*g.uz+nv*g.vz,o:{t:'edif'}}}}
  return ch}

/* ---------- Escena ---------- */
export function crearMundo(escena,movil){
  const W={};W.matV=matV;
  /* terreno: rejilla anidada alineada al mundo (32, 128, 512, 2048 m) */
  const N=movil?100:128,tp=new Float32Array(N*N*3),tc=new Float32Array(N*N*3),tg=new T.BufferGeometry(),ix=[];
  for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i;ix.push(a,a+N,a+1,a+1,a+N,a+N+1)}
  tg.setIndex(ix);tg.setAttribute('position',new T.BufferAttribute(tp,3));tg.setAttribute('color',new T.BufferAttribute(tc,3));const tu=new Float32Array(N*N);tg.setAttribute('urb',new T.BufferAttribute(tu,1));tg.setAttribute('normal',new T.BufferAttribute(new Float32Array(N*N*3),3));
  const ter=new T.Mesh(tg,matTer);ter.receiveShadow=true;ter.frustumCulled=false;escena.add(ter);
  const niveles=movil?[[32,640],[128,2048],[512,8192],[2048,36864]]:[[32,1024],[128,3072],[512,10240],[2048,45056]];
  const ejes=c=>{const s=new Set();for(const[p,R]of niveles){const a=Math.ceil((c-R)/p),b=Math.floor((c+R)/p);for(let i=a;i<=b;i++){const q=i*p;if(p===32||Math.abs(q-c)>=niveles[niveles.findIndex(n=>n[0]===p)-1][1]-1)s.add(q)}}const L=[...s].sort((a,b)=>a-b);while(L.length>N){L.pop();if(L.length>N)L.shift()}while(L.length<N)L.push(L[L.length-1]);return L};
  let tcx=1e9,tcz=1e9;const urb=new Map();
  const esUrbano=(x,z)=>{const k=Math.round(x/32)*1000003+Math.round(z/32);let r=urb.get(k);if(r===undefined){if(urb.size>3e5)urb.clear();r=0;if(RED.urbano(x,z))r=RED.parque(x,z)&&Math.hypot(x,z)>70?0:1;else for(const p of pueblos)if(Math.abs(x-p.x)<p.r&&Math.abs(z-p.z)<p.r&&Math.hypot(x-p.x,z-p.z)<p.r)r=1;urb.set(k,r)}return r};
  W.terreno=(x,z)=>{const cx=Math.round(x/64)*64,cz=Math.round(z/64)*64;if(cx===tcx&&cz===tcz)return;tcx=cx;tcz=cz;const X=ejes(cx),Z=ejes(cz);ter.position.set(cx,0,cz);
    for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++,o+=3){const wx=X[i],wz=Z[j],h=hl(wx/32,wz/32)-hondo(wx,wz);tp[o]=wx-cx;tp[o+1]=h;tp[o+2]=wz-cz;
      let r,g,b;const ur=esUrbano(wx,wz);tu[o/3]=ur;if(ur){const n=hash(wx/32,wz/32,4);r=.155+n*.07;g=.155+n*.075;b=.125+n*.055}
      else{const pr=smooth(3080,3450,h),ca=1-smooth(500,1700,h),n=hash(Math.floor(wx/160),Math.floor(wz/160),6),n2=noise(wx/700,wz/700,8)*.5+.5;
        r=mix(mix(.10,.19,ca)+n*.07,.24,pr);g=mix(mix(.17,.20,ca)+n*.06,.20,pr);b=mix(mix(.055,.06,ca)+n*.02,.10,pr);const f=smooth(.45,.7,n2)*(1-pr)*smooth(25,160,Math.abs(h-2560));r=mix(r,.035,f);g=mix(g,.085,f);b=mix(b,.035,f)}
      tc[o]=r;tc[o+1]=g;tc[o+2]=b}
    tg.attributes.position.needsUpdate=tg.attributes.color.needsUpdate=tg.attributes.urb.needsUpdate=true;tg.computeVertexNormals()};
  /* edificios: un solo InstancedMesh con ventanas dibujadas en el shader */
  const cap=movil?7000:20000,caja=new T.BoxGeometry(1,1,1);caja.translate(0,.5,0);
  const edi=new T.InstancedMesh(caja,matEdi,cap);edi.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);const est=new T.InstancedBufferAttribute(new Float32Array(cap*2),2);caja.setAttribute('est',est);
  edi.frustumCulled=false;edi.castShadow=edi.receiveShadow=true;edi.count=0;escena.add(edi);
  const pr=new Geo();{const k=[1,1,1];pr.quad([-.5,0,.5],[0,1,.5],[0,1,-.5],[-.5,0,-.5],k);pr.quad([.5,0,-.5],[0,1,-.5],[0,1,.5],[.5,0,.5],k);pr.tri([-.5,0,-.5],[0,1,-.5],[.5,0,-.5],k);pr.tri([.5,0,.5],[0,1,.5],[-.5,0,.5],k);for(let i=0;i<pr.p.length;i+=9){}}
  const tej=new T.InstancedMesh(pr.fin(),matTej,Math.floor(cap/2));tej.frustumCulled=false;tej.castShadow=tej.receiveShadow=true;tej.count=0;escena.add(tej);
  const mat=(M,o,l,g,sx,sy,sz,y)=>{const th=l.th??g.th,c=Math.cos(th),s=Math.sin(th);M[o]=c*sx;M[o+1]=0;M[o+2]=-s*sx;M[o+3]=0;M[o+4]=0;M[o+5]=sy;M[o+6]=0;M[o+7]=0;M[o+8]=s*sz;M[o+9]=0;M[o+10]=c*sz;M[o+11]=0;M[o+12]=l.x-edi.position.x;M[o+13]=y;M[o+14]=l.z-edi.position.z;M[o+15]=1};
  const QB=movil?520:1000,R=movil?620:1250,lotCola=[];let bx=1e9,bz=1e9;
  function edificios(x,z){edi.position.set(Math.round(x),0,Math.round(z));tej.position.copy(edi.position);let n=0,t=0;const M=edi.instanceMatrix.array,K=edi.instanceColor.array,E=est.array,Q=tej.instanceMatrix.array;
    const L=[];for(const g of mallasCerca(x,z,R)){const[u,v]=g.uv(x,z),a=Math.round(u/g.bu),b=Math.round(v/g.bv),ni=Math.ceil(R/g.bu),nj=Math.ceil(R/g.bv);for(let i=a-ni;i<=a+ni;i++)for(let j=b-nj;j<=b+nj;j++){const d=Math.hypot(i*g.bu-u,j*g.bv-v);if(d<R&&g.hay(i,j))L.push([d,g,i,j])}}
    if(RED.calleReal(x,z)){let falta=0;for(const e of RED.enRadio(x,z,R)){if(e.lot){if(e.lot.length)L.push([Math.abs((e.a.x+e.b.x)/2-x)+Math.abs((e.a.z+e.b.z)/2-z),null,e])}else{lotCola.push(e);falta++}}if(falta)lotCola.sort((a,b)=>Math.hypot(b.a.x-x,b.a.z-z)-Math.hypot(a.a.x-x,a.a.z-z))}
    L.sort((a,b)=>a[0]-b[0]);
    for(const[,g,i,j]of L)for(const l of g?bloque(g,i,j).lotes:i.lot){if(n>=cap)break;mat(M,n*16,l,g,l.w,l.h+3,l.d,l.y-3);K[n*3]=l.c[0];K[n*3+1]=l.c[1];K[n*3+2]=l.c[2];E[n*2]=l.s;E[n*2+1]=l.seed;n++;
      if(l.techo&&t<cap/2){mat(Q,t*16,l,g,l.w+1,Math.min(3.4,l.w*.16),l.d+.5,l.y+l.h);t++}}
    if(RED.calleReal(x,z)||x>-26000&&x<16000&&z>-34000&&z<24000)for(const l of LJ){if(n>=cap)break;if(RED.cubierto(l.x,l.z))continue;if(Math.hypot(l.x-x,l.z-z)<QB-90)continue;mat(M,n*16,l,l,l.w,l.h+3,l.d,l.y-3);K[n*3]=l.c[0];K[n*3+1]=l.c[1];K[n*3+2]=l.c[2];E[n*2]=2;E[n*2+1]=l.seed;n++}
    edi.count=n;tej.count=t;edi.instanceMatrix.needsUpdate=edi.instanceColor.needsUpdate=est.needsUpdate=tej.instanceMatrix.needsUpdate=true}
  /* detalle cercano: calles, andenes, árboles, postes */
  const ASF=col(.085,.087,.092,1),AND=col(.33,.32,.30,2),BL=col(.62,.62,.58,4),AM=col(.72,.46,.05,4),PAS=col(.075,.125,.035,3),PIE=col(.40,.355,.28,5),HOR=col(.36,.35,.33,0),MET=col(.33,.34,.35,10),LAM=col(.9,.85,.7,13),verdes=[[.075,.15,.045],[.10,.17,.05],[.055,.13,.05]];
  const det=new Map(),cola=[];
  function franja(G,g,o,u0,v0,u1,v1,y,k){const nu=Math.max(1,Math.ceil(Math.abs(u1-u0)/11)),nv=Math.max(1,Math.ceil(Math.abs(v1-v0)/11)),P=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const[x,z]=g.xz(mix(u0,u1,i/nu),mix(v0,v1,j/nv));P.push([x-o[0],suelo(x,z)+y-o[1],z-o[2]])}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,A=P[a],B=P[a+1],D=P[a+nu+1],E=P[a+nu+2];G.quad(A,D,E,B,k)}}
  function decorar(G,l,g,cu,ox,oz,o){const th=l.th??g.th;const[lx,lz]=[l.x-ox,l.z-oz],ly=l.y-o[1],s=Math.sign(l.u-cu)||1;if(l.s===3){G.caja(lx,ly+l.h,lz,l.w+1.6,.22,l.d+1,HOR,th);return}
      if(!l.techo&&l.s!==2){for(const[a,c,w,d]of[[l.w/2,0,.26,l.d+.3],[-l.w/2,0,.26,l.d+.3],[0,l.d/2,l.w+.3,.26],[0,-l.d/2,l.w+.3,.26]]){const p=g.xz(l.u+a,l.v+c);G.caja(p[0]-ox,ly+l.h-.25,p[1]-oz,w,.75,d,col(l.c[0]*.8,l.c[1]*.8,l.c[2]*.8),th)}
        if(l.h<26&&l.seed>.35){const p=g.xz(l.u+l.w*.2,l.v+l.d*.2);G.torno(p[0]-ox,ly+l.h,p[1]-oz,[[0,.75],[1.5,.85],[1.75,.5],[1.85,.1]],10,l.seed>.7?col(.02,.022,.025,12):col(.10,.18,.30,15))}}
      if((l.s===1&&l.seed<.55&&l.h>6)||(l.s===4&&l.h>6.3&&l.seed<.6)){const co=l.s===4,A=co?3.1:2.75,b0=co?3.1:2.95,ma=co?(l.seed<.4?col(.03,.10,.065,14):col(.13,.06,.03,14)):MET,L=l.d*(co?.5:.42);for(let y=b0;y+2.4<l.h&&y<30;y+=A){const p=g.xz(l.u+s*(l.w/2+.5),l.v),q=g.xz(l.u+s*(l.w/2+.97),l.v),X=p[0]-ox,Z=p[1]-oz,QX=q[0]-ox,QZ=q[1]-oz;G.caja(X,ly+y-.08,Z,1,.14,L,co?ma:HOR,th);
          G.caja(QX,ly+y+.95,QZ,.07,.07,L,ma,th);const n=co?Math.ceil(L/.35):0;for(let i=0;i<=n;i++){const e=g.xz(l.u+s*(l.w/2+.97),l.v-L/2+L*i/(n||1));if(co)G.caja(e[0]-ox,ly+y+.06,e[1]-oz,.05,.9,.05,ma,th)}if(!co)G.caja(QX,ly+y+.06,QZ,.03,.8,L,col(.12,.15,.16,9),th);for(const c of[-1,1]){const e=g.xz(l.u+s*(l.w/2+.5),l.v+c*L/2);G.caja(e[0]-ox,ly+y+.95,e[1]-oz,1,.07,.05,ma,th)}}}}
  function detalle(g,i,j){const b=bloque(g,i,j),V=new Geo(),G=new Geo(),Lz=new Geo(),[ox,oz]=g.xz(i*g.bu,j*g.bv),o=[ox,suelo(ox,oz),oz],cu=i*g.bu,cv=j*g.bv;
    const cal=(eje,q)=>{ // eje 0: carrera (va en v); 1: calle (va en u)
      if(eje===0){const h=g.hu(q),c=(q+.5)*g.bu,a=cv-g.bv/2,e=cv+g.bv/2;franja(V,g,o,c-h,a-g.hv(j-1),c+h,e+g.hv(j),.05,ASF);
        for(let v=a+12;v<e-12;v+=9)franja(V,g,o,c-.09,v,c+.09,v+4,.075,h>9?BL:AM);if(h>9)for(const s of[-1,1])for(let v=a+12;v<e-12;v+=9)franja(V,g,o,c+s*6.5-.08,v,c+s*6.5+.08,v+3,.075,BL)}
      else{const h=g.hv(q),c=(q+.5)*g.bv,a=cu-g.bu/2,e=cu+g.bu/2;franja(V,g,o,a-g.hu(i-1),c-h,e+g.hu(i),c+h,.045,ASF);
        for(let u=a+12;u<e-12;u+=9)franja(V,g,o,u,c-.09,u+4,c+.09,.075,h>9?BL:AM)}};
    cal(0,i);cal(1,j);if(!g.hay(i-1,j))cal(0,i-1);if(!g.hay(i,j-1))cal(1,j-1);
    // cebra
    for(let q=-g.hu(i)+.6;q<g.hu(i)-.4;q+=1.1)franja(V,g,o,(i+.5)*g.bu+q,b.v1-3.4,(i+.5)*g.bu+q+.5,b.v1-.8,.08,BL);
    const plaza=!g.p&&!i&&!j;franja(V,g,o,b.u0,b.v0,b.u1,b.v1,.16,plaza?PIE:b.parque?PAS:AND);
    const S=[],sol=(t,p,rr,h,ex)=>{const q=RED.redondo(p[0]+ox,p[2]+oz,rr,h,t,p[1]+o[1],ex);S.push(q);return q},romp=(t,p,rr,h,f)=>{const a=G.p.length,b=Lz.p.length;f();sol(t,p,rr,h,{rg:[a,G.p.length,b,Lz.p.length]})},pon=(u,v)=>{const[x,z]=g.xz(u,v);return[x-ox,suelo(x,z)-o[1],z-oz]},r=rng(i,j,g.id+31);
    if(b.parque&&!plaza){franja(V,g,o,b.u0,cv-1.6,b.u1,cv+1.6,.19,AND);franja(V,g,o,cu-1.6,b.v0,cu+1.6,b.v1,.19,AND);
      for(let n=0;n<16;n++){const u=mix(b.u0+4,b.u1-4,r()),v=mix(b.v0+4,b.v1-4,r());if(Math.abs(u-cu)<4||Math.abs(v-cv)<4)continue;const p=pon(u,v);G.arbol(...p,1.1+r(),verdes[n%3]);sol('arbol',p,.28,6)}
      const p=pon(cu,cv);G.cono(...p,3,3,.7,16,HOR);sol('monumento',p,3.05,3);G.cono(p[0],p[1]+.7,p[2],.5,.35,1.9,6,[.4,.4,.38])}
    if(plaza){const p=pon(0,0);G.caja(p[0],p[1],p[2],4.4,1,4.4,HOR,g.th);G.caja(p[0],p[1]+1,p[2],1.7,2.6,1.7,[.55,.53,.48],g.th);G.cono(p[0],p[1]+3.6,p[2],.42,.3,1.7,6,[.12,.2,.16]);G.cono(p[0],p[1]+5.3,p[2],.2,.2,.38,6,[.12,.2,.16]);
      for(const q of[[-30,-34],[30,-34],[-30,34],[30,34]]){const f=pon(...q);G.cono(...f,.09,.06,9,5,[.7,.7,.7]);G.caja(f[0]+1,f[1]+8,f[2],2,.62,.05,[.85,.6,.02]);G.caja(f[0]+1,f[1]+7.65,f[2],2,.35,.05,[.02,.08,.4]);G.caja(f[0]+1,f[1]+7.3,f[2],2,.35,.05,[.6,.02,.04])}}
    if(b.esp==='catedral'){const f=[.72,.62,.42];for(const s of[-1,1]){const p=pon(cu+16,cv+s*28);G.caja(...p,12,31,12,f,g.th);G.cono(p[0],p[1]+31,p[2],6,4.6,6,8,[.78,.7,.52]);G.cono(p[0],p[1]+37,p[2],4.6,0,6,8,[.35,.33,.3])}const p=pon(cu+23,cv);G.caja(...p,1.4,8,6,[.16,.08,.04],g.th);const q=pon(cu-14,cv);G.cono(q[0],q[1]+19,q[2],8,7,4,12,f);G.cono(q[0],q[1]+23,q[2],7,1,6,12,[.35,.33,.3])}
    if(b.esp==='capitolio')for(let n=-5;n<=5;n++){const p=pon(cu+n*4.4,cv+34);G.cono(...p,.8,.7,12.6,8,[.72,.66,.5])}
    if(b.esp==='iglesia'){const f=[.86,.83,.74];for(const s of[-1,1]){const p=pon(cu+27,cv+s*0+s*7);G.caja(...p,6,19,6,f,g.th);sol('monumento',p,3.4,19);G.cono(p[0],p[1]+19,p[2],3.6,0,6,4,[.42,.16,.09])}const q=pon(cu+30.2,cv);G.caja(...q,.5,5.5,3.4,[.2,.1,.05],g.th);for(let n=0;n<7;n++)G.arbol(...pon(cu-28+r()*28,mix(b.v0+6,b.v1-6,r())),1.1+r()*.6,verdes[n%3])}
    const farol=(u,v)=>{const ani=[0,2.2,4.6,7.5],br=[.36,.24,.09,0],P=ani.map(R=>Array.from({length:10},(_,i)=>{const a=i/10*6.283,[x,z]=g.xz(u+Math.cos(a)*R,v+Math.sin(a)*R);return[x-ox,suelo(x,z)+.2-o[1],z-oz]}));for(let j=0;j<3;j++)for(let i=0;i<10;i++){const e=(i+1)%10;for(const[a,b,c]of[[[j,i],[j+1,e],[j+1,i]],[[j,i],[j,e],[j+1,e]]])for(const[m,n]of[a,b,c])Lz.v(P[m][n],[0,1,0],[br[m],br[m]*.72,br[m]*.40])}};
    for(const l of b.lotes)decorar(G,l,g,cu,ox,oz,o);
    // andén: postes, árboles, tienda
    for(const s of[-1,1]){for(let v=b.v0+8;v<b.v1-6;v+=27){const u=s<0?b.u0+.6:b.u1-.6,p=pon(u,v);romp('poste',p,.16,7,()=>{G.torno(...p,[[0,.17],[.5,.13],[.6,.085],[7.5,.055]],7,MET);const q=pon(u+s*1.9,v);G.caja((p[0]+q[0])/2,p[1]+7.42,(p[2]+q[2])/2,2.1,.07,.07,MET,g.th);G.caja(q[0],p[1]+7.36,q[2],.75,.12,.26,MET,g.th);G.caja(q[0],p[1]+7.31,q[2],.62,.05,.2,LAM,g.th);farol(u+s*2.2,v)});if(!b.parque&&r()<.42){const p2=pon(u,v+9);G.arbol(...p2,.8+r()*.4,verdes[1]);sol('arbol',p2,.2,5)}}}
    if(b.tienda){const t=b.tienda,s=t.lado?1:-1,p=pon((t.lado?t.l.u+t.l.w/2:t.l.u-t.l.w/2)+s*.7,t.l.v);const L=Math.min(7,t.l.d-1);G.caja(p[0],p[1]+2.5,p[2],1.5,.16,L,[.85,.55,.02],g.th);G.caja(p[0],p[1]+2.7,p[2],.18,.85,L,[.62,.03,.03],g.th);G.caja(p[0],p[1]+2.95,p[2],.22,.34,L*.6,[.9,.88,.8],g.th)}
    const m=new T.Group(),a=new T.Mesh(V.fin(),matVia),e=new T.Mesh(G.fin(),matV);
    a.receiveShadow=true;a.geometry.attributes.normal.array.fill(0);for(let q=1;q<a.geometry.attributes.normal.array.length;q+=3)a.geometry.attributes.normal.array[q]=1;
    e.castShadow=e.receiveShadow=true;m.add(a,e);let fz=null;if(Lz.p.length){fz=new T.Mesh(Lz.fin(),matCharco);fz.renderOrder=2;m.add(fz)}for(const q of S)if(q.rg)q.m=[e,fz];m.position.set(...o);m.userData.S=S;return m}

  /* ---------- Bogotá real: cuadros de 100 m ---------- */
  const BOR=col(.44,.43,.40,0),TAPA=col(.035,.036,.04,0),plano=g=>{const n=g.attributes.normal.array;for(let q=0;q<n.length;q+=3){n[q]=n[q+2]=0;n[q+1]=1}return g};
  const memA=new Map();W.arbolesDe=(i,j)=>{const k=kk(i,j);let L=memA.get(k);if(L)return L;L=[];const cb=RED.cubierto(i*100+50,j*100+50);if(cb&&!RED.listo(Math.floor(i/2),Math.floor(j/2)))return L;const R0=cb?RED.arbolesEn(i,j):null;
    if(R0)for(const[x,z,h]of R0){if(Math.hypot(x+169,z+5287)>72&&!SUB.enHueco(x,z,1.2)&&!EST.patio(x,z)&&!AERO.campo(x,z)&&RED.libre(x,z,0)>.25&&!ESP.enCarril(x,z,.5)&&!ESP.enSenda(x,z,.25)&&!RED.hayPeatonal(x,z,.8))L.push([x,z,h])}
    else for(const t of RED.trozos.get(k)||[]){const e=t.e;for(let q=Math.ceil(t.s0/13);q*13<t.s1;q++)for(const l of[-1,1])if(hash(e.id,q,l+5)<(e.c<4?.34:.13)&&q*13>e.a.R+7&&q*13<e.L-e.b.R-7){const p=RED.en(e,q*13),f=l*(e.hw+e.aw*.5),x=p.x-p.hz*f,z=p.z+p.hx*f;if(RED.libre(x,z,0)>.4&&!e.el&&!ESP.enCarril(x,z,.8)&&!ESP.enSenda(x,z,.25)&&!RED.hayPeatonal(x,z,.8))L.push([x,z,4+hash(e.id,q,l+9)*6])}}
    if(memA.size>900)memA.clear();memA.set(k,L);return L};
  function detalleRed(i,j){const cx=i*100+50,cz=j*100+50,o=[cx,suelo(cx,cz),cz],A=new Geo(),V=new Geo(),N=new Geo(),G=new Geo(),Lz=new Geo(),S=[],sem=[],vap=[],q={};
    const pt=(x,z,y)=>[x-o[0],suelo(x,z)+y-o[1],z-o[2]],pe=(e,s,f)=>{const p=RED.en(e,s,q);return[p.x-p.hz*f*p.k,p.z+p.hx*f*p.k]};
    const cinta=(D,e,s0,s1,a,b,y,k)=>{const L=[s0];for(const c of e.cu)if(c>s0+.4&&c<s1-.4)L.push(c);L.push(s1);const Q=[L[0]];for(let n=1;n<L.length;n++){const m=Math.ceil((L[n]-L[n-1])/9);for(let u=1;u<=m;u++)Q.push(mix(L[n-1],L[n],u/m))}const nb=b-a>6?2:1;let pr=null;for(const s of Q){const F=[];let EL=0;if(e.el){const p=RED.en(e,s,q);EL=suelo(p.x,p.z)+RED.off(e,s)}for(let n=0;n<=nb;n++){const[x,z]=pe(e,s,mix(a,b,n/nb));F.push(e.el?[x-o[0],EL+y-o[1],z-o[2]]:pt(x,z,y))}if(pr)for(let n=0;n<nb;n++)D.quad(pr[n],pr[n+1],F[n+1],F[n],k);pr=F}};
    const disco=(D,x,z,r,y,k,H=0)=>{if(H>.05){const b=suelo(x,z)+H+y-o[1],q=t=>[x+Math.cos(t)*r-o[0],b,z+Math.sin(t)*r-o[2]];for(let n=0;n<14;n++)D.tri([x-o[0],b,z-o[2]],q((n+1)/14*6.2832),q(n/14*6.2832),k);return}const c=pt(x,z,y);let a=pt(x+r,z,y);for(let n=1;n<=14;n++){const t=n/14*6.2832,b=pt(x+Math.cos(t)*r,z+Math.sin(t)*r,y);D.tri(c,b,a,k);a=b}};
    const sol=(t,x,z,r,h,ex)=>{const s=RED.redondo(x,z,r,h,t,suelo(x,z),ex);S.push(s);return s},romp=(t,x,z,r,h,f)=>{const a=G.p.length,b=Lz.p.length;f();sol(t,x,z,r,h,{rg:[a,G.p.length,b,Lz.p.length]})};
    const charco=(x,z)=>{const ani=[0,2.4,5,8.5],br=[.36,.24,.09,0],P=ani.map(R=>Array.from({length:10},(_,n)=>pt(x+Math.cos(n*.6283)*R,z+Math.sin(n*.6283)*R,.21)));for(let a=0;a<3;a++)for(let n=0;n<10;n++){const e=(n+1)%10;for(const[m,w]of[[a,n],[a+1,e],[a+1,n],[a,n],[a,e],[a+1,e]])Lz.v(P[m][w],[0,1,0],[br[m],br[m]*.72,br[m]*.4])}};
    for(const{e,s0,s1}of RED.trozos.get(kk(i,j))||[]){const h=e.hw,w=h+e.aw;
      cinta(A,e,s0,s1,-w,-h+.1,.10,AND);cinta(A,e,s0,s1,h-.1,w,.10,AND);cinta(A,e,s0,s1,h-.04,h+.2,.112,BOR);cinta(A,e,s0,s1,-h-.2,-h+.04,.112,BOR);cinta(V,e,s0,s1,-h,h,.13,ASF);if(e.el)estructura(G,S,o,e,s0,s1,w);
      const enTM=(e,s,f)=>{const[x,z]=pe(e,s,f);return ESP.enCarril(x,z,.1)||!e.el&&RED.tapada(x,z,e)},m0=e.a.e.length>2?e.a.R+4:0,m1=e.L-(e.b.e.length>2?e.b.R+4:0),ray=(f,k,co)=>{if(co){const a=Math.max(s0,m0),b=Math.min(s1,m1);for(let u=a;u<b-.5;u+=4){const v=Math.min(b,u+4);if(!enTM(e,(u+v)/2,f))cinta(N,e,u,v,f-.07,f+.07,.155,k)}}else for(let n=Math.ceil(s0/9);n*9<s1;n++){const a=n*9,b=a+3.4;if(a>m0&&b<m1&&!enTM(e,(a+b)/2,f))cinta(N,e,a,b,f-.07,f+.07,.155,k)}};
      if(e.one){for(let n=1;n<e.l;n++)ray(-h+2*h*n/e.l,BL)}else if(e.l>=4){ray(-.14,AM,1);ray(.14,AM,1);for(let n=1;n<e.l/2;n++){ray(2*h*n/e.l,BL);ray(-2*h*n/e.l,BL)}}else if(e.c<4||hash(e.id,1,2)<.35)ray(0,AM);
      for(let n=Math.ceil((s0-9)/31);n*31+9<s1;n++){const s=n*31+9;if(s<e.a.R+3||s>e.L-e.b.R-3)continue;const l=(n+e.id)%2?1:-1,[x,z]=pe(e,s,l*(h+.5)),hx=q.hx,hz=q.hz,vx=hz*l,vz=-hx*l;const oe=RED.off(e,s);if(oe<.1&&RED.libre(x,z,0)<.2||ESP.enCarril(x,z,.4)||EST.enAnden(x,z)||RED.hayPeatonal(x,z))continue;
        const th=Math.atan2(-vz,vx),p=pt(x,z,.1);if(oe>.1){const c=RED.en(e,s,q);p[1]=suelo(c.x,c.z)+oe+.1-o[1]}romp('poste',x,z,.15,7,()=>{G.torno(...p,[[0,.17],[.5,.13],[.6,.085],[7.5,.055]],7,MET);G.caja(p[0]+vx*1,p[1]+7.42,p[2]+vz*1,2.1,.07,.07,MET,th);G.caja(p[0]+vx*1.95,p[1]+7.36,p[2]+vz*1.95,.75,.12,.26,MET,th);G.caja(p[0]+vx*1.95,p[1]+7.31,p[2]+vz*1.95,.62,.05,.2,LAM,th);if(oe<.1)charco(x+vx*2.2,z+vz*2.2)});if(oe>.1){const u=S[S.length-1];u.y=p[1]+o[1];u.b=u.y-.5}}
      for(let n=Math.ceil(s0/23);n*23<s1;n++){const s=n*23,t=hash(e.id,n,61);if(s<e.a.R+5||s>e.L-e.b.R-5||RED.off(e,s)>.1)continue;if(t<.2){const[x,z]=pe(e,s,(hash(e.id,n,62)-.5)*h);disco(N,x,z,.42,.15,TAPA);if(t<.075)vap.push([x,suelo(x,z)+.2,z])}
        const l=t*50%2<1?1:-1,[x,z]=pe(e,s+4,l*(h+e.aw*.36));if(RED.libre(x,z,0)<.3||ESP.enCarril(x,z,.4)||EST.enAnden(x,z)||RED.hayPeatonal(x,z,.9))continue;const p=pt(x,z,.1),th=Math.atan2(-q.hz,q.hx);
        if(t>.90&&e.aw>2.2)romp('caneca',x,z,.27,1,()=>{G.torno(...p,[[0,.20],[.75,.26],[.8,.28],[.86,.24],[.95,.05]],10,col(.03,.16,.09,8))});
        else if(t>.86&&e.c<=3&&e.aw>2.5)romp('puesto',x,z,.75,1.9,()=>{G.caja(p[0],p[1]+.35,p[2],1.3,.55,.7,col(.72,.12,.06,8),th);G.caja(p[0],p[1]+.9,p[2],1.4,.05,.8,col(.6,.6,.58,10),th);for(const a of[-.45,.45])G.torno(p[0]+q.hx*a,p[1],p[2]+q.hz*a,[[0,.02],[.35,.02]],5,MET);for(let a=0;a<6;a++)G.bola(p[0]+q.hx*(a*.18-.45),p[1]+1.0,p[2]+q.hz*(a*.18-.45),.07,.07,.07,col(...[[.8,.4,.02],[.75,.6,.05],[.2,.45,.08]][a%3],15),6,4);G.torno(...p,[[.9,.02],[2.15,.02]],5,MET);G.cono(p[0],p[1]+1.95,p[2],1.15,.03,.42,10,col(...(t>.88?[.75,.08,.05]:[.05,.25,.55]),15))});
        else if(t>.80)romp('bolardo',x,z,.11,.8,()=>{G.torno(...p,[[0,.09],[.7,.09],[.78,.05]],7,col(.75,.55,.05,8))})}
      for(const l of e.lot||[])if(l.sm>=s0&&l.sm<s1){decorar(G,l,l,-1,o[0],o[2],o);if(l.tienda){const D=l.w/2+.7,x=l.x+l.ux*D-o[0],z=l.z+l.uz*D-o[2],y=l.y-o[1],L=Math.min(7,l.d-1);G.caja(x,y+2.5,z,1.5,.14,L,col(.85,.5,.02,15),l.th);G.caja(x-l.ux*.55,y+2.75,z-l.uz*.55,.18,.8,L,col(.62,.03,.03,8),l.th);G.caja(x-l.ux*.44,y+3,z-l.uz*.44,.04,.3,L*.6,col(.9,.88,.8,11),l.th)}}}
    const PLA=[];for(const n of RED.nudosT.get(kk(i,j))||[]){if(n.e.length<2)continue;let am=0;if(n.e.length>2&&n.H<.05&&PLA.length<20){const a=n.e.find(e=>e.n&&e.L>12&&e.c<5),b=a&&n.e.find(e=>e.n&&e.n!==a.n&&e.L>8);if(b){const f=a.a===n,s=f?a.a.R+1.6:a.L-a.b.R-1.6;for(const l of[1,-1]){const[x,z]=pe(a,s,l*(a.hw+.55)),hx=q.hx,hz=q.hz;if(RED.libre(x,z,0)<.15||ESP.enCarril(x,z,.4)||EST.enAnden(x,z)||RED.hayPeatonal(x,z,.9))continue;const p=pt(x,z,.1);romp('bolardo',x,z,.06,2.9,()=>G.torno(...p,[[0,.035],[2.95,.03]],6,MET));const y=p[1]+o[1];PLA.push({t:abrevia(a.n),x,y:y+2.75,z,nx:-hz,nz:hx,w:1.15,h:.27,fondo:'#0d5b34',tinta:'#fff',borde:'#fff',doble:1},{t:abrevia(b.n),x,y:y+2.44,z,nx:hx,nz:hz,w:1.15,h:.27,fondo:'#0d5b34',tinta:'#fff',borde:'#fff',doble:1});break}}}for(const e of n.e)am=Math.max(am,e.aw);if(n.e.length>2||n.R>5)disco(A,n.x,n.z,n.R+(n.H>.5?.6:am*.85),.098,AND,n.H);disco(V,n.x,n.z,n.R*1.02,.128,ASF,n.H);
      if(n.sem)for(const e of n.e){if(e.L<n.R*2+14)continue;const fin=e.b===n,s=fin?e.L-n.R-1.2:n.R+1.2;for(let f=-e.hw+.5;f<e.hw-.4;f+=1.1)cinta(N,e,Math.min(s,s+(fin?-3:3)),Math.max(s,s+(fin?-3:3)),f,f+.5,.157,BL);
        if(!fin&&e.one)continue;const l=fin?1:-1;let sit=null;for(const[lb,ex,at]of[[1,.65,4],[1,1.1,4],[-1,.65,4],[1,.65,7],[-1,1.1,4],[1,.65,10],[-1,.65,8]]){const sp=s+(fin?-at:at);if(lb<0&&!e.one)continue;if(sp<1||sp>e.L-1)continue;const[x,z]=pe(e,sp,l*lb*(e.hw+ex));if(RED.libre(x,z,0)<.2||ESP.enCarril(x,z,.3)||EST.enAnden(x,z)||RED.hayPeatonal(x,z,.6)||SUB.enHueco(x,z,.6))continue;sit=[x,z,lb,q.hx*l,q.hz*l];break}if(!sit)continue;const[x,z,lb,hx,hz]=sit,vx=hz*lb,vz=-hx*lb,p=pt(x,z,.1),th=Math.atan2(-vz,vx),AMA=col(.62,.45,.04,8);const al=Math.min(e.hw*.9,4.2);
        const se={x:x+vx*al,y:p[1]+o[1]+5.35,z:z+vz*al,n,hx,hz};romp('semaforo',x,z,.13,5.8,()=>{G.torno(...p,[[0,.14],[.4,.09],[5.8,.07]],7,AMA);G.caja(p[0]+vx*al/2,p[1]+5.7,p[2]+vz*al/2,al,.08,.08,AMA,th);G.caja(p[0]+vx*al,p[1]+4.75,p[2]+vz*al,.34,1,.28,TAPA,th);G.caja(p[0],p[1]+2.6,p[2],.3,.9,.26,TAPA,th)});S[S.length-1].sem=se;sem.push(se)}}
    ESP.celda(i,j,o,S,romp,{A,V,N,G});for(const[x,z,h]of W.arbolesDe(i,j))sol('arbol',x,z,.12+h*.018,h);
    const m=new T.Group(),ad=(g,mt,pl)=>{if(!g.p.length)return null;const x=new T.Mesh(pl?plano(g.fin()):g.fin(),mt);x.receiveShadow=true;m.add(x);return x};ad(A,matVia,1);ad(V,matVia2,1);ad(N,matVia3,1);{const rt=rotulos(PLA,o,40);if(rt)m.add(rt)}const e=ad(G,matV);if(e)e.castShadow=true;const f=ad(Lz,matCharco);if(f)f.renderOrder=2;for(const s of S)if(s.rg)s.m=[e,f];
    m.position.set(...o);m.userData={S,sem,vap};return m}
  /* puentes: losa, muros de rampa, barandas y columnas */
  const CON=col(.40,.39,.37,0),CON2=col(.30,.295,.28,0);
  function estructura(G,S,o,e,s0,s1,w){const n=Math.max(1,Math.round((s1-s0)/5)),q={},P=[];for(let i=0;i<=n;i++){const s=mix(s0,s1,i/n);RED.en(e,s,q);const f=RED.off(e,s),y=suelo(q.x,q.z);P.push({s,x:q.x,z:q.z,hx:q.hx,hz:q.hz,k:q.k,f,y})}
    const v=(p,l,y)=>[p.x-p.hz*l*p.k-o[0],y-o[1],p.z+p.hx*l*p.k-o[2]];
    for(let i=0;i<n;i++){const a=P[i],b=P[i+1],m=(a.f+b.f)/2;if(m<.12)continue;const lo=e.pu||m>4.3,ba=lo?a.y+a.f-1.05:a.y-.6,bb=lo?b.y+b.f-1.05:b.y-.6,ta=a.y+a.f+.12,tb=b.y+b.f+.12;G.quad(v(a,w,ba),v(b,w,bb),v(b,w,tb),v(a,w,ta),CON);G.quad(v(b,-w,bb),v(a,-w,ba),v(a,-w,ta),v(b,-w,tb),CON);if(lo)G.quad(v(a,-w,ba),v(b,-w,bb),v(b,w,bb),v(a,w,ba),CON2);
      const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,L=Math.hypot(b.x-a.x,b.z-a.z),hx=(b.x-a.x)/L,hz=(b.z-a.z)/L,th=Math.atan2(-hz,hx),y=(a.y+b.y)/2+m;
      if(m>.7)for(const l of[-1,1]){const f=l*(w-.13),x=mx-hz*f,z=mz+hx*f;if(RED.pisoT(x,z,y+1.3,-1e9,suelo,e,.35)>y-1.3)continue;const A=v(a,f,ta),B=v(b,f,tb),up=(p,d,h)=>[p[0]-hz*d,p[1]+h,p[2]+hx*d];for(const d of[.12,-.12]){const u=d>0;const c=[up(A,d,0),up(B,d,0),up(B,d*.55,.85),up(A,d*.55,.85)];u?G.quad(c[0],c[1],c[2],c[3],CON):G.quad(c[1],c[0],c[3],c[2],CON)}G.quad(up(A,-.07,.85),up(A,.07,.85),up(B,.07,.85),up(B,-.07,.85),HOR);const r=RED.cajaS(x,z,L+.2,.3,th,1,y);r.b=y-.4;S.push(r)}
      if(!lo&&m>.55&&!RED.otraVia(mx,mz,e,.3)&&!RED.otraVia(mx-hz*w*.9,mz+hx*w*.9,e)&&!RED.otraVia(mx+hz*w*.9,mz-hx*w*.9,e))S.push(RED.cajaS(mx,mz,L,w*2,th,Math.min(a.f,b.f)-.45,Math.min(a.y,b.y)));
      if(lo&&m>3.6&&Math.floor(b.s/22)!==Math.floor(a.s/22)){const y0=(a.y+b.y)/2;for(const f of w>6?[-w*.5,w*.5]:[0]){const x=mx-hz*f,z=mz+hx*f;if(RED.otraVia(x,z,e,.9))continue;G.torno(x-o[0],y0-o[1],z-o[2],[[-1,.75],[m-1.6,.75],[m-.95,1.25]],14,CON);const r=RED.redondo(x,z,.78,m-1,'edif',y0);S.push(r)}}}}
  /* calzada exclusiva de los articulados */
  const CTM=col(.20,.195,.185,1),RTM=col(.55,.035,.03,8),PTM=col(.45,.44,.42,0),VTM=col(.12,.16,.17,9);
  function kit(o){const q={};return{pun:(e,s,f,y)=>{const p=RED.en(e,s,q),b=suelo(p.x,p.z)+RED.off(e,s);return[p.x-p.hz*f*p.k-o[0],b+y-o[1],p.z+p.hx*f*p.k-o[2]]}}}
  function calzadaTM(l,c){const s0=c*60,s1=Math.min(l.L,s0+60),p=RED.en(l,(s0+s1)/2),o=[p.x,suelo(p.x,p.z),p.z],V=new Geo(),N=new Geo(),G=new Geo(),S=[],K=kit(o),n=Math.max(1,Math.ceil((s1-s0)/7));
    for(let i=0;i<n;i++){const a=mix(s0,s1,i/n),b=mix(s0,s1,(i+1)/n),f=(D,x,y,h,k)=>D.quad(K.pun(l,a,x,h),K.pun(l,a,y,h),K.pun(l,b,y,h),K.pun(l,b,x,h),k);if(RED.off(l,a)<.3&&RED.off(l,b)<.3)continue;f(V,-6,6,.138,CTM);for(const x of[-5.95,5.95])f(N,x-.07,x+.07,.158,AM);for(const x of[-.12,.12])f(N,x-.05,x+.05,.158,AM)}
    if(l.el)estructura(G,S,o,l,s0,s1,6.3);const m=new T.Group(),ad=(g,mt,pl)=>{if(!g.p.length)return;const x=new T.Mesh(pl?plano(g.fin()):g.fin(),mt);x.receiveShadow=true;m.add(x);if(!pl)x.castShadow=true};ad(V,matVia2,1);ad(N,matVia3,1);ad(G,matV);m.position.set(...o);m.userData={S};return m}
  const matVid=new T.MeshStandardMaterial({color:'#9fc0c8',transparent:true,opacity:.2,roughness:.06,metalness:.5,depthWrite:false,side:T.DoubleSide});
  const letrero=(t,w,h)=>{const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);const x=c.getContext('2d');x.fillStyle='#b3160f';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';let f=c.height*.62;x.font=`${f}px 'Lilita One',Arial,sans-serif`;while(x.measureText(t).width>c.width*.93){f*=.93;x.font=`${f}px 'Lilita One',Arial,sans-serif`}x.textAlign='center';x.textBaseline='middle';x.fillText(t,c.width/2,c.height*.53);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,color:'#dddddd'}));m.userData.tx=1;return m};
  SUB.cargar(suelo).then(()=>{RED.estaciones.push(Object.assign(SUB.museo,{l:RED.lineas[44],s:0}))});const SS=SUB.crearSubsuelo(escena,{letrero,movil,matVid});W.sub=SS;
  function estacion(t){const o=[t.x,suelo(t.x,t.z),t.z],G=new Geo(),Vi=new Geo(),S=[],K=kit(o),l=t.l,n=Math.round(t.L/6),P=RED.PLA,g=new T.Group();const AL=col(.50,.51,.52,10),TE=col(.62,.63,.62,8),PI2=col(.36,.36,.35,0),LZ=col(1,.96,.88,11),G0=G;
    for(let i=0;i<n;i++){const a=t.s-t.L/2+t.L*i/n,b=t.s-t.L/2+t.L*(i+1)/n,pu=(s,f,y)=>K.pun(l,s,f,y),q=(s0,s1,f0,f1,y0,y1,k)=>{const G=k===VTM?Vi:G0,A=pu(s0,f0,y0),B=pu(s0,f1,y0),C=pu(s1,f1,y0),D=pu(s1,f0,y0),A2=pu(s0,f0,y1),B2=pu(s0,f1,y1),C2=pu(s1,f1,y1),D2=pu(s1,f0,y1);G.quad(A2,B2,C2,D2,k);G.quad(B,C,C2,B2,k);G.quad(D,A,A2,D2,k);G.quad(A,B,B2,A2,k);G.quad(C,D,D2,C2,k);G.quad(D,C,B,A,k)};
      q(a,b,-2.2,2.2,-.3,P,PI2);const vag=Math.floor(i/5)%2,pue=i%2===1;for(const f of[-1,1]){const u=f>0?[2.08,2.2]:[-2.2,-2.08];q(a,a+.14,...u,P,P+2.75,AL);if(pue){q(a+.14,a+1.7,...u,P,P+1.15,TE);q(a+.14,a+1.7,...u,P+1.15,P+2.3,VTM);q(b-1.6,b,...u,P,P+1.15,TE);q(b-1.6,b,...u,P+1.15,P+2.3,VTM);q(a+1.7,b-1.6,...u,P,P+2.3,VTM)}else{q(a+.14,b,...u,P,P+.95,TE);q(a+.14,b,...u,P+.95,P+2.3,VTM)}q(a,b,...(f>0?[2.05,2.26]:[-2.26,-2.05]),P+2.3,P+2.75,RTM);const c=RED.en(l,(a+b)/2,{}),x=c.x-c.hz*f*2.3,z=c.z+c.hx*f*2.3;S.push(RED.cajaS(x,z,b-a+.1,.3,Math.atan2(-c.hz,c.hx),P+2.8,suelo(c.x,c.z)))}
      { // cubierta a dos aguas, abierta por dentro
        const h0=P+2.75,h1=P+3.45;G.quad(pu(a,-2.9,h0),pu(a,0,h1),pu(b,0,h1),pu(b,-2.9,h0),TE);G.quad(pu(a,0,h1),pu(a,2.9,h0),pu(b,2.9,h0),pu(b,0,h1),TE);G.quad(pu(b,-2.9,h0-.06),pu(b,0,h1-.06),pu(a,0,h1-.06),pu(a,-2.9,h0-.06),AL);G.quad(pu(b,0,h1-.06),pu(b,2.9,h0-.06),pu(a,2.9,h0-.06),pu(a,0,h1-.06),AL);q(a+1,b-1,-.12,.12,P+2.85,P+2.93,LZ)}
      if(i%3===1)q(a+2,a+3.6,-.22,.22,P,P+.46,AL)}
    const fin=(k,ram)=>{const s=t.s+k*t.L/2,d=k;if(ram){const A=f=>K.pun(l,s,f,P),B=f=>K.pun(l,s+d*8,f,.05),C=f=>K.pun(l,s,f,-.3),q=(a,b,c,e,kk)=>d>0?G.quad(a,b,c,e,kk):G.quad(e,c,b,a,kk);q(A(-2.1),A(2.1),B(2.1),B(-2.1),PI2);q(A(2.1),C(2.1),B(2.1),B(2.1),PI2);q(C(-2.1),A(-2.1),B(-2.1),B(-2.1),PI2);for(const f of[-2,2])for(let i=0;i<8;i++){const a=mix(P,.05,i/8),p=K.pun(l,s+d*(i+.5),f,a-.05);G.torno(...p,[[0,.03],[1,.03]],5,AL);const c=RED.en(l,s+d*(i+.5),{});G.caja(p[0],p[1]+.96,p[2],1.04,.06,.06,AL,Math.atan2(-c.hz,c.hx))}}
      const c=RED.en(l,s-d*2.2,{}),th=Math.atan2(-c.hz,c.hx);for(const f of[-1.05,1.05]){const x=c.x-c.hz*f,z=c.z+c.hx*f,y=suelo(c.x,c.z)+P;G.caja(x-o[0],y-o[1],z-o[2],1.3,1.02,.62,RTM,th);G.caja(x-o[0],y-o[1]+1.02,z-o[2],1.1,.05,.5,AL,th);const r=RED.cajaS(x,z,1.3,.62,th,1,y);S.push(r)}
      const m=letrero(t.n,4.6,.85),e=RED.en(l,s+d*.12,{});m.position.set(e.x-o[0],suelo(e.x,e.z)+P+2.95-o[1],e.z-o[2]);m.rotation.y=Math.atan2(e.hx*d,e.hz*d);g.add(m)};fin(-1,true);fin(1,true);
    for(const f of[-1,1]){const e=RED.en(l,t.s,{}),m=letrero(t.n,7,.72);m.position.set(e.x-e.hz*f*2.95-o[0],suelo(e.x,e.z)+P+2.98-o[1],e.z+e.hx*f*2.95-o[2]);m.rotation.y=Math.atan2(-e.hz*f,e.hx*f);g.add(m)}
    const m=new T.Mesh(G.fin(),matV);m.castShadow=m.receiveShadow=true;g.add(m);const vi=new T.Mesh(Vi.fin(),matVid);vi.renderOrder=3;g.add(vi);g.position.set(...o);g.userData={S};return g}
  EST.preparar(RED.PLANTAS,suelo,RED.estaciones);RED.ponPortal(EST.enAnden);
  W.audita=(i,j)=>{const m=detalleRed(i,j),S=m.userData.S,R=[];for(const s of S){if(s.t==='edif'||s.x===undefined)continue;const v=RED.libre(s.x,s.z,0),c=ESP.enCarril(s.x,s.z,0);if(v<0||c)R.push([s.t,s.x,s.z,+v.toFixed(2),c])}m.traverse(o=>o.geometry?.dispose());const n=S.length;for(const s of S)RED.quitarSolido(s);return[n,R]};
  W.romper=s=>{const[a,b,c,d]=s.rg;[[s.m[0],a,b],[s.m[1],c,d]].forEach(([m,x,y])=>{if(m&&y>x){m.geometry.attributes.position.array.fill(0,x,y);m.geometry.attributes.position.needsUpdate=true}});if(s.sem)s.sem.roto=1;RED.quitarSolido(s)};
  /* huellas reales del catastro, extruidas */
  function bloqueReal(i,j){const L=RED.abrirCelda(i,j),XG=new Geo(),o=[i*200+100,suelo(i*200+100,j*200+100),j*200+100],p=[],n=[],c=[],mu=[],es=[];if(!L.length)return new T.Group();marcarCentros(i,j,L);
    const v=(x,y,z,N,l,a,w,E=l.s)=>{p.push(x-o[0],y-o[1],z-o[2]);n.push(...N);c.push(...l.c);mu.push(a,y-l.y,l.h,w);es.push(E,l.seed)};
    for(const l of L){const P=l.P,m=P.length/2;let y=1e9;for(let q=0;q<P.length;q+=2)y=Math.min(y,suelo(P[q],P[q+1]));let yb=-1e9;for(let q=0;q<P.length;q+=2)yb=Math.max(yb,suelo(P[q],P[q+1]));l.y=mix(y,yb,.5);if(l.oc)continue;INT.pintaPuerta(XG,l,o);detalla(XG,l,o,suelo);const t=l.y+l.h,b=y-1.5;const sg=l.sg;if(!movil&&l.s===1&&l.f>=3&&(l.seed*13.7)%1<.38)for(let q=0,nb=0;q<m&&nb<3;q++){if(!(l.m>>Math.min(30,q)&1))continue;const w=(q+1)%m,ax=P[q*2],az=P[q*2+1],D=Math.hypot(P[w*2]-ax,P[w*2+1]-az);if(D<5)continue;nb++;const dx=(P[w*2]-ax)/D,dz=(P[w*2+1]-az)/D,nx=dz*sg,nz=-dx*sg,th=Math.atan2(-nz,nx),kb=l.seed>.5?col(l.c[0]*.9,l.c[1]*.9,l.c[2]*.9,0):col(.34,.33,.31,0),nm=Math.max(1,Math.floor(D/7.4));for(let e=1;e<Math.min(l.f,14);e++)for(let u=0;u<nm;u++){const S=D*(u+.5)/nm,x=ax+dx*S+nx*.5-o[0],z=az+dz*S+nz*.5-o[2],y=l.y+2.95+(e-1)*2.75-o[1],L=Math.min(3.1,D/nm-1);XG.caja(x,y-.08,z,1,.14,L,kb,th);if(l.seed>.62){XG.caja(x+nx*.46,y+.06,z+nz*.46,.07,.95,L,kb,th)}else{XG.caja(x+nx*.46,y+.98,z+nz*.46,.05,.06,L,MET,th);XG.caja(x+nx*.46,y+.1,z+nz*.46,.02,.84,L,col(.13,.17,.19,9),th)}for(const f of[-1,1])XG.caja(x+dx*f*L/2,y+.98,z+dz*f*L/2,.95,.06,.05,MET,th)}}
      if(l.f<=6&&!l.tj&&l.seed>.42&&l.s!==4&&l.s!==0&&l.ar>40){const x=l.x-o[0],z=l.z-o[2],u=l.y+l.h-o[1];if(RED.dentroP(P,l.x,l.z))XG.torno(x,u,z,[[0,.7],[1.35,.8],[1.6,.45],[1.7,.1]],8,l.seed>.7?col(.02,.022,.025,12):col(.10,.18,.30,15))}if(l.tienda){const t=l.tienda,th=Math.atan2(-t.nz,t.nx),x=t.x-t.nx*.45-o[0],z=t.z-t.nz*.45-o[2],y=suelo(t.x,t.z)-o[1];XG.caja(x,y+2.5,z,1.3,.14,t.L,col(.85,.5,.02,15),th);XG.caja(x-t.nx*.5,y+2.75,z-t.nz*.5,.18,.8,t.L,col(.62,.03,.03,8),th);XG.caja(x-t.nx*.39,y+3,z-t.nz*.39,.04,.3,t.L*.6,col(.9,.88,.8,11),th)}
      for(let q=0;q<m;q++){const w=(q+1)%m,ax=P[q*2],az=P[q*2+1],bx=P[w*2],bz=P[w*2+1],D=Math.hypot(bx-ax,bz-az);if(D<.05)continue;const N=[(bz-az)/D*sg,0,-(bx-ax)/D*sg];const A=[ax,az,0],B=[bx,bz,D],Q=sg>0?[[A,b],[A,t],[B,t],[A,b],[B,t],[B,b]]:[[A,b],[B,t],[A,t],[A,b],[B,b],[B,t]];const E=l.m&&!(l.m>>Math.min(30,q)&1)&&l.f<=6&&l.s!==0&&!(D>3&&RED.lineaTM((ax+bx)/2+N[0]*12,(az+bz)/2+N[2]*12,13))?6:l.s;for(const[u,h]of Q)v(u[0],h,u[1],N,l,u[2],D,E)}
      const V2=[];for(let q=0;q<m;q++)V2.push(new T.Vector2(P[q*2],P[q*2+1]));for(const f of T.ShapeUtils.triangulateShape(V2,[])){const[a,d,e]=f.map(q=>V2[q]);const cr=(d.x-a.x)*(e.y-a.y)-(d.y-a.y)*(e.x-a.x);for(const u of cr>0?[a,e,d]:[a,d,e])v(u.x,t,u.y,[0,1,0],l,0,1)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('mur',new T.Float32BufferAttribute(mu,4));g.setAttribute('est',new T.Float32BufferAttribute(es,2));const m=new T.Mesh(g,matPol);m.castShadow=m.receiveShadow=true;m.position.set(...o);if(XG.p.length){const e=new T.Mesh(XG.fin(),matV);e.castShadow=true;m.add(e)}{const rt=rotulos(rotulosCelda(i,j,L,suelo),o);if(rt)m.add(rt)}m.userData.cel=[i,j];return m}
  /* lagos y humedales */
  RED.zonas().then(d=>{for(const a of d.agua){const s=new T.Shape(),f=(q,R)=>{for(let i=0;i<R.length;i+=2)i?q.lineTo(R[i]-a.x0,R[i+1]-a.z0):q.moveTo(R[i]-a.x0,R[i+1]-a.z0)};f(s,a.R[0]);for(let i=1;i<a.R.length;i++){const h=new T.Path();f(h,a.R[i]);s.holes.push(h)}const ys=[];for(let i=0;i<a.R[0].length;i+=2){const h=RED.relieve(a.R[0][i],a.R[0][i+1]);if(h)ys.push(h[0])}if(!ys.length)continue;ys.sort((p,q)=>p-q);const g=new T.ShapeGeometry(s);g.rotateX(Math.PI/2);const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.attributes.normal.array.forEach((_,i,A)=>A[i]=i%3===1?1:0);const m=new T.Mesh(g,matAgua);m.position.set(a.x0,ys[Math.floor(ys.length*.45)]+.35,a.z0);m.receiveShadow=true;escena.add(m)}}).catch(()=>{});
  /* Plaza de Bolívar */
  {const G=new Geo(),V=new Geo(),o=[0,suelo(0,0),0],pon=(u,v,y=0)=>{const[x,z]=bogota.xz(u,v);return[x,suelo(x,z)+y-o[1],z]},th=bogota.th,f=col(.62,.54,.38);
    for(let a=-46;a<46;a+=11.5)for(let b=-50;b<50;b+=12.5)V.quad(pon(a,b,.09),pon(a,b+12.5,.09),pon(a+11.5,b+12.5,.09),pon(a+11.5,b,.09),PIE);
    const p=pon(0,0);G.caja(p[0],p[1],p[2],4.4,1,4.4,HOR,th);G.caja(p[0],p[1]+1,p[2],1.7,2.6,1.7,col(.5,.48,.43),th);const br=col(.10,.16,.13,10);G.torno(p[0],p[1]+3.6,p[2],[[0,.2],[.8,.24],[1.3,.30],[1.55,.12]],10,br);G.bola(p[0],p[1]+5.35,p[2],.14,.18,.16,br);G.torno(p[0],p[1]+3.6,p[2]-.12,[[0,.42],[1.4,.24]],8,br);RED.cajaS(0,0,4.6,4.6,th,6,o[1],'monumento');
    for(const q of[[-30,-34],[30,-34],[-30,34],[30,34]]){const e=pon(...q);G.torno(...e,[[0,.12],[9,.06]],7,MET);G.caja(e[0]+1,e[1]+8,e[2],2,.62,.05,col(.85,.6,.02,15));G.caja(e[0]+1,e[1]+7.65,e[2],2,.35,.05,col(.02,.08,.4,15));G.caja(e[0]+1,e[1]+7.3,e[2],2,.35,.05,col(.6,.02,.04,15));RED.redondo(e[0],e[2],.14,9,'poste2',o[1])}
    const g=V.fin();g.attributes.normal.array.forEach((_,i,a)=>a[i]=i%3===1?1:0);const a=new T.Mesh(g,matVia),b=new T.Mesh(G.fin(),matV);a.receiveShadow=b.castShadow=b.receiveShadow=true;a.position.set(...o);b.position.set(...o);escena.add(a,b)}
  /* luces de semáforo */
  const mS=new T.InstancedMesh(new T.SphereGeometry(.12,8,6),new T.MeshBasicMaterial(),movil?240:700);mS.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mS.count*3),3);mS.frustumCulled=false;const capS=mS.count;mS.count=0;escena.add(mS);let tS=0;
  W.semaforos=(dt,x,z)=>{tS-=dt;if(tS>0)return;tS=.3;let n=0;const A=mS.instanceMatrix.array,K=mS.instanceColor.array;mS.position.set(Math.round(x),0,Math.round(z));for(const m of det.values())for(const s of m?.userData.sem||[]){if(s.roto||n+3>capS)continue;const v=RED.verde(s.n,s.hx,s.hz);for(let q=0;q<3;q++){const o=n*16;A.fill(0,o,o+16);A[o]=A[o+5]=A[o+10]=A[o+15]=1;A[o+12]=s.x-s.hx*.12-mS.position.x;A[o+13]=s.y+.3-q*.3;A[o+14]=s.z-s.hz*.12-mS.position.z;const on=q===v,c=[[5,.12,.06],[4,2,.05],[.1,3.6,.9]][q];for(let u=0;u<3;u++)K[n*3+u]=on?c[u]:c[u]*.018;n++}}mS.count=n;mS.instanceMatrix.needsUpdate=mS.instanceColor.needsUpdate=true};
  W.vapores=(x,z)=>{const L=[];for(const m of det.values())for(const v of m?.userData.vap||[])if(Math.abs(v[0]-x)<70&&Math.abs(v[2]-z)<70)L.push(v);return L};
  /* carreteras y sus señales: distancias al próximo pueblo y bienvenida al entrar */
  const HV=VIAS.map((v,id)=>{const L=[];let i0=RV.indexOf(id),i1=RV.lastIndexOf(id);if(i0<0)return L;for(const n of v.slice(1)){const p=n[0]==='@'?{x:aXZ(...PORTALES[n])[0],z:aXZ(...PORTALES[n])[1],n:'Bogotá'}:porNombre[n];let m=1e9,k=0;for(let i=i0;i<=i1;i++){const d=Math.hypot(RX[i]-p.x,RZ[i]-p.z);if(d<m){m=d;k=i}}L.push({i:k,n:p.n,p})}return L});
  function senales(a,b,pt,G,o){const L=[],H=HV[RV[a]];if(!H||!H.length)return L;const panel=(i,dir,ls,w,h,fondo)=>{if(RCorte[i]||RCorte[i-1]||i+1>=RX.length||i<1)return;const c=pt(i,0,dir*7.1,0),dx=RX[i+1]-RX[i],dz=RZ[i+1]-RZ[i],l=Math.hypot(dx,dz)||1,nx=-dx/l*dir,nz=-dz/l*dir;for(const f of[-w*.36,w*.36])G.torno(c[0]+nz*f-nx*.1,c[1]-.3,c[2]-nx*f-nz*.1,[[0,.06],[2.2+h,.06]],6,MET);G.caja(c[0]-nx*.06,c[1]+2,c[2]-nz*.06,w,h,.05,MET,Math.atan2(nx,nz));L.push({ls,t:'',x:c[0]+o[0],y:c[1]+o[1]+2+h/2,z:c[2]+o[2],nx,nz,w,h,fondo,borde:'#fff',tinta:'#fff',sal:.02,pxs:1.2})};
    if(Math.floor(a/20)%3===0)for(const dir of[1,-1]){const i=Math.min(b-2,a+(dir>0?6:12)),S=H.filter(q=>(q.i-i)*dir>40).sort((p,q)=>(p.i-q.i)*dir).filter((q,n,A)=>A.findIndex(w=>w.n===q.n)===n).slice(0,3);if(S.length)panel(i,dir,S.map(q=>q.n.toUpperCase()+'   '+Math.max(1,Math.round(Math.abs(q.i-i)*.025))+' km'),3.9,.46*S.length+.1,'#0d5b34')}
    for(const q of H){if(q.n==='Bogotá')continue;const R=q.p.r+90,d=i=>Math.hypot(RX[i]-q.p.x,RZ[i]-q.p.z);for(let i=a;i<b;i++){const u=d(i)<R,v=d(i+1)<R;if(u!==v)panel(i,v?1:-1,['Bienvenidos a',q.n.toUpperCase(),Math.round(q.p.alt).toLocaleString('es-CO')+' m s. n. m.'],4.4,2,'#1c4fa0')}}return L}
  function pieza(q){const V=new Geo(),a=q*20,b=Math.min(a+20,RX.length-1);if(a>=b)return new T.Group();const o=[RX[a],suelo(RX[a],RZ[a]),RZ[a]];
    const pt=(i,t,l,y)=>{let x=mix(RX[i],RX[i+1],t),z=mix(RZ[i],RZ[i+1],t);const f=n=>{const p=RCorte[n]||n+1>=RX.length?n-1:n,k=n>0&&!RCorte[n-1]?n-1:p,dx=RX[p+1]-RX[k],dz=RZ[p+1]-RZ[k],s=Math.hypot(dx,dz)||1;return[-dz/s,dx/s]};const A=f(i),B=f(i+1);x+=mix(A[0],B[0],t)*l;z+=mix(A[1],B[1],t)*l;return[x-o[0],suelo(x,z)+y-o[1],z-o[2]]};
    const veredal=RV[a]===vias.length-1,an=veredal?3.4:5,k=veredal?col(.20,.145,.09,6):ASF;
    for(let i=a;i<b;i++){if(RCorte[i])continue;for(let s=0;s<3;s++){const t=s/3,u=(s+1)/3;for(const[x,y]of[[-an,-an/2],[-an/2,0],[0,an/2],[an/2,an]])V.quad(pt(i,t,x,.2),pt(i,t,y,.2),pt(i,u,y,.2),pt(i,u,x,.2),k);
        if(!veredal){for(const l of[-4.6,4.6])V.quad(pt(i,t,l-.08,.24),pt(i,t,l+.08,.24),pt(i,u,l+.08,.24),pt(i,u,l-.08,.24),BL);if(s!==1)V.quad(pt(i,t,-.09,.24),pt(i,t,.09,.24),pt(i,u,.09,.24),pt(i,u,-.09,.24),AM)}}}
    const g=V.fin();for(let n=0,A=g.attributes.normal.array;n<A.length;n+=3){A[n]=A[n+2]=0;A[n+1]=1}
    const m=new T.Mesh(g,matVia);m.receiveShadow=true;m.position.set(...o);if(!veredal){const G=new Geo(),rt=rotulos(senales(a,b,pt,G,o),o,44);if(G.p.length){const e=new T.Mesh(G.fin(),matV);e.castShadow=true;m.add(e)}if(rt)m.add(rt)}return m}
  /* vegetación del campo */
  U.av.value=atlasBarrio();const nV=movil?700:3000,nVc=movil?160:900,mkA=(g,mt,n)=>{const m=new T.InstancedMesh(g,mt,n);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.count=0;escena.add(m);return m};
  const frai=f=>G=>{G.torno(0,0,0,[[-.2,.2],[1.6,.24]],7,col(.17,.12,.07,14));const n=f?16:8;for(let i=0;i<n;i++){const a=i*2.4,c=Math.cos(a),s=Math.sin(a),h=.25+.5*(i/n),p=[c*.75,1.6+h,s*.75];G.tri([0,1.5,0],[c*.4+s*.12,1.6+h*.8,s*.4-c*.12],p,col(.40,.46,.31,15));G.tri([0,1.5,0],p,[c*.4-s*.12,1.6+h*.8,s*.4+c*.12],col(.36,.42,.28,15))}},FR=f=>{const G=new Geo();frai(f)(G);return G.fin()},SP=['pino','urapan','palma',null,'acacia','euca','ficus'];
  const lej=SP.map(k=>mkA(k?ESPECIES[k](false):FR(false),k?matHoja:matV,nV)),cer=SP.map(k=>mkA(k?ESPECIES[k](true):FR(true),k?matHoja:matV,nVc));lej.forEach(m=>m.castShadow=false);
  // especie de cada árbol de ciudad según su altura
  const esp=(x,z,al)=>{const h=hash(x,z,23);return al>11&&h<.6?5:h<.34?1:h<.58?4:h<.86?6:h<.93?2:al>9?0:1};
  let campo=[];
  function plantas(x,z){for(const q of campo)RED.quitarSolido(q);campo=[];const n=SP.map(()=>0),nc=SP.map(()=>0),c=52,m=movil?9:14,a=Math.round(x/c),b=Math.round(z/c);for(const v of[...lej,...cer])v.position.set(a*c,0,b*c);
    for(let i=a-m;i<=a+m;i++)for(let j=b-m;j<=b+m;j++)for(let k=0;k<3;k++){const wx=(i+hash(i,j,k*3+11))*c,wz=(j+hash(i,j,k*3+12))*c;if(noise(wx/260,wz/260,21)<k*.35-.15+(hash(i,j,k+40)-.5)*.9)continue;if(esUrbano(wx,wz)||Math.hypot(wx+169,wz+5287)<118||Math.hypot(wx-872,wz+1632)<55||RED.calleReal(wx,wz)&&(RED.libre(wx,wz)<1.5||ESP.enCarril(wx,wz,1.5)||ESP.enSenda(wx,wz,.8)||RED.hayPeatonal(wx,wz,1.5))||AERO.campo(wx,wz)||EST.patio(wx,wz)||viaCerca(wx,wz).d<11)continue;
      const h=suelo(wx,wz),h7=hash(i,j,k+70),t=h>3250?3:h>2000?(h7<.12?1:h7<.42?5:h7<.5?4:0):h>950?(h7<.4?1:h7<.7?6:4):h7<.4?2:h7<.7?6:1,ce=Math.hypot(wx-x,wz-z)<(movil?90:190),N=ce?nc:n;if(N[t]>=(ce?nVc:nV))continue;const s=.7+hash(i,j,k+60)*.8;if(ce)campo.push(RED.redondo(wx,wz,t===3?.22:.27*s,7*s,'arbol',h));const A=(ce?cer:lej)[t].instanceMatrix.array,q=N[t]++*16,th=hash(i,j,k)*6;A.fill(0,q,q+16);A[q]=A[q+10]=Math.cos(th)*s;A[q+2]=-Math.sin(th)*s;A[q+8]=Math.sin(th)*s;A[q+5]=s;A[q+12]=wx-a*c;A[q+13]=h-.1;A[q+14]=wz-b*c;A[q+15]=1}
    if(RED.calleReal(x,z)){const R=movil?220:430,ti=Math.floor(x/100),tj=Math.floor(z/100),m2=Math.ceil(R/100);for(let i=ti-m2;i<=ti+m2;i++)for(let j=tj-m2;j<=tj+m2;j++){for(const[wx,wz,al]of W.arbolesDe(i,j)){const D=Math.hypot(wx-x,wz-z),ce=D<(movil?55:105),N=ce?nc:n,t=esp(wx,wz,al);if(D>R||N[t]>=(ce?nVc:nV))continue;const s=clamp(al/8.2,.35,2.4),M=(ce?cer:lej)[t].instanceMatrix.array,q=N[t]++*16,th=hash(wx,wz,1)*6;M.fill(0,q,q+16);M[q]=M[q+10]=Math.cos(th)*s;M[q+2]=-Math.sin(th)*s;M[q+8]=Math.sin(th)*s;M[q+5]=s;M[q+12]=wx-a*c;M[q+13]=suelo(wx,wz)-.05;M[q+14]=wz-b*c;M[q+15]=1}}}
    lej.forEach((v,i)=>{v.count=n[i];v.instanceMatrix.needsUpdate=true});cer.forEach((v,i)=>{v.count=nc[i];v.instanceMatrix.needsUpdate=true})}
  /* pasto alrededor del jugador */
  const nP=movil?1400:7000,gp=new Geo();for(let i=0;i<5;i++){const a=i*1.3,c=Math.cos(a),s=Math.sin(a),x=c*.13*(i%3),z=s*.13*(i%3),h=.65+.35*((i*7)%5)/5;gp.v([x-s*.035,0,z+c*.035],[0,1,0],[.055,.095,.024]);gp.v([x+s*.035,0,z-c*.035],[0,1,0],[.055,.095,.024]);gp.v([x+c*.16,h,z+s*.16],[0,1,0],[.25,.33,.09])}
  const pas=new T.InstancedMesh(gp.fin(),matPasto,nP);pas.instanceColor=new T.InstancedBufferAttribute(new Float32Array(nP*3),3);pas.frustumCulled=false;pas.receiveShadow=true;pas.count=0;escena.add(pas);W.pasto=pas;let gx=1e9,gz=1e9;
  function pasto(x,z){const c=movil?1.1:.85,R=movil?20:38,m=Math.ceil(R/c),a=Math.round(x/c),b=Math.round(z/c),A=pas.instanceMatrix.array,K=pas.instanceColor.array;let n=0;pas.position.set(Math.round(x),0,Math.round(z));if(mallaEn(x,z)&&!mallasCerca(x,z,0).some(g=>{const[u,v]=g.uv(x,z),i=Math.round(u/g.bu),j=Math.round(v/g.bv);for(let p=i-1;p<=i+1;p++)for(let q=j-1;q<=j+1;q++)if(!g.hay(p,q))return true;return false})){pas.count=0;return}
    for(let i=a-m;i<=a+m;i++)for(let j=b-m;j<=b+m;j++){if(n>=nP)break;const wx=(i+hash(i,j,1))*c,wz=(j+hash(i,j,2))*c,d=Math.hypot(wx-x,wz-z);if(d>R||esUrbano(wx,wz)||SUB.enHueco(wx,wz,.6)||EST.patio(wx,wz)||AERO.campo(wx,wz)||RED.calleReal(wx,wz)&&(RED.libre(wx,wz)<.3||ESP.enCarril(wx,wz,.1)||ESP.enSenda(wx,wz,.05))||noise(wx/9,wz/9,31)<-.55||RED.cubierto(wx,wz)&&RED.verdeEn(wx,wz)!==1&&RED.libre(wx,wz)<14)continue;if(viaCerca(wx,wz).d<6.4||SIT.piso(wx,wz,1e5,-1e5)>-1e4&&SIT.piso(wx,wz,1e5,-1e5)>suelo(wx,wz)+.03)continue;const s=(.16+hash(i,j,3)*.42)*(1-smooth(R*.6,R,d)),t=hash(i,j,4)*6,q=n*16,f=.7+hash(i,j,5)*.7;A.fill(0,q,q+16);A[q]=A[q+10]=Math.cos(t)*1.3;A[q+2]=-Math.sin(t)*1.3;A[q+8]=Math.sin(t)*1.3;A[q+5]=s;A[q+12]=wx-pas.position.x;A[q+13]=suelo(wx,wz)-.03;A[q+14]=wz-pas.position.z;A[q+15]=1;K[n*3]=f*1.1;K[n*3+1]=f;K[n*3+2]=f;n++}
    pas.count=n;pas.instanceMatrix.needsUpdate=pas.instanceColor.needsUpdate=true}
  /* cerros con relieve fino */
  for(const p of parches){const k=p.k,g=new T.BufferGeometry(),P=new Float32Array(k*k*3),C=new Float32Array(k*k*3),U=new Float32Array(k*k),ix=[],ox=p.x0+(k-1)*2,oz=p.z0+(k-1)*2;for(let j=0,n=0;j<k;j++)for(let i=0;i<k;i++,n++){const x=p.x0+i*4,z=p.z0+j*4,h=hash(i>>2,j>>2,p.k);P[n*3]=x-ox;P[n*3+1]=suelo(x,z)+(i&&j&&i<k-1&&j<k-1?.04:-.6);P[n*3+2]=z-oz;C.set([.085+h*.04,.15+h*.05,.045+h*.02],n*3);if(i<k-1&&j<k-1){const a=n;ix.push(a,a+k,a+1,a+1,a+k,a+k+1)}}g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('urb',new T.BufferAttribute(U,1));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,matTer);m.position.set(ox,0,oz);m.receiveShadow=true;escena.add(m)}
  const LUG=SIT.crear(escena,suelo,movil),CBL=CAB.crear(escena,suelo,movil);W.cables=CBL;
  let px=1e9,pz=1e9,vx=1e9,vz=1e9;const RD0=movil?270:430;let RD=RD0;const PIS=AERO.crearPista(escena,suelo,movil),LE=crearLejos(escena,{suelo,mat:edi.material,RGB:RED.RGB,movil,QB,hash});W.lejos=LE;W.pista=PIS;
  function pedir(x,z){const quiero=new Set();
    for(const g of mallasCerca(x,z,RD)){const[u,v]=g.uv(x,z),a=Math.round(u/g.bu),b=Math.round(v/g.bv);for(let i=a-5;i<=a+5;i++)for(let j=b-5;j<=b+5;j++){const d=Math.hypot(i*g.bu-u,j*g.bv-v);if(d<RD&&g.hay(i,j)){const k='b'+g.id+':'+i+':'+j;quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([d,k,()=>detalle(g,i,j)])}}}}
    if(RED.calleReal(x,z)){const q=Math.ceil(RD/100),i0=Math.floor(x/100),j0=Math.floor(z/100);for(let i=i0-q;i<=i0+q;i++)for(let j=j0-q;j<=j0+q;j++){const d=Math.hypot((i+.5)*100-x,(j+.5)*100-z);if(d>RD+40||!RED.trozos.has(kk(i,j))&&!RED.nudosT.has(kk(i,j))&&!ESP.ce.has(kk(i,j))||!RED.listo(Math.floor(i/2),Math.floor(j/2)))continue;const k='c'+i+':'+j;quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([d,k,()=>{for(const t of RED.trozos.get(kk(i,j))||[])RED.lotes(t.e,suelo);return detalleRed(i,j)}])}}
      for(const l of RED.lineasCerca(x,z,RD+60))for(let c=0;c*60<l.L;c++){const p=RED.en(l,Math.min(l.L,c*60+30)),d=Math.hypot(p.x-x,p.z-z);if(d>RD+80)continue;const k='l'+l.id+':'+c;quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([d,k,()=>calzadaTM(l,c)])}}
      for(const p of ESP.puentes){if(Math.hypot(p.x-x,p.z-z)>RD+p.r)continue;const k='q'+p.id;quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([Math.hypot(p.x-x,p.z-z)*.6,k,()=>ESP.dibujaPuente(p)])}}{const d=Math.hypot(FOSO.lugar.x-x,FOSO.lugar.z-z);if(d<RD+320){quiero.add('foso');if(!det.has('foso')){det.set('foso',null);cola.push([d*.5,'foso',()=>FOSO.dibuja(suelo,RED,movil)])}}}for(const p of EST.planos){const d=Math.hypot(p.x-x,p.z-z);if(d>RD+260)continue;const k='p'+p.id;quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([d*.6,k,()=>EST.dibuja(p,{letrero,RED})])}}for(const t of RED.estaciones){if(t.sub||t.po)continue;const d=Math.hypot(t.x-x,t.z-z);if(d>RD+150)continue;const k='e'+t.id;quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([d*.6,k,()=>estacion(t)])}}
      const Q=QB,q2=Math.ceil(Q/200),i1=Math.floor(x/200),j1=Math.floor(z/200);for(let i=i1-q2;i<=i1+q2;i++)for(let j=j1-q2;j<=j1+q2;j++){const d=Math.hypot((i+.5)*200-x,(j+.5)*200-z);if(d>Q||!RED.cubierto(i*200+100,j*200+100)||!RED.listo(i,j))continue;const k='p'+i+':'+j;quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([d*.5,k,()=>bloqueReal(i,j)])}}}
    const n=movil?2:3,a=Math.floor(x/500),b=Math.floor(z/500);for(let i=a-n;i<=a+n;i++)for(let j=b-n;j<=b+n;j++)for(const p of RH.get(kk(i,j))||[]){const q=Math.floor(p/20),k='r'+q;if(!quiero.has(k)){quiero.add(k);if(!det.has(k)){det.set(k,null);cola.push([Math.hypot(RX[p]-x,RZ[p]-z),k,()=>pieza(q)])}}}
    for(const[k,m]of det)if(!quiero.has(k)){if(m){escena.remove(m);(m.userData.S||[]).forEach(RED.quitarSolido);if(m.userData.cel)RED.cerrarCelda(...m.userData.cel);m.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.userData.tx){o.material.map.dispose();o.material.dispose()}})}det.delete(k)}
    for(let i=cola.length;i--;)if(!det.has(cola[i][1])||det.get(cola[i][1]))cola.splice(i,1);cola.sort((a,b)=>b[0]-a[0])}
  let ver=0;const LJ=RED.lejos.map(q=>{const h=RED.relieve(q[0],q[1]);const s=hash(q[0],q[1],3),pal=s<.45?RED.RGB.ladrillo:RED.RGB.torre;return{x:q[0],z:q[1],w:q[2],d:q[3],th:q[4]*Math.PI/180,h:q[5]*3.2,y:h?h[0]:2560,c:pal[Math.floor(hash(q[0],q[1],7)*pal.length)],s:2,seed:s}});
  const HI=crearHitos(escena,suelo,E=>{let c=0;for(let i=LJ.length;i--;)if(E.some(e=>Math.hypot(e.x-LJ[i].x,e.z-LJ[i].z)<38)){LJ.splice(i,1);c++}if(c)bx=1e9});W.hitos=HI;let nH=0;
  INT.iniciar(escena,suelo);W.actualizar=(x,z,todo)=>{LUG.paso(x,z,todo);RD=W.alto>140?RD0*.55:RD0;PIS.paso(x,z,(W.alto||0)+suelo(x,z),todo);if(todo||nH%5===0)LE.paso(x,z,W.alto||0,todo);if(todo||nH++%6===0)HI.paso(x,z,W.fino!==false);SS.paso(x,z,todo);if(RED.calleReal(x,z)){RED.pedirCuadros(x,z,QB+260);if(ver!==RED.est.v){ver=RED.est.v;px=1e9;vx=1e9}}W.terreno(x,z);
    if(todo||Math.hypot(x-px,z-pz)>(W.vel>35?110:45)){px=x;pz=z;pedir(x,z)}
    if(todo||Math.hypot(x-bx,z-bz)>110){bx=x;bz=z;edificios(x,z)}
    if(todo||Math.hypot(x-vx,z-vz)>70){vx=x;vz=z;plantas(x,z)}
    if(todo||Math.hypot(x-gx,z-gz)>7){gx=x;gz=z;pasto(x,z)}
    const tl=performance.now();let hechos=0;while(lotCola.length&&(todo||performance.now()-tl<3)){RED.lotes(lotCola.pop(),suelo);hechos++}if(hechos&&(!lotCola.length||performance.now()-W.uE>700)){W.uE=performance.now();lotCola.length?0:edificios(x,z)}
    const t0=performance.now();while(cola.length&&(todo||performance.now()-t0<(W.prisa>0?11:4))){const[,k,f]=cola.pop();if(!det.has(k)||det.get(k))continue;const m=f();det.set(k,m);escena.add(m)}};
  W.uE=0;W.tiendaCerca=(x,z,R)=>{for(const t of RED.tiendas)if(Math.hypot(t.x-x,t.z-z)<R)return t;if(RED.calleReal(x,z))for(const e of RED.enRadio(x,z,20))for(const l of e.lot||[])if(l.tienda&&Math.hypot(l.tienda.x-x,l.tienda.z-z)<R)return l.tienda;const m=mallaEn(x,z);if(!m)return null;for(let i=m.i-1;i<=m.i+1;i++)for(let j=m.j-1;j<=m.j+1;j++)if(m.g.hay(i,j)){const t=bloque(m.g,i,j).tienda;if(t&&Math.hypot(t.x-x,t.z-z)<R)return t}return null};
  return W}
