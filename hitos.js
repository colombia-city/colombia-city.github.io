// Edificios emblemáticos y torres con su geometría real: una versión lejana y otra con todo el detalle al acercarse.
import * as T from 'three';
import {matHito} from './grafica.js';
const movil=matchMedia('(pointer:coarse)').matches,leer=async f=>{const r=await fetch('./hitos/'+f+'.json');if(!r.ok)throw Error(f);return r.json()};
function malla(d,suelo,quien){const L=d.e.filter(quien);let nv=0,ni=0;for(const e of L){nv+=e.k.length;ni+=e.i.length}if(!ni)return null;let ox=0,oz=0;for(const e of L){ox+=e.x/L.length;oz+=e.z/L.length}const oy=suelo(ox,oz),P=new Float32Array(nv*3),N=new Int8Array(nv*4),C=new Float32Array(nv*3),S=new Float32Array(nv),U=new Float32Array(nv*2),I=new Uint32Array(ni);let v=0,q=0;
  for(const e of L){const bx=e.x-ox,by=suelo(e.x,e.z)+.1-oy,bz=e.z-oz,b=v;let x=0,y=0,z=0,f=0;for(let j=0;j<e.k.length;j++,v++){x+=e.p[j*3];y+=e.p[j*3+1];z+=e.p[j*3+2];P[v*3]=bx+x/100;P[v*3+1]=by+y/100;P[v*3+2]=bz+z/100;const k=d.pal[e.k[j]];N[v*4]=k[0]*15.8;N[v*4+1]=k[1]*15.8;N[v*4+2]=k[2]*15.8;for(let c=0;c<3;c++){const h=(k[3+c]*8+4)/255;C[v*3+c]=h*h}S[v]=k[6];if(k[6]>19&&k[6]<23){U[v*2]=e.f[f++]/50;U[v*2+1]=e.f[f++]/50}}let u=0;for(const i of e.i){u+=i;I[q++]=b+u}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('sup',new T.BufferAttribute(S,1));g.setAttribute('uf',new T.BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(I,1));const m=new T.Mesh(g,matHito);m.position.set(ox,oy,oz);m.castShadow=m.receiveShadow=true;return m}
export function crearHitos(escena,suelo,alQuitar){let H=[],to=[],pide=0;const deH=new Map();
  leer('indice').then(d=>{H=d.hitos;to=d.torres.map(k=>{const[a,b]=k.split('_').map(Number);return{k,x:a*2000+1000,z:b*2000+1000}})}).catch(()=>{});
  const carga=(o,f,fn)=>{if(o[f]!==undefined||pide>1)return;o[f]=null;pide++;leer(fn).then(d=>{o[f]=d}).catch(()=>{setTimeout(()=>{o[f]=undefined},9000)}).finally(()=>pide--)};
  return{H:()=>H,paso(x,z,fino){
    let t=null,m=movil?3500:9000;for(const q of to)if(!q.m){const d=Math.hypot(q.x-x,q.z-z);if(d<m){m=d;t=q}}
    if(t){if(t.d===undefined)carga(t,'d','t'+t.k);else if(t.d){t.m=1;const s=malla(t.d,suelo,e=>!e.h);if(s)escena.add(s);const n=new Set(t.d.e.filter(e=>e.h).map(e=>e.h));for(const h of n){const w=malla(t.d,suelo,e=>e.h===h);if(w){escena.add(w);deH.set(h,[...(deH.get(h)||[]),w])}}alQuitar(t.d.e);t.d=null}}
    let hecho=0;for(const h of H){const d=Math.hypot(h.x-x,h.z-z)-h.r;
      if(d<(movil?450:1100)){if(!h.l){carga(h,'dl',h.n+'_l');if(h.dl&&!hecho){h.l=malla(h.dl,suelo,()=>true)||1;h.dl=null;if(h.l.isMesh)escena.add(h.l);hecho=1}}}
      if(fino&&!movil&&d<170){if(!h.c){carga(h,'dc',h.n);if(h.dc&&!hecho){h.c=malla(h.dc,suelo,()=>true)||1;h.dc=undefined;if(h.c.isMesh)escena.add(h.c);hecho=1}}}
      else if(h.c&&(d>520||!fino)){if(h.c.isMesh){escena.remove(h.c);h.c.geometry.dispose()}h.c=undefined}
      const ce=h.c?.isMesh&&d<230;if(h.c?.isMesh)h.c.visible=ce;if(h.l?.isMesh)h.l.visible=!ce;const w=deH.get(h.n);if(w)for(const q of w)q.visible=!(h.l||h.c)}}}}
