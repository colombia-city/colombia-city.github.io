// Bogotá real: calles de OpenStreetMap, edificios del catastro, relieve y árboles. Coordenadas en metros desde la Plaza de Bolívar.
import {clamp,mix,smooth,hash,rng} from './util.js';
import {fino} from './relieve2.js';
const di=t=>{const e=document.getElementById('carga');if(e)e.textContent=t};di('Bajando las calles reales de Bogotá…');
const leer=async f=>{const r=await fetch('./'+f);if(!r.ok)throw new Error('no llegó '+f);return r.json()};
const [C,In,Re,TM,PV]=await Promise.all(['calles.json','indice.json','relieve.json','transmilenio.json','puentes.json'].map(leer));
di('Levantando la ciudad…');
const kk=(a,b)=>a*100003+b, mete=(M,k,v)=>{const L=M.get(k);L?L.push(v):M.set(k,[v])};

/* ---------- Relieve real ---------- */
const {x0,z0,paso:S,nx,nz}=Re,HR=new Float32Array(nx*nz).fill(NaN),WR=new Uint8Array(nx*nz);
Re.filas.forEach((f,j)=>{for(const t of f){let h=0;for(let i=1;i<t.length;i++){h+=t[i];HR[j*nx+t[0]+i-1]=h}}});
for(let i=0;i<WR.length;i++)WR[i]=isNaN(HR[i])?0:9;
for(let v=0;v<8;v++)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(WR[k]<=v)continue;if(!i||!j||i===nx-1||j===nz-1||WR[k-1]===v||WR[k+1]===v||WR[k-nx]===v||WR[k+nx]===v)if(WR[k]>v+1)WR[k]=v+1}
export function relieve(x,z){const f=fino(x,z);if(f&&f[1]>=1)return[f[0],1];const o=relieve0(x,z);if(!f)return o;return o?[mix(o[0],f[0],f[1]),Math.max(o[1],f[1])]:f[1]>.02?f:null}
function relieve0(x,z){const a=(x-x0)/S,b=(z-z0)/S,i=Math.floor(a),j=Math.floor(b);if(i<1||j<1||i>nx-3||j>nz-3)return null;const k=j*nx+i,w=Math.min(WR[k],WR[k+1],WR[k+nx],WR[k+nx+1]);if(w<2)return null;const f=a-i,g=b-j;
  if(w<3)return[mix(mix(HR[k],HR[k+1],f),mix(HR[k+nx],HR[k+nx+1],f),g),.05];
  const q=(p,t)=>.5*(2*p[1]+(p[2]-p[0])*t+(2*p[0]-5*p[1]+4*p[2]-p[3])*t*t+(3*p[1]-p[0]-3*p[2]+p[3])*t*t*t),F=[];for(let n=-1;n<3;n++){const o=k+n*nx;F.push(q([HR[o-1],HR[o],HR[o+1],HR[o+2]],f))}return[q(F,g),smooth(2,8,w)]}

/* ---------- Grafo de calles ---------- */
export const nudos=[],aristas=[];const idN=new Map(),usos=new Map(),kn=(x,z)=>(x+200000)*1000000+(z+200000);
const vias=C.vias.map(r=>{const P=[r[5],r[6]];for(let i=7;i<r.length;i+=2)P.push(P[P.length-2]+r[i],P[P.length-1]+r[i+1]);return P});
for(let i=0;i<vias.length;i++){const P=vias[i];for(let q=0;q<P.length;q+=2){const k=kn(P[q],P[q+1]);usos.set(k,(usos.get(k)||0)+(q&&q<P.length-2?1:2))}}
const nudo=(x,z)=>{const k=kn(x,z);let i=idN.get(k);if(i===undefined){i=nudos.push({id:nudos.length,x:x/2,z:z/2,e:[],R:0,sem:0,H:0})-1;idN.set(k,i)}return nudos[i]};
const CAR=[3,3,2,2,2,2],AND=[4,3.6,3.3,2.8,2.3,2];
C.vias.forEach((r,i)=>{const P=vias[i],c=r[1],l=r[2]||(r[3]&&c>1?(c>3?2:2):CAR[c]),hw=r[4]?Math.max(2.4,r[4]/100):Math.max(c>3?3:3.4,l*1.6+.2);let a=0;
  for(let q=2;q<P.length;q+=2)if(q===P.length-2||usos.get(kn(P[q],P[q+1]))>1){const A=nudo(P[a],P[a+1]),B=nudo(P[q],P[q+1]),p=[],cu=[0];for(let u=a;u<=q;u+=2)p.push(P[u]/2,P[u+1]/2);for(let u=2;u<p.length;u+=2)cu.push(cu[cu.length-1]+Math.hypot(p[u]-p[u-2],p[u+1]-p[u-1]));
    const e={id:aristas.length,a:A,b:B,p,cu,L:cu[cu.length-1],n:C.nombres[r[0]],c,l,one:r[3],hw,aw:AND[c],pu:0};a=q;if(e.L<.6)continue;aristas.push(e);A.e.push(e);B.e.push(e);A.R=Math.max(A.R,hw);B.R=Math.max(B.R,hw)}});
usos.clear();idN.clear();
// puentes vehiculares reales: perfil de altura de cada tramo elevado
if(PV.n!==aristas.length)console.warn('puentes desfasados',PV.n,aristas.length);else for(const k in PV.p){const e=aristas[k],o=PV.p[k].map(v=>v/10);e.of=o;e.el=true;e.a.H=Math.max(e.a.H,o[0]);e.b.H=Math.max(e.b.H,o[o.length-1]);let s=0;for(const v of o)s+=v>2?1:0;if(s>o.length/2){e.pu=1;e.aw=1.1}}
for(const n of nudos){let g=0,m=0;for(const e of n.e){if(e.c<=2)g++;if(e.c<=3)m++}n.sem=n.H<.4&&n.e.length>=3&&g>=2&&m>=3&&hash(Math.round(n.x/70),Math.round(n.z/70),5)<.8?1:0}
let reloj=0;export const tic=dt=>{reloj+=dt};
export const eje=(hx,hz)=>Math.abs(hx*.3256-hz*.9455)>.72?0:1;
export function verde(n,hx,hz){const t=reloj/13+hash(Math.round(n.x/70),Math.round(n.z/70),8)*2,f=t%1;return Math.floor(t)%2===eje(hx,hz)?(f>.84?1:2):0} // 0 rojo 1 amarillo 2 verde
// altura de la calzada sobre el terreno: puentes y rampas
export function off(e,s){if(e.of){const q=clamp(s/e.L,0,1)*(e.of.length-1),i=Math.min(e.of.length-2,Math.floor(q));return mix(e.of[i],e.of[i+1],q-i)}return 0}
/* índice espacial de tramos */
const HS=new Map(),urb=new Set();
for(const e of aristas){let u=null;for(let i=0;i<e.p.length-2;i+=2){const ax=e.p[i],az=e.p[i+1],bx=e.p[i+2],bz=e.p[i+3],n=Math.ceil(Math.hypot(bx-ax,bz-az)/25);for(let q=0;q<=n;q++){const k=kk(Math.floor(mix(ax,bx,q/n)/50),Math.floor(mix(az,bz,q/n)/50)),t=k+':'+i;if(t!==u){mete(HS,k,e);HS.get(k).push(i);u=t}if(e.c>=2)urb.add(k)}}}
export const calleReal=(x,z)=>x>-19000&&x<9500&&z>-28000&&z<17500;
export function urbano(x,z){if(!calleReal(x,z))return false;if(x*x+z*z<32400)return true;const a=x/50,b=z/50,i=Math.floor(a),j=Math.floor(b);if(urb.has(kk(i,j)))return true;const u=a-i<.5?-1:1,v=b-j<.5?-1:1;return urb.has(kk(i+u,j))||urb.has(kk(i,j+v))}
export function cerca(x,z,R=60,fil){if(!calleReal(x,z))return null;let m=R,re=null;const a=Math.floor((x-R)/50),b=Math.floor((x+R)/50),c=Math.floor((z-R)/50),d=Math.floor((z+R)/50);
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const L=HS.get(kk(i,j));if(L)for(let q=0;q<L.length;q+=2){const e=L[q],o=L[q+1];if(fil&&!fil(e))continue;const ax=e.p[o],az=e.p[o+1],dx=e.p[o+2]-ax,dz=e.p[o+3]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1),D=Math.hypot(x-ax-dx*t,z-az-dz*t);if(D<m){m=D;re=re||{};re.e=e;re.d=D;re.s=e.cu[o/2]+t*(e.cu[o/2+1]-e.cu[o/2])}}}
  return re}
// distancia libre hasta el borde de andén más cercano (negativa = encima de vía o andén)
const SG=new Map();function segs(k){let a=SG.get(k);if(a===undefined){const L=HS.get(k);if(!L)a=null;else{a=new Float32Array(L.length/2*7);for(let q=0,w=0;q<L.length;q+=2,w+=7){const e=L[q],o=L[q+1],dx=e.p[o+2]-e.p[o],dz=e.p[o+3]-e.p[o+1];a[w]=e.p[o];a[w+1]=e.p[o+1];a[w+2]=dx;a[w+3]=dz;a[w+4]=1/(dx*dx+dz*dz);a[w+5]=e.hw;a[w+6]=e.hw+e.aw}}SG.set(k,a)}return a}
export function libre(x,z,and=1){let m=30;const a=Math.floor((x-15)/50),b=Math.floor((x+15)/50),c=Math.floor((z-15)/50),d=Math.floor((z+15)/50),h=and?6:5;
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const L=segs(kk(i,j));if(L)for(let q=0;q<L.length;q+=7){const px=x-L[q],pz=z-L[q+1],dx=L[q+2],dz=L[q+3];let t=(px*dx+pz*dz)*L[q+4];t=t<0?0:t>1?1:t;const u=px-dx*t,v=pz-dz*t,li=m+L[q+h];if(li<0)continue;const D=u*u+v*v;if(D<li*li)m=Math.sqrt(D)-L[q+h]}}return m}
export function enRadio(x,z,R,fil){const s=new Set(),a=Math.floor((x-R)/50),b=Math.floor((x+R)/50),c=Math.floor((z-R)/50),d=Math.floor((z+R)/50);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){if(Math.hypot((i+.5)*50-x,(j+.5)*50-z)>R+36)continue;const L=HS.get(kk(i,j));if(L)for(let q=0;q<L.length;q+=2)if(!fil||fil(L[q]))s.add(L[q])}return[...s]}
// punto y dirección a lo largo de una calle; k corrige el ancho en las curvas
export function en(e,s,o={}){s=clamp(s,0,e.L);let i=0;while(i<e.cu.length-2&&e.cu[i+1]<s)i++;const p=e.p,q=i*2,l=e.cu[i+1]-e.cu[i]||1,t=(s-e.cu[i])/l;let hx=(p[q+2]-p[q])/l,hz=(p[q+3]-p[q+1])/l;o.x=mix(p[q],p[q+2],t);o.z=mix(p[q+1],p[q+3],t);o.k=1;
  const v=t<.001&&i>0?i-1:t>.999&&i<e.cu.length-2?i+1:-1;if(v>=0){const r=v*2,m=e.cu[v+1]-e.cu[v]||1,gx=(p[r+2]-p[r])/m,gz=(p[r+3]-p[r+1])/m,sx=hx+gx,sz=hz+gz,n=Math.hypot(sx,sz);if(n>.3){hx=sx/n;hz=sz/n;o.k=Math.min(1.8,2/n)}}o.hx=hx;o.hz=hz;return o}
/* ---------- Tableros: todo piso elevado sobre el que se camina o se maneja ---------- */
const TH=new Map();
export function tablero(P,hw,e){for(let i=0;i<P.length-1;i++){const[a,b,o]=P[i],[c,d,q]=P[i+1],g={x:a,z:b,dx:c-a,dz:d-b,i2:1/((c-a)**2+(d-b)**2||1),o,q,hw,e};for(let u=Math.floor((Math.min(a,c)-hw)/25);u<=Math.floor((Math.max(a,c)+hw)/25);u++)for(let v=Math.floor((Math.min(b,d)-hw)/25);v<=Math.floor((Math.max(b,d)+hw)/25);v++)mete(TH,kk(u,v),g)}}
export function pisoT(x,z,y,m,suelo,exc,mar=0){const L=TH.get(kk(Math.floor(x/25),Math.floor(z/25)));if(L)for(const g of L){if(exc&&g.e===exc)continue;let t=((x-g.x)*g.dx+(z-g.z)*g.dz)*g.i2;t=t<0?0:t>1?1:t;const X=g.x+g.dx*t,Z=g.z+g.dz*t,D=(x-X)**2+(z-Z)**2,h=g.hw-mar;if(h<=0||D>h*h)continue;const o=g.o+(g.q-g.o)*t;if(o<.02)continue;const Y=suelo(X,Z)+o;if(Y<=y&&Y>m)m=Y}return m}
export function hayPeatonal(x,z,m=.5){const L=TH.get(kk(Math.floor(x/25),Math.floor(z/25)));if(L)for(const g of L){if(g.e!=='pea')continue;let t=((x-g.x)*g.dx+(z-g.z)*g.dz)*g.i2;t=t<0?0:t>1?1:t;if(Math.hypot(x-g.x-g.dx*t,z-g.z-g.dz*t)<g.hw+m)return true}return false}
for(const e of aristas)if(e.el){const P=[],n=Math.max(1,Math.ceil(e.L/6)),o={};const S=[...new Set([...Array.from({length:n+1},(_,i)=>e.L*i/n),...e.cu])].sort((a,b)=>a-b);for(const s of S){en(e,s,o);P.push([o.x,o.z,off(e,s)])}tablero(P,e.hw+e.aw,e)}
// ¿el asfalto de otra calle paralela ya cubre este punto? (para no pintar rayas dobles)
export function tapada(x,z,ex){const L=HS.get(kk(Math.floor(x/50),Math.floor(z/50)));if(L)for(let q=0;q<L.length;q+=2){const e=L[q],o=L[q+1];if(e.id>=ex.id||e.el)continue;const ax=e.p[o],az=e.p[o+1],dx=e.p[o+2]-ax,dz=e.p[o+3]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(x-ax-dx*t,z-az-dz*t)<e.hw-.2)return true}return false}
// ¿una calle atraviesa este carril? (rumbo distinto al suyo)
export function cruce(x,z,hx,hz,m=0){const L=HS.get(kk(Math.floor(x/50),Math.floor(z/50)));if(L)for(let q=0;q<L.length;q+=2){const e=L[q],o=L[q+1],ax=e.p[o],az=e.p[o+1],dx=e.p[o+2]-ax,dz=e.p[o+3]-az,l=Math.hypot(dx,dz)||1;if(Math.abs((dx*hx+dz*hz)/l)>.82)continue;const t=clamp(((x-ax)*dx+(z-az)*dz)/(l*l),0,1);if(Math.hypot(x-ax-dx*t,z-az-dz*t)<e.hw+.2&&off(e,e.cu[o/2]+t*l)<1)return true}return false}
// ¿hay otra calzada a nivel del piso en este punto?
export let enCarril=null;export const ponCarril=f=>{enCarril=f};
export function otraVia(x,z,ex,m=0){const L=HS.get(kk(Math.floor(x/50),Math.floor(z/50)));if(L)for(let q=0;q<L.length;q+=2){const e=L[q],o=L[q+1];if(e===ex)continue;const ax=e.p[o],az=e.p[o+1],dx=e.p[o+2]-ax,dz=e.p[o+3]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(x-ax-dx*t,z-az-dz*t)<e.hw+m&&off(e,e.cu[o/2]+t*(e.cu[o/2+1]-e.cu[o/2]))<1.2)return true}return!!enCarril&&!(ex&&ex.tm)&&enCarril(x,z,m)}
/* ---------- TransMilenio ---------- */
export const lineas=[],estaciones=[];const HT=new Map();
for(const l of TM.lineas){const p=[],of=[],cu=[0];for(let i=0;i<l.p.length;i+=3){p.push(l.p[i],l.p[i+1]);of.push(l.p[i+2]);if(i)cu.push(cu[cu.length-1]+Math.hypot(p[p.length-2]-p[p.length-4],p[p.length-1]-p[p.length-3]))}const e={tm:1,id:lineas.length,n:l.n,p,cu,L:cu[cu.length-1],of,c:l.c,hw:6.1,aw:.3,el:of.some(o=>o>.1),est:[]};lineas.push(e);
  for(let i=0;i<p.length-2;i+=2){const n=Math.ceil(Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1])/25);let u=null;for(let q=0;q<=n;q++){const k=kk(Math.floor(mix(p[i],p[i+2],q/n)/50),Math.floor(mix(p[i+1],p[i+3],q/n)/50));if(k!==u){mete(HT,k,e);HT.get(k).push(i);u=k}}}
  if(e.el){const P=[];for(let i=0;i<of.length;i++)P.push([p[i*2],p[i*2+1],of[i]]);let a=-1;for(let i=0;i<=P.length;i++){const al=i<P.length&&P[i][2]>.02;if(al&&a<0)a=Math.max(0,i-1);if(!al&&a>=0){tablero(P.slice(a,i+1),6.4,e);a=-1}}}}
export function lineaTM(x,z,R=60){let m=R,re=null;const a=Math.floor((x-R)/50),b=Math.floor((x+R)/50),c=Math.floor((z-R)/50),d=Math.floor((z+R)/50);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const L=HT.get(kk(i,j));if(L)for(let q=0;q<L.length;q+=2){const e=L[q],o=L[q+1],ax=e.p[o],az=e.p[o+1],dx=e.p[o+2]-ax,dz=e.p[o+3]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),D=Math.hypot(x-ax-dx*t,z-az-dz*t);if(D<m){m=D;re={e,d:D,s:e.cu[o/2]+t*(e.cu[o/2+1]-e.cu[o/2])}}}}return re}
export const PLANTAS=await leer('plantas.json').catch(()=>({e:[],oc:{}}));
/* distancia real del eje al carril: dir 1 derecha, -1 izquierda */
export function carril(l,s,dir){const a=l.c?.[dir>0?0:1];if(!a)return 4.15;let i=0;const cu=l.cu;let b=cu.length-1;while(b-i>1){const m=i+b>>1;cu[m]<=s?i=m:b=m}return mix(a[i],a[b],clamp((s-cu[i])/(cu[b]-cu[i]||1),0,1))/10}
export const PLA=.95,ALP=6.1;
const CP=new Set(PLANTAS.e.map(e=>e.t));PLANTAS.e.forEach((e,i)=>{if(e.t<0){e.t=TM.estaciones.length;e.suelta=1;TM.estaciones.push({n:e.n,l:-1,x:e.x,z:e.z,po:1,L:120,s:0})}});
TM.estaciones.forEach((t,ti)=>{const l=lineas[t.l],c=l?en(l,t.s):{x:t.x,z:t.z,hx:1,hz:0},po=t.po||CP.has(ti)?1:0,s={n:t.n,l,s:t.s,L:t.L,pl:t.pl,po,x:c.x,z:c.z,hx:c.hx,hz:c.hz,id:estaciones.length};estaciones.push(s);if(l)l.est.push(s);if(po)return;const P=[],h=t.L/2,q=(a,o)=>{const p=en(l,t.s+a,{});return[p.x,p.z,o]};
  P.push(q(-h-8,0));for(let a=-h;a<h;a+=8)P.push(q(a,PLA));P.push(q(h,PLA));P.push(q(h+8,0));tablero(P,2.1,'est')});
for(const l of lineas)l.est.sort((a,b)=>a.s-b.s);
export const yo={y:null};export let enPortal=null;export const ponPortal=f=>{enPortal=f};
export function estacionEn(x,z,m=0){let mb=null,md=1e9;for(const s of estaciones){if(s.sub){const u=(x-s.x)*s.hx+(z-s.z)*s.hz;if(Math.abs(u)<101&&Math.abs((z-s.z)*s.hx-(x-s.x)*s.hz)<9&&yo.y!==null&&yo.y<s.y+3)return s;continue}if(s.po){const d=Math.hypot(x-s.x,z-s.z);if(d<md&&d<300&&yo.y!==null&&enPortal?.(x,z)){md=d;mb=s}continue}if(Math.abs(x-s.x)>120||Math.abs(z-s.z)>120)continue;const q=lineaTM(x,z,4);if(q&&q.e===s.l&&Math.abs(q.s-s.s)<s.L/2+9+m&&q.d<3)return s}return mb}
export const lineasCerca=(x,z,R)=>{const S=new Set();for(let i=Math.floor((x-R)/50);i<=Math.floor((x+R)/50);i++)for(let j=Math.floor((z-R)/50);j<=Math.floor((z+R)/50);j++){const L=HT.get(kk(i,j));if(L)for(let q=0;q<L.length;q+=2)S.add(L[q])}return[...S]};
/* trozos de calle por cuadro de 100 m */
export const trozos=new Map();for(const e of aristas){const n=Math.ceil(e.L/75);for(let i=0;i<n;i++){const s0=e.L*i/n,s1=e.L*(i+1)/n,p=en(e,(s0+s1)/2);mete(trozos,kk(Math.floor(p.x/100),Math.floor(p.z/100)),{e,s0,s1,i})}}
export const nudosT=new Map();for(const n of nudos)if(n.e.length)mete(nudosT,kk(Math.floor(n.x/100),Math.floor(n.z/100)),n);

/* ---------- Sólidos: todo lo que no se atraviesa ---------- */
const SH=new Map(),CS=20;
export function sumarSolido(o,x0,z0,x1,z1){o.cl=[];for(let i=Math.floor(x0/CS);i<=Math.floor(x1/CS);i++)for(let j=Math.floor(z0/CS);j<=Math.floor(z1/CS);j++){const k=kk(i,j);mete(SH,k,o);o.cl.push(k)}return o}
export const redondo=(x,z,r,h,t,y,extra)=>sumarSolido({t,x,z,r,h,y,...extra},x-r,z-r,x+r,z+r);
export const cajaS=(x,z,w,d,th,h,y,t='edif')=>{const c=Math.cos(th),s=Math.sin(th),R=Math.hypot(w,d)/2;return sumarSolido({t,x,z,w,d,ux:c,uz:-s,h,y},x-R,z-R,x+R,z+R)};
export function quitarSolido(o){if(o.cl)for(const k of o.cl){const L=SH.get(k);if(L){const i=L.indexOf(o);if(i>=0)L.splice(i,1);if(!L.length)SH.delete(k)}}o.cl=null}
export function chocarS(x,z,r,y=0,solo){let re=null;const vis=[];for(let i=Math.floor((x-r)/CS);i<=Math.floor((x+r)/CS);i++)for(let j=Math.floor((z-r)/CS);j<=Math.floor((z+r)/CS);j++){const L=SH.get(kk(i,j));if(!L)continue;for(const o of L){if(vis.includes(o)||y>o.y+o.h||o.b!==undefined&&y+1.3<o.b)continue;if(solo&&o.r)continue;vis.push(o);let nx,nz,p;
      if(o.r){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);p=r+o.r-d;if(p<=0)continue;nx=d?dx/d:1;nz=d?dz/d:0}
      else if(o.P){if(x<o.x0-r||x>o.x1+r||z<o.z0-r||z>o.z1+r)continue;const P=o.P,n=P.length;let den=false,m=1e9,qx=0,qz=0;for(let a=0,b=n-2;a<n;b=a,a+=2){const ax=P[a],az=P[a+1],bx=P[b],bz=P[b+1];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)den=!den;const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),X=ax+dx*t,Z=az+dz*t,D=(X-x)**2+(Z-z)**2;if(D<m){m=D;qx=X;qz=Z}}
        const D=Math.sqrt(m)||1e-6;if(!den&&D>=r)continue;nx=(x-qx)/D;nz=(z-qz)/D;if(den){nx=-nx;nz=-nz;p=D+r}else p=r-D}
      else{const dx=x-o.x,dz=z-o.z,u=dx*o.ux+dz*o.uz,v=-dx*o.uz+dz*o.ux,pu=o.w/2+r-Math.abs(u),pv=o.d/2+r-Math.abs(v);if(pu<=0||pv<=0)continue;if(pu<pv){const s=Math.sign(u)||1;nx=o.ux*s;nz=o.uz*s;p=pu}else{const s=Math.sign(v)||1;nx=-o.uz*s;nz=o.ux*s;p=pv}}
      x+=nx*p;z+=nz*p;re={x,z,nx,nz,o}}}
  return re}

/* ---------- Edificios ---------- */
const COL={colonial:['#f2ead8','#e8b94a','#4f86b5','#c9543c','#6aa58a','#efe3c4','#d98a4a','#f7f4ec'],ladrillo:['#a5553a','#b4653f','#96492f','#bd7650','#8d4a35'],torre:['#c9ccca','#8fa3ad','#a5553a','#d8cfbf','#66757d','#b9a78c'],sur:['#b8683f','#a85c3a','#c4835a','#cfc6b8','#8fb0a8','#d9b45c'],bodega:['#b9bcb8','#d4d2c8','#7f97a6','#c5a27d']};
const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4});export const RGB=Object.fromEntries(Object.entries(COL).map(([k,v])=>[k,v.map(lin)]));
const c19=Math.cos(19*Math.PI/180),s19=Math.sin(19*Math.PI/180);
export const nomenclatura=(x,z)=>[(-x*c19-z*s19)/100+7.5,(x*s19-z*c19)/110+10.5]; // carrera, calle (aprox.)
export function parque(x,z){return verdeEn(x,z)>0||x*x+z*z<3364}
function estilo(c,q,r,cl){ // [paleta,hmin,hmax,frente,estilo,techo,altos,fondo]
  if(c<8&&q>4&&q<15)return[RGB.colonial,4,8,[10,17],4,.92,0,16];
  if(c<15&&q>=11&&q<31)return[RGB.torre,12,34,[16,28],2,0,.2,24];
  if(c>31&&c<66&&q>8&&q<23)return[RGB.bodega,7,12,[26,46],0,0,0,34];
  if(c<20&&q>=31&&q<68)return[r<.6?RGB.ladrillo:RGB.torre,8,cl<3?30:18,[13,22],cl<3&&r<.5?2:1,0,cl<3?.1:.02,20];
  if(c<24&&q>=68&&q<128)return[r<.7?RGB.ladrillo:RGB.torre,13,34,[17,28],cl<3?2:1,0,.1,22];
  if(q>=117||c<45&&q>=68)return[RGB.ladrillo,8,20,[14,26],1,.15,.02,20];
  if(q<5)return[RGB.sur,4,10,[6,11],1,.12,0,13];
  return[r<.5?RGB.ladrillo:RGB.sur,5,12,[7,13],1,.1,0,15]}
/* Ciudad real por cuadros de 2 km que se bajan al acercarse; por dentro van en celdas de 200 m */
const CU=new Map(),cuad=new Set(In.cuadros.map(c=>c[0]+'_'+c[1])),CEL=new Set();for(let i=0;i<In.celdas.length;i+=2)CEL.add(kk(In.celdas[i],In.celdas[i+1]));
export const cubierto=(x,z)=>CEL.has(kk(Math.floor(x/200),Math.floor(z/200)));
export const est={v:0},celdasLista=()=>{const L=[];for(let i=0;i<In.celdas.length;i+=2)L.push([In.celdas[i]*200,In.celdas[i+1]*200]);return L};
export function pedirCuadros(x,z,R){const P=[];for(let i=Math.floor((x-R)/2000);i<=Math.floor((x+R)/2000);i++)for(let j=Math.floor((z-R)/2000);j<=Math.floor((z+R)/2000);j++){const k=i+'_'+j;if(!cuad.has(k))continue;let c=CU.get(k);if(!c){c={d:null};CU.set(k,c);c.p=leer('ciudad/'+k+'.json').then(d=>{c.d=d;est.v++}).catch(()=>{c.f=(c.f||0)+1;setTimeout(()=>CU.delete(k),4000)});if(CU.size>14){const[v]=CU.keys();if(v!==k&&CU.get(v).d)CU.delete(v)}}else{CU.delete(k);CU.set(k,c)}if(!c.d)P.push(c.p)}return P}
const dato=(i,j)=>CU.get(Math.floor(i/10)+'_'+Math.floor(j/10))?.d?.[i+'_'+j];
export const listo=(i,j)=>!CEL.has(kk(i,j))||!!CU.get(Math.floor(i/10)+'_'+Math.floor(j/10))?.d;
const OC=await leer('hitos/indice.json').then(d=>d.oculta).catch(()=>({}));{const d=await leer('sitios/indice.json').catch(()=>({oc:{}}));for(const k in d.oc)OC[k]=[...(OC[k]||[]),...d.oc[k]]}for(const k in PLANTAS.oc)OC[k]=[...(OC[k]||[]),...PLANTAS.oc[k]];
const TEC=await leer('techos.json').catch(()=>({}));
export const abiertas=new Map(),tiendas=new Set();
export function abrirCelda(i,j){const d=dato(i,j),L=[];if(!d)return L;const ox=i*200,oz=j*200;d.e.forEach((r,n)=>{const P=[ox+r[2]*.2,oz+r[3]*.2];for(let q=4;q<r.length;q+=2)P.push(P[P.length-2]+r[q]*.2,P[P.length-1]+r[q+1]*.2);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,ar=0;for(let q=0,b=P.length-2;q<P.length;b=q,q+=2){x0=Math.min(x0,P[q]);x1=Math.max(x1,P[q]);z0=Math.min(z0,P[q+1]);z1=Math.max(z1,P[q+1]);ar+=P[b]*P[q+1]-P[q]*P[b+1]}const sg=ar>0?1:-1;ar=Math.abs(ar)/2;const x=(x0+x1)/2,z=(z0+z1)/2;if(lineaTM(x,z,4))return;
  const[c,k]=nomenclatura(x,z),s=hash(i*211+n,j,3),s2=hash(i*97+n,j,4),f=r[0],D=Math.hypot(x,z);let e=f>=9||ar>900&&f>=5&&c<30?2:c<8.2&&k<15.5&&k>2&&f<=3&&ar<2500?4:ar>1400&&f<=2?0:1;let pal=e===4?RGB.colonial:e===2?(s<.35?RGB.ladrillo:RGB.torre):e===0?RGB.bodega:f>3?(s<.75?RGB.ladrillo:RGB.torre):k<20||c>60?(s<.45?RGB.ladrillo:s<.8?RGB.sur:RGB.colonial):s<.7?RGB.ladrillo:RGB.sur,co=pal[Math.floor(s2*pal.length)],s3=s2*.6+s*.4;if(D<190&&ar>900){co=lin('#d6c7a0');e=2;s3=s*.45}
  const o={t:'edif',P,x0,x1,z0,z1,x,z,ar,sg,f,m:r[1],h:f*(e===2?3.3:2.85)+.55,s:e,c:co,tc:d.t&&TEC[d.t[n]],seed:s3,y:-1e9};if(f<=6&&e!==0&&hash(i*31+n,j,9)<.07)for(let q=0,N=P.length/2;q<N;q++)if(o.m>>q&1){const w=(q+1)%N,dx=P[w*2]-P[q*2],dz=P[w*2+1]-P[q*2+1],l=Math.hypot(dx,dz);if(l<4.2)continue;const nx=dz/l*sg,nz=-dx/l*sg,tx=(P[q*2]+P[w*2])/2,tz=(P[q*2+1]+P[w*2+1])/2;o.tienda={x:tx+nx*1.1,z:tz+nz*1.1,nx,nz,L:Math.min(7,l-.8),k:i+':'+j+':'+n,l:o};tiendas.add(o.tienda);break}
  if(OC[i+'_'+j]?.includes(n)){o.oc=1;if(o.tienda){tiendas.delete(o.tienda);o.tienda=null}}sumarSolido(o,x0,z0,x1,z1);L.push(o)});abiertas.set(kk(i,j),L);return L}
export function cerrarCelda(i,j){const L=abiertas.get(kk(i,j));if(!L)return;for(const o of L){quitarSolido(o);if(o.tienda)tiendas.delete(o.tienda)}abiertas.delete(kk(i,j))}
export function arbolesEn(i,j){const d=dato(Math.floor(i/2),Math.floor(j/2)),L=[];if(d){const ox=Math.floor(i/2)*200,oz=Math.floor(j/2)*200,A=d.a;for(let q=0;q<A.length;q+=3){const x=ox+A[q],z=oz+A[q+1];if(Math.floor(x/100)===i&&Math.floor(z/100)===j)L.push([x+hash(q,i,1)*.8-.4,z+hash(q,j,2)*.8-.4,Math.max(3,A[q+2])])}}return L}
export const lejos=In.lejos;
/* parques (1) y agua (2) a 20 m */
const VE=new Uint8Array(In.nx*In.nz);In.verde.forEach((f,j)=>{for(let q=0;q<f.length;q+=3)VE.fill(f[q+2],j*In.nx+f[q],j*In.nx+f[q]+f[q+1])});
export const verdeEn=(x,z)=>{const i=Math.floor((x-In.x0)/In.s),j=Math.floor((z-In.z0)/In.s);return i<0||j<0||i>=In.nx||j>=In.nz?0:VE[j*In.nx+i]};
let zonasP=null;export const zonas=()=>zonasP||(zonasP=leer('zonas.json').then(d=>{const a=r=>{const o=[r[0],r[1]];for(let i=2;i<r.length;i+=2)o.push(o[o.length-2]+r[i],o[o.length-1]+r[i+1]);return o};for(const k of['verde','agua','cancha','plaza'])d[k]=d[k].map(p=>{const R=p.map(a);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<R[0].length;i+=2){x0=Math.min(x0,R[0][i]);x1=Math.max(x1,R[0][i]);z0=Math.min(z0,R[0][i+1]);z1=Math.max(z1,R[0][i+1])}return{R,x0,x1,z0,z1}});for(const k of['rio','cano','peatonal'])d[k]=d[k].map(a);return d}));
export const dentroP=(P,x,z)=>{let r=false;for(let a=0,b=P.length-2;a<P.length;b=a,a+=2)if((P[a+1]>z)!==(P[b+1]>z)&&x<(P[b]-P[a])*(z-P[a+1])/(P[b+1]-P[a+1])+P[a])r=!r;return r};
const enCaja=(l,x,z,m=0)=>{const dx=x-l.x,dz=z-l.z;return Math.abs(dx*l.ux+dz*l.uz)<l.w/2+m&&Math.abs(-dx*l.uz+dz*l.ux)<l.d/2+m};
const pun=l=>{const o=[];for(const[a,b]of[[1,1],[1,-1],[-1,-1],[-1,1],[0,1],[0,-1],[-1,0],[0,0]])o.push(l.x+l.ux*l.w/2*a-l.uz*l.d/2*b,l.z+l.uz*l.w/2*a+l.ux*l.d/2*b);return o};
const solapan=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>((a.w+a.d+b.w+b.d)*.36)**2*1.0+400)return false;for(const[A,B]of[[a,b],[b,a]])for(const[ux,uz,h]of[[A.ux,A.uz,A.w/2],[-A.uz,A.ux,A.d/2]]){const r=Math.abs(B.ux*ux+B.uz*uz)*B.w/2+Math.abs(-B.uz*ux+B.ux*uz)*B.d/2;if(Math.abs(dx*ux+dz*uz)>h+r-.25)return false}return true};
function candidatos(e){if(e.can)return e.can;const L=e.can=[];if(e.L<13||e.c===0&&e.l>2&&e.L<40)return L;const m=en(e,e.L/2);if(cubierto(m.x,m.z)&&cubierto(e.a.x,e.a.z)&&cubierto(e.b.x,e.b.z))return L;const [c,q]=nomenclatura(m.x,m.z),r=rng(e.id,e.a.id&1023,3),E=estilo(c,q,r(),e.c),[pal,h0,h1,fr,st,te,al,fo]=E,o={};
  const ini=e.a.e.length>1?e.a.R+1.5:1,fin=e.L-(e.b.e.length>1?e.b.R+1.5:1);
  for(const lado of[1,-1]){let s=ini+r()*2;while(s<fin-5){const w=Math.min(mix(fr[0],fr[1],r()),fin-s);if(w<5)break;const a=en(e,s+w/2);const ch=en(e,s+.3,o),hx0=ch.hx,hz0=ch.hz,cf=en(e,s+w-.3,o);const recto=hx0*cf.hx+hz0*cf.hz>.985;s+=w;const rr=r(),rh=r(),rt=r(),rp=r();if(!recto||rr<.035)continue;
      const nx=-a.hz*lado,nz=a.hx*lado;let d=fo*(.72+r()*.28);for(let t=0;t<3;t++,d*=.62){if(d<5)break;const D=e.hw+e.aw+d/2+.2+(e.c===0?4:0),l={x:a.x+nx*D,z:a.z+nz*D,w:d,d:w-.12,ux:-nx,uz:-nz,u:0,v:0,e,sm:s-w/2,lado};
        if(parque(l.x,l.z))break;const p=pun(l);let ok=true;for(let i=0;i<p.length&&ok;i+=2)if(libre(p[i],p[i+1])<-.05||lineaTM(p[i],p[i+1],8.5)||hayPeatonal(p[i],p[i+1],1))ok=false;if(!ok)continue;if(cubierto(l.x,l.z))continue;
        let h=mix(h0,h1,rh*rh);if(rt<al)h=mix(36,105,rp);Object.assign(l,{t:'edif',h,c:pal[Math.floor(rp*997)%pal.length],s:h>30?2:st,techo:rp<te&&h<13?1:0,seed:rh*.6+rp*.4,th:Math.atan2(nz,-nx),y:-1e9});l.xz=(u,v)=>[l.x+u*l.ux-v*l.uz,l.z+u*l.uz+v*l.ux];L.push(l);break}}}
  return L}
export function lotes(e,suelo){if(e.lot)return e.lot;const C0=candidatos(e);if(!C0.length)return e.lot=[];const m=en(e,e.L/2),vec=enRadio(m.x,m.z,e.L/2+48),R=[];
  l:for(let i=0;i<C0.length;i++){const l=C0[i];for(let j=0;j<i;j++)if(R.includes(C0[j])&&solapan(l,C0[j]))continue l;for(const f of vec)if(f.id<e.id)for(const o of candidatos(f))if(solapan(l,o))continue l;R.push(l)}
  for(const l of R){l.y=suelo(l.x,l.z);const q=Math.hypot(l.w,l.d)/2;sumarSolido(l,l.x-q,l.z-q,l.x+q,l.z+q);if(l.s!==0&&l.h<30&&hash(e.id,l.sm*10,77)<.07){const D=l.w/2+1;l.tienda={x:l.x+l.ux*D,z:l.z+l.uz*D,k:e.id+':'+(l.sm|0)+l.lado,l}}}
  return e.lot=R}
/* esquina real entre dos vías por su nomenclatura */
const reC=c=>c===14?/Caracas|Carrera 14(?![\dA-Z])/:new RegExp(`(Carrera|Avenida) ${c}(?![\\dA-Z])(?! Sur)`),reK=k=>k>0?new RegExp(`Calle ${k}(?![\\dA-Z])(?! Sur)`):new RegExp(`Calle ${1-k} Sur`);
export function esquinaReal(c,k){const U=(7.5-c)*100,V=(k-10.5)*110,x=U*c19+V*s19,z=U*s19-V*c19,a=reC(c),b=reK(k),A=[],B=[];let m=1e18,re=null;const vis=new Set();for(const e of enRadio(x,z,1500))for(const n of[e.a,e.b]){if(vis.has(n))continue;vis.add(n);const p=n.e.some(q=>a.test(q.n)),t=n.e.some(q=>b.test(q.n)),d=(n.x-x)**2+(n.z-z)**2;if(p&&t&&d<m){m=d;re=n}if(p)A.push(n);if(t)B.push(n)}
  if(!re){m=1e18;for(const n of A)for(const q of B){const d=Math.hypot(n.x-q.x,n.z-q.z)+.04*Math.hypot(n.x-x,n.z-z);if(d<m){m=d;re=n}}}
  if(!re){m=1e18;for(const n of A.length?A:B.length?B:vis){const d=(n.x-x)**2+(n.z-z)**2;if(d<m){m=d;re=n}}}return re||nudos[0]}
