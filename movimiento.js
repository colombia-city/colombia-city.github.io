// Movimiento del cuerpo con captura de movimiento real (Microsoft Rocketbox, MIT). Mezcla caminar, trotar y correr según la velocidad y anima el reposo.
const cl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},NB=14,az=Math.random,de=a=>a[Math.floor(az()*a.length)];
export const PADRE=[-1,0,13,13,3,13,5,0,7,8,0,10,11,1];
let C=null;export const listoMov=()=>!!C;
export const cargarMov=()=>fetch('./modelos/mov.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{for(const k in d){d[k].q=Float32Array.from(d[k].q,v=>v/4096);d[k].p=Float32Array.from(d[k].p)}C=d}).catch(e=>console.warn('sin movimientos',e));
/* pasa de 13 a 14 huesos: agrega el pecho para que el torso se doble y gire */
export function conPecho(hu){if(hu.length>13)return hu;const H=hu.map(h=>[...h]),y=(H[2][2])*.46;for(const i of[2,3,5]){H[i][0]=13;H[i][2]-=y}H.push([1,0,y,0]);return H}
const qt=new Float32Array(NB*4),pt=new Float32Array(3),S={w:0};
function empieza(){qt.fill(0);pt.fill(0);S.w=0}
function suma(k,f,w){if(w<.003)return;const c=C[k],n=c.n;f=(f-Math.floor(f))*n;const i=Math.floor(f)%n,j=(i+1)%n,t=f-Math.floor(f),A=i*NB*4,B=j*NB*4,q=c.q,u=S.w>0;
  for(let b=0;b<NB*4;b+=4){let a0=q[A+b],a1=q[A+b+1],a2=q[A+b+2],a3=q[A+b+3];const b0=q[B+b],b1=q[B+b+1],b2=q[B+b+2],b3=q[B+b+3],s=a0*b0+a1*b1+a2*b2+a3*b3<0?-t:t,r=1-t;a0=a0*r+b0*s;a1=a1*r+b1*s;a2=a2*r+b2*s;a3=a3*r+b3*s;const g=u&&qt[b]*a0+qt[b+1]*a1+qt[b+2]*a2+qt[b+3]*a3<0?-w:w;qt[b]+=a0*g;qt[b+1]+=a1*g;qt[b+2]+=a2*g;qt[b+3]+=a3*g}
  for(let e=0;e<3;e++)pt[e]+=(c.p[i*3+e]*(1-t)+c.p[j*3+e]*t)*w;S.w+=w}
/* estilo propio de cada persona */
export function estilo(mujer,prota){const m=mujer?'f':'';return{m,cam:m+(prota?'cam2':de(['cam1','cam2','cam3','cam4'])),rap:mujer?'fcam2':'camR',tro:mujer?'fcor1':'corS',cor:mujer?'fcor1':'cor1',vel:mujer?'fcorF':'corF',q:prota?['q1','q2']:[m+de(['q1','q3']),m+'q2'],i:0,tq:az()*6,ti:az()*12,w:0,wq:1,gi:0,h:null,ac:0,va:0}}
/* p: persona con huesos hu, medidas m, velocidad v, fase fa. Devuelve false si todavía no hay datos */
export function anima(p,dt,{gesto=null,mira=0}={}){if(!C)return false;const e=p.ani,B=p.hu,v=p.v,L=p.m.lp||(p.m.lp=(p.m.hu[0][2]-p.m.alt9));
  e.w+=(sm(.06,.55,v)-e.w)*Math.min(1,dt*(v>.3?11:7));if(v<.02&&e.w<.004)e.w=0;
  // pesos según la velocidad
  const a=1-sm(1.1,1.7,v),b=sm(1.1,1.7,v)*(1-sm(2.3,3.1,v)),c=sm(2.3,3.1,v)*(1-sm(3.3,4.2,v)),d=sm(3.3,4.2,v)*(1-sm(4.6,6,v)),g=sm(4.6,6,v),es=L/.789;
  const pas=[[e.cam,a],[e.rap,b],[e.tro,c],[e.cor,d],[e.vel,g]];let D=0;for(const[k,w]of pas)D+=C[k].z*w;D*=es*(1+.13*sm(1.7,2.3,v)*(1-sm(2.5,3,v)));const ru=p.rumbo||0,at=Math.abs(ru)>1.75?-1:1;p.fa+=at*dt*v/D;const f=p.fa;
  empieza();if(e.w>0)for(const[k,w]of pas)suma(k,f,w*e.w);
  if(e.w<1){e.ti+=dt;const q=gesto&&C[gesto]?gesto:e.q[e.i];if(!gesto&&(e.tq-=dt)<0){e.tq=7+az()*14;e.i=(e.i+1)%e.q.length;e.qa=q;e.wq=0}if(gesto!==e.gu){e.qa=e.gu||e.q[e.i];e.gu=gesto;e.wq=0}e.wq=Math.min(1,e.wq+dt*1.6);const r=1-e.w,z=e.wq*e.wq*(3-2*e.wq);suma(q,e.ti/C[q].d,r*z);if(z<1&&e.qa&&C[e.qa])suma(e.qa,e.ti/C[e.qa].d,r*(1-z))}
  for(let i=0;i<NB;i++){const o=i*4,x=qt[o],y=qt[o+1],z=qt[o+2],w=qt[o+3],n=1/(Math.hypot(x,y,z,w)||1);B[i].quaternion.set(x*n,y*n,z*n,w*n)}
  const HP=p.m.hu[0][2];B[0].position.set(pt[0]*es*.9,(pt[1]-.106)*es+p.m.alt9,(pt[2])*es*.8);B[0].position.y=Math.min(HP+.05,B[0].position.y);
  if(ru){e.ru=(e.ru||0)+((at<0?ru-Math.sign(ru)*Math.PI:ru)-(e.ru||0))*Math.min(1,dt*9)}else if(e.ru)e.ru*=Math.max(0,1-dt*9);if(e.ru){B[0].rotateY(e.ru*.85);B[1].rotateY(-e.ru*.4);B[13].rotateY(-e.ru*.45)}
  // inercia: se inclina al girar y al arrancar
  if(e.h===null)e.h=p.h;let gh=Math.atan2(Math.sin(p.h-e.h),Math.cos(p.h-e.h))/Math.max(dt,.004);e.h=p.h;e.gi+=(cl(gh,-5,5)*Math.min(1,v/4)-e.gi)*Math.min(1,dt*6);const ac=(v-e.va)/Math.max(dt,.004);e.va=v;e.ac+=(cl(ac,-9,9)-e.ac)*Math.min(1,dt*5);
  B[1].rotateZ(-e.gi*.032);B[13].rotateZ(-e.gi*.022);B[1].rotateX(e.ac*.011);B[13].rotateY(e.gi*.03);
  if(mira){B[13].rotateY(cl(mira,-1.1,1.1)*.22);B[2].rotateY(cl(mira,-1.1,1.1)*.62)}return true}
