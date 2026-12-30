// Modelos 3D de personas y vehículos: carga, versiones lejanas y ruedas aparte.
import * as T from 'three';
import {conPecho} from './movimiento.js';
import {matAuto,matGente,Geo,col,tinte} from './grafica.js';
const RUTA='./modelos/',movil=matchMedia('(pointer:coarse)').matches;
const pedir=async(f,como='json')=>{const r=await fetch(RUTA+f);if(!r.ok)throw Error(f+' '+r.status);return r[como]()};
const lin=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});

/* ---------- Vehículos ---------- */
let base=null;const cerca=new Map(),hechos=new Map();
export const MODELOS={carro:['logan2','corsa','symbol','mazda3','swift','hb20','polo'],cuatro:['twingo','picanto3'],taxi:['grandi10','picanto3','logan2'],camioneta:['duster1','prado150','spin','tucson'],moto:['boxer','pulsar','fz','xr150','crypton','nmax'],buseta:['buseta'],camion:['nhr'],bus:['dual'],patrulla:['duster1','logan2'],lujo:['super'],blindada:['prado150','fortuner','cx5'],electrico:['modely'],bici:['biciurbana'],patineta:['patineta']};
if(movil)for(const k in MODELOS)MODELOS[k]=MODELOS[k].slice(0,2);
export const ficha=k=>base?.info[k];
// p: posiciones en milímetros, n: normales de 8 bits, c: índice de paleta [r,g,b,material]
function armar(d,pintura,[cx,cy,cz]=[0,0,0]){const n=d.c.length,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n),pt=pintura.map(c=>Math.min(1,c));
  for(let i=0;i<n;i++){const j=i*3,q=d.pal[d.c[i]],s=q[3];P[j]=d.p[j]/1000-cx;P[j+1]=d.p[j+1]/1000-cy;P[j+2]=d.p[j+2]/1000-cz;for(let e=0;e<3;e++){N[j+e]=d.n[j+e]/127;C[j+e]=s===8?pt[e]:lin[q[e]]}S[i]=s}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('sup',new T.BufferAttribute(S,1));g.setIndex(n>65535?new T.Uint32BufferAttribute(d.i,1):new T.Uint16BufferAttribute(d.i,1));return g}
export function autoLejos(k,color){const id=k+color;let g=hechos.get(id);if(!g){g=armar(base.lejos[k],new T.Color(color).toArray());hechos.set(id,g)}return g}
let pidiendo=0;
export function autoCerca(k,color){const d=cerca.get(k);if(d===undefined){if(pidiendo<3){pidiendo++;cerca.set(k,null);pedir('auto_'+k+'.json').then(v=>cerca.set(k,v)).catch(()=>setTimeout(()=>cerca.delete(k),8000)).finally(()=>pidiendo--)}return null}if(!d)return null;
  const id=k+color+'+';let g=hechos.get(id);if(!g){const m=base.info[k],c=new T.Color(color).toArray();g={cuerpo:armar(d.cuerpo,c),ruedas:[]};for(const[n,x,z]of[['r1',m.x,m.z1],['r2',-m.x,m.z1],['r3',0,m.z0],['r4',0,m.z4]])if(d[n]){const r=n+k;let w=hechos.get(r);if(!w){w=armar(d[n],[.5,.5,.5],[x,m.r,z]);hechos.set(r,w)}g.ruedas.push({g:w,x,y:m.r,z,gira:n==='r1'||n==='r2',R:m.r})}hechos.set(id,g)}return g}
// franja verde y letrero de patrulla, aviso de taxi
let matLet;export function adorno(t,k){const id='ad'+t+k;let g=hechos.get(id);if(g)return g;const m=base.info[k],G=new Geo();
  if(t==='taxi'){G.caja(0,m.h-.03,-.1,.62,.17,.2,col(1,.86,.35,11),0,.9,.8)}
  else{const f=m.franja,V=tinte('#1f7a34',8),n=f.x[0].length-1;for(const s of[1,-1])for(let j=0;j<f.y.length-1;j++)for(let i=0;i<n;i++){const X=(a,b)=>f.x[a][b];if(!(X(j,i)&&X(j,i+1)&&X(j+1,i)&&X(j+1,i+1)))continue;const P=(a,b)=>[s*(X(a,b)+.008),f.y[a],f.z[0]+(f.z[1]-f.z[0])*b/n],Q=[P(j,i),P(j,i+1),P(j+1,i+1),P(j+1,i)];s>0?G.quad(Q[3],Q[2],Q[1],Q[0],V):G.quad(...Q,V)}}
  g=G.fin();hechos.set(id,g);return g}
export function letrero(k){const id='le'+k;let g=hechos.get(id);const m=base.info[k],f=m.franja;if(!matLet){const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='#fff';x.font='800 88px Archivo,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('POLICÍA',256,52);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;matLet=new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.3,roughness:.5})}
  if(!g){const y0=f.y[0]+.015,y1=f.y[f.y.length-1]-.015,x=Math.max(...f.x.flat())+.012,w=(y1-y0)*512/96/2,P=[],N=[],V=[],I=[];for(const s of[1,-1]){const b=P.length/3;P.push(s*x,y0,s*w,s*x,y0,-s*w,s*x,y1,-s*w,s*x,y1,s*w);for(let i=0;i<4;i++)N.push(s,0,0);V.push(0,0,1,0,1,1,0,1);I.push(b,b+1,b+2,b,b+2,b+3)}g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setIndex(I);hechos.set(id,g)}return new T.Mesh(g,matLet)}

// placas colombianas: amarillas las particulares, blancas las de servicio público
const matPl=new Map();function placaTex(pub){const id=(pub?'p':'a')+Math.floor(Math.random()*7);if(!matPl.has(id)){const c=document.createElement('canvas');c.width=256;c.height=126;const x=c.getContext('2d'),L=()=>'BCDFGHJKLMNPRSTVWXYZ'[Math.floor(Math.random()*20)],N=()=>Math.floor(Math.random()*10);x.fillStyle=pub?'#f1f1ec':'#f3c21b';x.fillRect(0,0,256,126);x.strokeStyle='#15181a';x.lineWidth=5;x.strokeRect(6,6,244,114);x.fillStyle='#15181a';x.textAlign='center';x.font='800 62px Archivo,Arial,sans-serif';x.fillText(L()+L()+L()+' '+N()+N()+N(),128,76,226);x.font='700 21px Archivo,Arial,sans-serif';x.fillText('BOGOTÁ D.C.',128,106);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;matPl.set(id,new T.MeshStandardMaterial({map:t,roughness:.45,side:T.DoubleSide}))}return matPl.get(id)}
export function placas(k,pub){const Q=base.info[k].pl;if(!Q?.length)return null;const id='pl'+k;let g=hechos.get(id);if(!g){const P=[],N=[],V=[],I=[];for(const[x,y,z,w,h,s]of Q){const b=P.length/3,e=s*.012;for(const[a,c,u,v]of[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]]){P.push(x+s*a*w/2,y+c*h/2,z+e);N.push(0,0,s);V.push(u,v)}I.push(b,b+1,b+2,b,b+2,b+3)}g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setIndex(I);hechos.set(id,g)}return new T.Mesh(g,placaTex(pub))}

/* ---------- Personas ---------- */
const NOMBRES=['hombre17','hombre20','mujer07','hombre07','mujer04','oficina06','mujer14','repartidor01','oficinaf04','hombre04','mujer11','obrero01','mujer05','hombre12','enfermera01','hombre03','mujer09','hombre05','mujer68','mujer08','oficinaf01'];
export const PROTA='prota',AGENTE='policia01',listos=[],personas={};
async function textura(f){const b=await pedir(f,'blob'),i=await createImageBitmap(b,movil?{resizeWidth:512,resizeHeight:512,resizeQuality:'medium'}:{}),t=new T.CanvasTexture(i);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
async function persona(n){const[d,map]=await Promise.all([pedir('p_'+n+'.json'),textura('p_'+n+'.webp')]),m=d.p.length/3,F=(a,k,e)=>{const r=new Float32Array(a.length);for(let i=0;i<r.length;i++)r[i]=a[i]/k;return new T.BufferAttribute(r,e)};
  const yp=d.hu[1][1]+(d.hu[2][1]-d.hu[1][1])*.46,si=new Uint8Array(m*4),sw=new Float32Array(m*4);for(let i=0;i<m;i++){const a=d.w[i*2]/100,b=d.w[i*2+1]/100;si[i*4]=d.j[i*3];si[i*4+1]=d.j[i*3+1];si[i*4+2]=d.j[i*3+2];sw[i*4]=1-a-b;sw[i*4+1]=a;sw[i*4+2]=b;const y=d.p[i*3+1]/1000;let t=(y-yp+.10)/.20;t=t<0?0:t>1?1:t;t*=t*(3-2*t);if(t>0){let c=0;for(let e=0;e<3;e++)if(si[i*4+e]===1){const u=sw[i*4+e]*t;sw[i*4+e]-=u;c+=u}if(c>0){si[i*4+3]=13;sw[i*4+3]=c}}}
  const A={position:F(d.p,1000,3),normal:F(d.n,127,3),uv:F(d.uv,2048,2),skinIndex:new T.BufferAttribute(si,4),skinWeight:new T.BufferAttribute(sw,4)},G=x=>{const g=new T.BufferGeometry();for(const k in A)g.setAttribute(k,A[k]);g.setIndex(new T.Uint16BufferAttribute(x,1));return g},H=d.hu,D=(a,b)=>Math.hypot(H[a][1]-H[b][1],H[a][2]-H[b][2]);
  const pad=[-1,0,1,1,3,1,5,0,7,8,0,10,11],q={n,g:G(d.i),g2:G(d.i2),mat:matGente(map,d.al),hu:conPecho(pad.map((p,i)=>[p,...(p<0?H[i]:H[i].map((v,e)=>v-H[p][e]))])),alt9:H[9][1],l1:D(3,4),l2:Math.abs(H[4][1]-d.mano[1])+.045,p1:D(7,8),p2:D(8,9)};personas[n]=q;if(n!==AGENTE&&n!==PROTA)listos.push(q);return q}
/* Lo indispensable antes de empezar; lo demás sigue llegando en segundo plano. */
export async function cargarModelos(){const N=NOMBRES.slice(0,movil?6:21);const b=pedir('autos.json').then(v=>{base=v}).catch(e=>console.warn(e)),ini=[PROTA,...N.slice(0,movil?3:6)];
  await Promise.all([b,...ini.map(n=>persona(n).catch(e=>console.warn(e)))]);
  (async()=>{for(const n of[AGENTE,...N.slice(ini.length-1)])try{await persona(n)}catch(e){console.warn(e)}})()}
let gc;export function casco(){if(!gc){const g=new Geo();gc=['#c9cbc8','#1b1e21','#9b1f1c','#2350a0'].map(c=>{const g=new Geo();g.bola(0,.155,.02,.128,.142,.15,tinte(c,8),16,10);g.bola(0,.15,.055,.108,.062,.122,col(.02,.025,.03,9),14,8);return g.fin()})}const m=new T.Mesh(gc[Math.floor(Math.random()*gc.length)],matAuto);return m}
