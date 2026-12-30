// Cabina en primera persona: capó, tablero con agujas vivas, timón, parales, puertas y espejos, a la medida de cada vehículo.
import * as T from 'three';
import {Geo,col,tinte,matAuto} from './grafica.js';
const PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t;
export const matNada=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
/* medidas del puesto según el tipo */
export function puesto(t,m){const{l,w,h}=m;if(t==='bus')return{x:.70,ojo:2.34,z:l/2-1.32,by:1.58,bz:l/2-.12,ty:3.18,tz:l/2-.35,W:w/2-.05,R:.235,inc:.95,capo:0,ry:1.74,rz:l/2-.80};if(t==='buseta')return{x:.66,ojo:2.06,z:l/2-1.55,by:1.36,bz:l/2-.22,ty:2.66,tz:l/2-.55,W:w/2-.05,R:.225,inc:.95,capo:0,ry:1.50,rz:l/2-1.03};if(t==='camion')return{x:.58,ojo:2.04,z:l/2-1.28,by:1.46,bz:l/2-.12,ty:2.42,tz:l/2-.42,W:1.0,R:.215,inc:.85,capo:0,ry:1.56,rz:l/2-.76};
  const by=h*.665,bz=l*.262;return{x:w*.205,ojo:h-.27,z:bz-1.32,by,bz,ty:h-.07,tz:bz-.70,W:w/2-.07,R:.182,inc:.42,capo:1,ry:by-.07,rz:bz-.83}}
const cache=new Map();
function geo(t,m,color,k){let g=cache.get(k);if(g)return g;const G=new Geo(),p=puesto(t,m),{l}=m,{W,by,bz,ty,tz}=p,C=tinte(color,8),N=col(.028,.029,.032,18),N2=col(.05,.05,.055,15),GR=col(.16,.155,.15,15),TE=col(.42,.40,.37,15),Cr=col(.6,.61,.63,10),ES=col(.36,.46,.54,8);
  // láminas curvas con normal suave: f(u,v) -> punto
  const lam=(f,nu,nv,c)=>{const P=[],Q=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(f(i/nu,j/nv));for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=(a,b)=>P[Math.min(nv,Math.max(0,b))*(nu+1)+Math.min(nu,Math.max(0,a))],a=q(i-1,j),b=q(i+1,j),d=q(i,j-1),e=q(i,j+1),x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[e[0]-d[0],e[1]-d[1],e[2]-d[2]];let n=[y[1]*x[2]-y[2]*x[1],y[2]*x[0]-y[0]*x[2],y[0]*x[1]-y[1]*x[0]];const L=Math.hypot(...n)||1;Q.push(n.map(v=>v/L))}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,d=a+nu+1,e=d+1;for(const o of[a,d,e,a,e,b])G.v(P[o],Q[o],c)}};
  const tubo=(a,b,r0,r1,c,n=8,ap=1)=>{const A=(o,r)=>Array.from({length:n},(_,i)=>{const q=-i/n*2*PI;return[o[0]+Math.cos(q)*r,o[1],o[2]+Math.sin(q)*r*ap]});G.loft([A(a,r0),A(b,r1)],c)};
  if(p.capo){const zf=l/2-.03;lam((u,v)=>{const x=(u*2-1),z=mix(bz+.02,zf,v);return[x*(W+.03)*(1-.13*v*v),by-.012-.045*v-.13*v**5-.055*x**4-.02*Math.abs(Math.abs(x)-.55)*(1-v),z]},16,12,C);for(const s of[-1,1])G.caja(s*.33,by-.035,bz+.05,.5,.012,.02,N,0)}
  else{G.caja(0,by-.10,bz+.06,W*2,.1,.12,C)}
  // tablero
  const zt=p.capo?bz-.62:p.rz+.10,al=p.capo?.44:.62,perf=[[by-.02,bz+.04],[by-.012,mix(zt,bz,.6)],[by-.035,zt+.12],[by-.075,zt+.03],[by-.16,zt],[by-al*.8,zt+.05],[by-al,zt+.16],[by-al,bz+.04]];G.loft([-W,-W*.5,0,W*.5,W].map(x=>perf.map(([y,z])=>[x,y,z])).reverse(),N);
  // visera de instrumentos, salidas de aire y consola
  lam((u,v)=>{const a=PI*u;return[p.x+Math.cos(a)*.205,by-.10+Math.sin(a)*(p.capo?.115:.12),zt+.17-v*.21]},14,3,N);for(const x of[-W+.12,-.13,.13,W-.12]){G.caja(x,by-.145,zt-.004,.15,.075,.02,N2);for(let i=0;i<4;i++)G.caja(x,by-.135+i*.017,zt-.016,.135,.004,.012,Cr)}
  if(p.capo){G.caja(0,by-.62,zt-.02,.24,.32,.12,N);G.caja(0,by-.70,zt-.36,.22,.16,.72,N);tubo([0,by-.56,zt-.24],[0,by-.37,zt-.27],.012,.012,Cr);G.bola(0,by-.345,zt-.275,.028,.032,.028,N,10,7);G.caja(-W*.55,by-.24,zt-.012,.42,.012,.02,Cr)}
  G.caja(0,(p.capo?.20:p.ojo-1.42),mix(p.z-1,bz,.5),W*2,.03,bz-p.z+1,N2);
  // parales, marco y techo
  const ti=p.capo?.17:.05;for(const s of[-1,1]){tubo([s*W,by-.06,bz],[s*(W-ti),ty,tz],.040,.036,GR,8,1.5);const zb=p.z-.28;tubo([s*(W+.01),by-.1,zb],[s*(W-ti),ty,zb-.05],.05,.045,GR,8,1.6);
    lam((u,v)=>[s*(W+.015-.05*Math.sin(PI*v)*.4),mix(by-.75,by-.015,v),mix(p.z-1.1,bz,s>0?1-u:u)],2,5,N);lam((u,v)=>[s*(W-.02-.05*v),by-.012,mix(p.z-1.1,bz,s>0?1-u:u)],2,1,N2);G.caja(s*(W-.06),by-.26,p.z+.28,.08,.05,.42,N2);G.caja(s*(W-.035),by-.13,p.z+.45,.02,.03,.12,Cr);
    // espejo de afuera
    const mx=s*(W+.20),my=by+(p.capo?.08:.45),mz=bz-(p.capo?.30:-.02),a=p.capo?.075:.17;G.bola(mx,my,mz+.03,.115,a,.06,p.capo?C:N,12,8);G.caja(mx-s*.0,my-a*.72,mz-.034,.19,a*1.42,.012,ES,s*.22);tubo([s*(W+.02),my-.05,mz+.05],[mx-s*.05,my-.03,mz+.03],.022,.018,N)}
  lam((u,v)=>[(u*2-1)*(W-ti),ty+.03*Math.cos((u-.5)*PI)*1,mix(p.z-1.1,tz,1-v)],8,3,TE);G.caja(0,ty-.02,tz,(W-ti)*2,.055,.06,GR);for(const s of[-1,1])G.caja(s*W*.45,ty-.055,tz-.10,.36,.018,.17,TE,0);
  // espejo de adentro y silla del lado
  G.caja(0,ty-.155,tz-.04,.25,.068,.03,N);G.caja(0,ty-.148,tz-.058,.232,.054,.006,ES);tubo([0,ty-.1,tz-.02],[0,ty,tz],.008,.008,N);
  const sy=p.ojo-.86;for(const x of p.capo?[-p.x]:[]){G.caja(x,sy,p.z-.02,.48,.16,.5,N2,0,.94,.94);G.caja(x,sy+.12,p.z-.33,.47,.60,.14,N2,0,.86,.8);G.caja(x,sy+.74,p.z-.36,.24,.17,.09,N2,0,.9,.9)}
  G.caja(p.x,sy,p.z-.05,.48,.12,.46,N2);G.caja(p.x,sy+.1,p.z-.42,.47,.58,.12,N2,0,.86,.8);
  if(t==='taxi'){G.caja(-.02,by+.0,bz-.28,.17,.065,.09,N);G.caja(-.02,by+.014,bz-.327,.14,.038,.004,col(1,.12,.05,11))}
  g=G.fin();cache.set(k,g);return g}
let gT;const matT=new T.MeshStandardMaterial({color:'#17181a',roughness:.55}),matM=new T.MeshStandardMaterial({color:'#a8acb0',roughness:.3,metalness:.8});
/* reloj de velocidad dibujado en vivo */
const cR=document.createElement('canvas');cR.width=512;cR.height=224;const tR=new T.CanvasTexture(cR);tR.colorSpace=T.SRGBColorSpace;const matR=new T.MeshBasicMaterial({map:tR,transparent:true}),X=cR.getContext('2d');
function reloj(v,vm,hp,noche,hora){X.fillStyle='#0a0c0e';X.fillRect(0,0,512,224);const k=Math.abs(v.v)*3.6,mx=Math.ceil(vm*3.6/40+.5)*40,dial=(cx,cy,r,val,max,n,et,un)=>{const a0=PI*.78,a1=PI*2.22;X.strokeStyle='#59646c';X.lineWidth=3;X.beginPath();X.arc(cx,cy,r,a0,a1);X.stroke();X.textAlign='center';X.textBaseline='middle';for(let i=0;i<=n;i++){const a=mix(a0,a1,i/n),c=Math.cos(a),s=Math.sin(a);X.strokeStyle=i>n*.84?'#ff4b32':'#eef3f5';X.lineWidth=i%2?2:4;X.beginPath();X.moveTo(cx+c*r,cy+s*r);X.lineTo(cx+c*(r-(i%2?8:13)),cy+s*(r-(i%2?8:13)));X.stroke();if(i%2===0){X.fillStyle='#eef3f5';X.font='700 16px Archivo,Arial,sans-serif';X.fillText(et(i),cx+c*(r-27),cy+s*(r-27))}}X.fillStyle='#8f9aa1';X.font='600 14px Archivo,Arial,sans-serif';X.fillText(un,cx,cy+r*.72);const a=mix(a0,a1,Math.min(1,val/max));X.strokeStyle='#ff5a2a';X.lineWidth=5;X.lineCap='round';X.beginPath();X.moveTo(cx-Math.cos(a)*12,cy-Math.sin(a)*12);X.lineTo(cx+Math.cos(a)*(r-16),cy+Math.sin(a)*(r-16));X.stroke();X.fillStyle='#22282c';X.beginPath();X.arc(cx,cy,11,0,7);X.fill()};
  const m=(Math.abs(v.v)/vm*4)%1;dial(352,116,98,k,mx,mx/20,i=>i*20,'km/h');dial(122,122,80,hp>0?.9+m*4.2+(k>1?.4:0):0,8,8,i=>i,'rpm x1000');X.fillStyle='#ffd021';X.font='800 34px Archivo,Arial,sans-serif';X.fillText(Math.round(k),352,160);X.fillStyle='#9fb0b8';X.font='700 15px Archivo,Arial,sans-serif';X.fillText(hora,237,206);if(hp<40){X.fillStyle='#ff4b32';X.fillText('MOTOR',237,24)}tR.needsUpdate=true}
export function crearCabina(v){const t=v.t,m=v.mo||{l:v.q.l,w:v.q.w,h:1.5},g=new T.Group(),p=puesto(t,m),b=new T.Mesh(geo(t,m,v.c,t+(v.mk||'')+v.c),matAuto);b.receiveShadow=true;g.add(b);
  if(!gT){const a=new T.TorusGeometry(1,.088,12,40),G=new Geo(),c=col(.03,.031,.034,18),d=col(.55,.56,.58,10);G.bola(0,0,-.03,.30,.26,.10,c,16,8);for(const q of[0,PI,-PI/2]){const x=Math.cos(q),y=Math.sin(q);G.caja(x*.6,y*.6-.07,-.005,Math.abs(x)>.5?.72:.16,Math.abs(x)>.5?.14:.72,.05,c)}G.bola(0,0,-.125,.08,.07,.02,d,12,6);gT={a,b:G.fin()}}
  const w=new T.Group(),gi=new T.Group();gi.add(new T.Mesh(gT.a,matT),new T.Mesh(gT.b,matAuto));gi.scale.setScalar(p.R);w.add(gi);w.position.set(p.x,p.ry,p.rz);w.rotation.x=p.inc;g.add(w);const co=new T.Mesh(new T.CylinderGeometry(.022,.03,.34,10),matT);co.position.set(p.x,p.ry-Math.sin(p.inc)*.17,p.rz+Math.cos(p.inc)*.17);co.rotation.x=PI/2+p.inc;g.add(co);
  const zt=p.capo?p.bz-.62:p.rz+.10,r=new T.Mesh(new T.PlaneGeometry(.31,.136),matR);r.position.set(p.x,p.by-.06,zt-.014);r.rotation.set(0,PI,0);r.rotation.x=.12;g.add(r);
  // camándula colgada del espejo
  const cam=new T.Group(),cu=new T.Mesh(new T.CylinderGeometry(.0015,.0015,.13,4),matM),cr=new Geo();cu.position.y=-.065;const mad=col(.22,.10,.04,14);cr.caja(0,-.185,0,.008,.055,.006,mad);cr.caja(0,-.155,0,.034,.008,.006,mad);for(let i=0;i<9;i++)cr.bola(Math.sin(i*.7)*.006,-.02-i*.013,0,.005,.005,.005,mad,6,4);cam.add(cu,new T.Mesh(cr.fin(),matAuto));cam.position.set(0,p.ty-.15,p.tz-.07);g.add(cam);
  let tr=0,pe=0,pv=0;return{g,p,timon:w,gi,
    giro:0,paso(dt,hora,ac){this.giro+=((v.st||0)*1.9-this.giro)*Math.min(1,dt*10);gi.rotation.z=-this.giro;pv+=(-pe*38-pv*2.2-ac*.9+(Math.random()-.5)*Math.abs(v.v)*.10)*dt;pe+=pv*dt;pe=Math.max(-.7,Math.min(.7,pe));cam.rotation.x=pe;cam.rotation.z=-(v.st||0)*Math.min(.35,Math.abs(v.v)*.02);tr-=dt;if(tr<0){tr=.07;reloj(v,v.q.vm,v.hp,0,hora)}},
    // punto de agarre en el aro, en coordenadas del vehículo (ángulo desde arriba)
    agarre(s,o){const a=(s>0?.32:PI-.32)+Math.max(-1,Math.min(1,gi.rotation.z*.8));return o.set(Math.cos(a)*p.R,Math.sin(a)*p.R,-.02).applyEuler(w.rotation).add(w.position)}}}
