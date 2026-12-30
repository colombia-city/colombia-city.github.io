// Portal 20 de Julio: plataformas hundidas en la excavación real, muros de contención, plazoleta de borde y patio de articulados.
import * as T from 'three';
import {Geo,col,matAuto,matVia} from './grafica.js';
import {MODELOS,autoLejos} from './modelos.js';
const A=[-2425,3672],U=[.75299677,-.65802421],N=[.65802421,.75299677],W=-38,E=36.5,L0=-2,L1=258;
const en=(s,v)=>[A[0]+U[0]*s+N[0]*v,A[1]+U[1]*s+N[1]*v],C=en(130,20),th=Math.atan2(-U[1],U[0]);
export const lugar={x:C[0],z:C[1]};
export const marco=(x,z)=>{const a=x-A[0],b=z-A[1];return[a*U[0]+b*U[1],a*N[0]+b*N[1]]};
/* suelo duro del portal: ahí no crece nada */
export const duro=(x,z)=>{if(Math.abs(x-C[0])>230||Math.abs(z-C[1])>230)return false;const[s,v]=marco(x,z);return s>-12&&s<266&&v>-52&&v<150};
const CO=col(.46,.45,.43,0),CO2=col(.36,.355,.34,0),AS=col(.17,.168,.16,1),AN=col(.40,.38,.35,2),LA=col(.36,.15,.09,2),TU=col(.42,.44,.45,10),AM=col(.74,.50,.05,4),BL=col(.72,.72,.68,4);
export function dibuja(suelo,RED,movil){const o=[C[0],suelo(...C),C[1]],F=new Geo(),G=new Geo(),S=[],g=new T.Group(),p=(s,v,y,abs)=>{const[x,z]=en(s,v);return[x-o[0],(abs?y:suelo(x,z)+y)-o[1],z-o[2]]},al=(s,v)=>suelo(...en(s,v));
  const losa=(s0,s1,v0,v1,ps,pv,y,k)=>{const n=Math.round((s1-s0)/ps),m=Math.round((v1-v0)/pv);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=s0+(s1-s0)*i/n,b=s0+(s1-s0)*(i+1)/n,c=v0+(v1-v0)*j/m,d=v0+(v1-v0)*(j+1)/m;F.quad(p(a,d,y),p(b,d,y),p(b,c,y),p(a,c,y),k)}};
  losa(-10,264,W,E,4,4,.075,AS);losa(-10,264,46,150,7,8,.08,AS);
  for(let s=-6;s<258;s+=9){for(const v of[56,90,146])F.quad(p(s,v+.07,.10),p(s+4,v+.07,.10),p(s+4,v-.07,.10),p(s,v-.07,.10),BL)}
  // muros: el occidental sostiene la plazoleta y el oriental el patio
  const P=6;for(let s=L0;s<L1-1;s+=P){const t=s+P;for(const[v,h,ds,k]of[[W,-50,-1,LA],[E,46,1,AN]]){const y0=al(s,v-ds*3),y1=al(t,v-ds*3),t0=Math.max(y0+.02,al(s,h)+.12),t1=Math.max(y1+.02,al(t,h)+.12);if(t0-y0<.35&&t1-y1<.35)continue;const q=(a,b,c,d,co)=>ds<0?G.quad(d,c,b,a,co):G.quad(a,b,c,d,co);
      q(p(s,v,y0-.4,1),p(s,v,t0+.05,1),p(t,v,t1+.05,1),p(t,v,y1-.4,1),CO);for(let u=1;u<=2;u++){const yy=(a,b)=>a+(b-a)*u/3;if(t0-y0>1.4)q(p(s,v-ds*.02,yy(y0,t0)-.04,1),p(s,v-ds*.02,yy(y0,t0)+.04,1),p(t,v-ds*.02,yy(y1,t1)+.04,1),p(t,v-ds*.02,yy(y1,t1)-.04,1),CO2)}
      {const c=p(s,v+ds*.02,y0-.3,1);G.caja(c[0],c[1],c[2],.55,t0-y0+.3,.5,CO2,th)}
      // losa de arriba hasta el terreno natural
      F.quad(...(ds<0?[p(s,v,t0,1),p(t,v,t1,1),p(t,h,t1,1),p(s,h,t0,1)]:[p(s,h,t0,1),p(t,h,t1,1),p(t,v,t1,1),p(s,v,t0,1)]),k);
      // antepecho y baranda
      const m=p(s+P/2,v+ds*.18,(t0+t1)/2,1);for(let i=0;i<=3;i++){const f=i/3,a=p(s+P*f,v+ds*.2,t0+(t1-t0)*f,1);G.torno(...a,[[0,.035],[1.12,.03]],6,TU)}for(const y of[.35,.72,1.08]){const a=p(s,v+ds*.2,t0+y,1),b=p(t,v+ds*.2,t1+y,1);for(const e of[.03,-.03]){const c=[a,b,[b[0],b[1]+.055,b[2]],[a[0],a[1]+.055,a[2]]].map(r=>[r[0]+N[0]*e,r[1],r[2]+N[1]*e]);e>0?G.quad(...c,TU):G.quad(c[1],c[0],c[3],c[2],TU)}}
      const[x,z]=en(s+P/2,v+ds*.6),r=RED.cajaS(x,z,P+.05,1.6,th,Math.max(t0-y0,t1-y1)+1.1,Math.min(y0,y1));S.push(r)}}
  // reja del patio de maniobras y luminarias altas
  for(let s=8;s<256;s+=31)for(const v of[52,94,142]){const a=p(s,v,0);G.torno(...a,[[0,.22],[.8,.2],[12,.09]],8,TU);for(const e of[-1,1])G.caja(a[0]+U[0]*e*.8,a[1]+12,a[2]+U[1]*e*.8,1.1,.14,.4,TU,th);S.push(RED.redondo(...en(s,v),.24,12,'edif',al(s,v)))}
  const f=new T.Mesh(F.fin(),matVia);f.receiveShadow=true;const w=new T.Mesh(G.fin(),matAuto);w.castShadow=w.receiveShadow=true;g.add(f,w);
  // articulados guardados, en fila y con la inclinación del terreno
  const mk=MODELOS.bus[0];let ge=null;try{ge=autoLejos(mk,'#c5161d')}catch{}if(ge){const L=[],pa=movil?7.6:4;for(const[v,s0,s1]of[[73,20,236],[108,24,240],[130,24,240]])for(let s=s0,i=0;s<s1;s+=pa,i++)if((i*7+Math.round(v))%11>2)L.push([s,v]);const I=new T.InstancedMesh(ge,matAuto,L.length),M=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3();L.forEach(([s,v],i)=>{const a=al(s,v-7),b=al(s,v+7),c=al(s-1,v),d=al(s+1,v);Z.set(N[0]*14,b-a,N[1]*14).normalize();X.set(U[0]*2,d-c,U[1]*2);Y.crossVectors(Z,X).normalize();if(Y.y<0)Y.negate();X.crossVectors(Y,Z).normalize();const[x,z]=en(s,v);M.makeBasis(X,Y,Z);M.setPosition(x-o[0],(a+b)/2+.1-o[1],z-o[2]);I.setMatrixAt(i,M);S.push(RED.cajaS(x,z,2.6,17.5,th,3.1,Math.min(a,b)))});I.castShadow=!movil;I.receiveShadow=true;I.computeBoundingSphere();g.add(I)}
  g.position.set(...o);g.userData={S};return g}
