// Armas: compra, puntería, disparos, heridas y policías que disparan.
import * as T from 'three';
import {matAuto} from './grafica.js';
const $=i=>document.getElementById(i),az=Math.random,cl=(x,a,b)=>x<a?a:x>b?b:x,PI=Math.PI,dis=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const ARMAS={
 pistola:{n:'Pistola',p:150000,b:15000,car:15,dano:34,cad:.24,disp:.010,alc:75,rec:1.3,k:.9},
 subfusil:{n:'Subfusil',p:900000,b:35000,car:30,dano:22,cad:.085,disp:.026,alc:70,rec:1.7,k:.8,auto:1},
 escopeta:{n:'Escopeta',p:1200000,b:40000,car:6,dano:17,cad:.85,disp:.055,alc:38,rec:2.3,k:1.5,per:9,larga:1},
 fusil:{n:'Fusil',p:2600000,b:70000,car:30,dano:38,cad:.105,disp:.013,alc:140,rec:2.1,k:1.2,auto:1,larga:1}};
const mallas={},lin=c=>(c/255)**2.2;
const trae=id=>mallas[id]||(mallas[id]=fetch('./armas/'+id+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{const n=d.c.length,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n);for(let i=0;i<n;i++){const q=d.pal[d.c[i]];for(let e=0;e<3;e++){P[i*3+e]=d.p[i*3+e]/2e4;N[i*3+e]=d.n[i*3+e]/127;C[i*3+e]=lin(q[e])}S[i]=q[3]}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('sup',new T.BufferAttribute(S,1));g.setIndex(d.i);return{g,b:d.b,a:d.a}}).catch(()=>{delete mallas[id];return null}));
const e1=new T.Euler(),v1=new T.Vector3(),v2=new T.Vector3(),q1=new T.Quaternion();
/* Pone el arma en las manos de p. ap: 0 abajo, 1 apuntando; inc: inclinación hacia arriba */
export function empuna(p,id,ap,inc,ret=0){
  if(p.armaId!==id){p.armaId=id;if(p.armaM){p.o.remove(p.armaM);p.armaM=null}if(id)trae(id).then(m=>{if(m&&p.armaId===id){p.armaM=new T.Mesh(m.g,matAuto);p.armaM.castShadow=true;p.armaD=m;p.o.add(p.armaM)}})}
  if(!id){p.ikA=null;return}const L=ARMAS[id].larga,s=ap*ap*(3-2*ap),H=p.m.hu,ho=H[0][2]+H[1][2]+H[13][2]+H[3][2],hu=p.hu,m=(a,b)=>a+(b-a)*s,ci=Math.cos(inc),si=Math.sin(inc);
  // punto de la mano derecha: hombro, girado con la inclinación
  const f=(L?.24:.50)-ret*.05,x=m(-.17,L?-.13:-.035),y0=L?-.07:.02,ya=ho+y0*ci+f*si,za=f*ci-y0*si,y=m(ho-(L?.36:.40),ya),z=m(L?.16:.10,za),gi=m(L?-.62:.95,-inc),gy=m(L?.75:0,0);
  const mano=[x,y,z];p.ikA=[[5,mano]];const M=p.armaM;if(M){M.position.set(x,y,z);e1.set(gi,gy,0,'YXZ');M.quaternion.setFromEuler(e1);q1.copy(M.quaternion);if(L||s>.5){const a=p.armaD.a||[-.02,.03];v1.set(L?.02:.03,L?a[0]-.02:-.035,L?a[1]:-.01).applyQuaternion(q1);p.ikA.push([3,[x+v1.x,y+v1.y,z+v1.z]])}}}
export function boca(p,out){if(!p.armaM)return out.set(p.x+Math.sin(p.h)*.6,(p.y||0)+1.45,p.z+Math.cos(p.h)*.6);p.o.updateMatrixWorld(true);return out.set(0,p.armaD.b[0],p.armaD.b[1]).applyMatrix4(p.armaM.matrixWorld)}
/* ---------- */
export function crearCombate(X){const{J,G,E,cam,gente,polis,autos,FX,chocar,suelo,movil}=X;G.armas=G.armas||{};
  const est={ap:0,quiere:0,cad:0,rec:0,tiro:0,fuego:0,gat:false,sueltaGat:true,mira:false,blanco:null,caliente:0,ultimo:-99};
  // destello y trazos
  const fl=[];for(let i=0;i<4;i++){const m=new T.Mesh(new T.OctahedronGeometry(.09,0),new T.MeshBasicMaterial({color:new T.Color(9,6,2.4),transparent:true,opacity:.9,depthWrite:false}));m.visible=false;E.add(m);fl.push({m,t:0})}
  const NT=14,gT=new T.BufferGeometry(),aT=new Float32Array(NT*6);gT.setAttribute('position',new T.BufferAttribute(aT,3));const tr=new T.LineSegments(gT,new T.LineBasicMaterial({color:new T.Color(4,3.2,1.8),transparent:true,opacity:.55}));tr.frustumCulled=false;E.add(tr);const TT=Array.from({length:NT},()=>0);let iT=0,iF=0;
  const trazo=(a,b)=>{const o=iT*6;aT.set([a.x,a.y,a.z,b.x,b.y,b.z],o);TT[iT]=.05;iT=(iT+1)%NT;gT.attributes.position.needsUpdate=true};
  const destello=a=>{const f=fl[iF++%4];f.m.position.copy(a);f.m.scale.set(1+az(),1+az(),1+az());f.m.rotation.set(az()*3,az()*3,0);f.m.visible=true;f.t=.045};
  /* sonido de disparo: chasquido, golpe grave y cola */
  let ruido=null;function pum(id,d=0){const C=X.AC();if(!C||!X.sonar())return;if(!ruido){ruido=C.createBuffer(1,C.sampleRate*1.2,C.sampleRate);const a=ruido.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=az()*2-1}
    const t=C.currentTime+Math.min(.25,d/340),k=ARMAS[id].k,vo=.8/(1+d*.05),sal=C.createGain();sal.gain.value=vo;sal.connect(C.destination);const n=(tipo,fr,q,g,du,ta=1)=>{const s=C.createBufferSource(),f=C.createBiquadFilter(),e=C.createGain();s.buffer=ruido;s.playbackRate.value=ta;f.type=tipo;f.frequency.setValueAtTime(fr,t);f.Q.value=q;e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0004,t+du);s.connect(f).connect(e).connect(sal);s.start(t,az()*.4,du+.05)};
    if(d<45)n('highpass',2600,.5,.55,.035);n('lowpass',1500/(1+d*.012),.7,.95,.11*k);n('lowpass',420,.8,.55,.55*k,.6);const o=C.createOscillator(),e=C.createGain();o.frequency.setValueAtTime(170/k,t);o.frequency.exponentialRampToValueAtTime(45,t+.09);e.gain.setValueAtTime(.7,t);e.gain.exponentialRampToValueAtTime(.0004,t+.13*k);o.connect(e).connect(sal);o.start(t);o.stop(t+.2*k)}
  const clic=()=>X.sonido('puerta');
  /* rayo contra gente, carros, edificios y suelo */
  function rayo(o,d,alc,yo){let t=alc,q=null,tipo=null;const persona=p=>{if(p===yo||p.caido||p===J&&J.veh)return;const a=d.x*d.x+d.z*d.z;if(a<1e-6)return;const u=((p.x-o.x)*d.x+(p.z-o.z)*d.z)/a;if(u<.3||u>t)return;const dx=o.x+d.x*u-p.x,dz=o.z+d.z*u-p.z,y=o.y+d.y*u-(p.y??suelo(p.x,p.z)),r=y>1.42?.17:.30;if(dx*dx+dz*dz<r*r&&y>-.05&&y<1.86){t=u-.25;q=p;tipo=y>1.48?'cabeza':'cuerpo'}};
    for(const p of gente)persona(p);for(const p of polis)persona(p);if(yo!==J&&!J.veh)persona(J);
    for(const c of autos){if(c===J.veh&&yo===J)continue;const s=Math.sin(c.h),k=Math.cos(c.h),rx=o.x-c.x,rz=o.z-c.z,ox=rx*k-rz*s,oz=rx*s+rz*k,ex=d.x*k-d.z*s,ez=d.x*s+d.z*k,oy=o.y-c.y,B=[[ox,ex,c.q.w/2],[oz,ez,c.q.l/2]];let a=0,b=t,ok=true;for(const[p,v,h]of B){if(Math.abs(v)<1e-6){if(Math.abs(p)>h)ok=false;continue}let m=(-h-p)/v,n=(h-p)/v;if(m>n)[m,n]=[n,m];a=Math.max(a,m);b=Math.min(b,n)}if(!ok||a>b||a<.05)continue;const y=oy+d.y*a,H=c.q.l>6?2.9:c.t==='moto'?1.1:1.45;if(y<.1||y>H)continue;t=a;q=c;tipo='carro'}
    for(let u=.4;u<t;u+=u<25?.45:.9){const x=o.x+d.x*u,y=o.y+d.y*u,z=o.z+d.z*u;if(y<suelo(x,z)+.04){t=u;q=null;tipo='suelo';break}if(chocar(x,z,.04,y,1)){t=u;q=null;tipo='muro';break}}
    return{t,q,tipo}}
  function herir(p,da,d,cab,mio){const y=polis.includes(p);p.hp=(p.hp??(y?110:100))-da*(cab?2.6:1);p.mi=14;for(let i=0;i<5;i++)FX.sangre(p.x,(p.y||0)+(cab?1.62:1.2),p.z,d);if(p.hp<=0&&!p.caido){p.lanzar(d.x*2.4,d.z*2.4,4);p.caido=55;p.muerta=1;if(p.armaM)empuna(p,null,0,0);if(mio){X.crimen(y?4.5:2.6,y?'Mataste a un policía':'Hay un muerto en la calle');if(!y){const m=Math.round(5+az()*40)*1000;X.ganar(m);X.avisar('+'+X.cop(m),'Se le cayó la billetera')}}}else if(mio)X.crimen(y?2.2:1.2,y?'Le disparaste a un policía':'Le disparaste a alguien')}
  function impacto(o,d,r,da,mio){const x=o.x+d.x*r.t,y=o.y+d.y*r.t,z=o.z+d.z*r.t;if(r.tipo==='cuerpo'||r.tipo==='cabeza'){if(r.q===J)dolor(da,d);else herir(r.q,da,d,r.tipo==='cabeza',mio)}
    else if(r.tipo==='carro'){for(let i=0;i<4;i++)FX.chispa(x,y,z,3);r.q.hp-=da*.32;if(mio&&r.q!==J.veh){if(r.q.t==='patrulla')X.crimen(1.2,'Le disparaste a una patrulla');else if(r.q.modo==='malla'||r.q.modo==='via')r.q.quieto=0}}
    else if(r.tipo){FX.chispa(x,y,z,2.4);for(let i=0;i<3;i++)FX.polvo?.(x,y,z)}return v2.set(x,y,z)}
  let rojo=0;function dolor(da){if(J.veh){J.vida-=da*.35;J.veh.hp-=da*.2}else J.vida-=da;rojo=Math.min(1,rojo+.45)}
  const asusta=(x,z,R)=>{let n=0;for(const p of gente)if(!p.caido&&Math.hypot(p.x-x,p.z-z)<R){p.mi=Math.max(p.mi||0,10);p.parada=null;n++}return n};
  const act=()=>G.armas[G.arma]?G.arma:null;
  function cambiar(id){if(id===undefined){const L=[null,...Object.keys(ARMAS).filter(k=>G.armas[k])],i=L.indexOf(act());id=L[(i+1)%L.length]}if(id&&!G.armas[id])return;G.arma=id;est.rec=0;est.cad=.25;clic();pinta()}
  function recargar(){const id=act();if(!id||est.rec>0)return;const a=G.armas[id],A=ARMAS[id];if(a.c>=A.car||a.r<=0)return;est.rec=A.rec;clic();setTimeout(clic,A.rec*700)}
  function disparar(){const id=act();if(!id||est.cad>0||est.rec>0||J.caido||J.entra)return;const A=ARMAS[id],a=G.armas[id];if(J.veh&&A.larga)return;if(a.c<=0){if(a.r>0)recargar();else{clic();est.cad=.4}return}
    if(est.ap<.75&&!J.veh)return;a.c--;est.cad=A.cad;est.tiro=1;est.caliente=6;const o=cam.position.clone(),d=new T.Vector3();cam.getWorldDirection(d);
    if(est.blanco){const p=est.blanco;d.set(p.x-o.x,(p.y||0)+1.22-o.y,p.z-o.z).normalize()}
    // el rayo parte a la altura del cuerpo para no pegarle a lo que queda entre la cámara y el muñeco
    const at=Math.max(0,(J.x-o.x)*d.x+(J.z-o.z)*d.z);o.addScaledVector(d,at+.2);const b=J.veh?new T.Vector3(J.x,(J.y||0)+1.2,J.z):boca(J,new T.Vector3());destello(b);pum(id);
    for(let k=0;k<(A.per||1);k++){const e=d.clone(),s=A.disp*(est.mira||est.blanco?.6:1)*(1+J.v*.25);e.x+=(az()-.5)*2*s;e.y+=(az()-.5)*2*s;e.z+=(az()-.5)*2*s;e.normalize();const r=rayo(o,e,A.alc,J);trazo(b,impacto(o,e,r,A.dano,true))}
    X.patea(A.larga?.02:.011,(az()-.5)*.012);const n=asusta(J.x,J.z,45);if(n&&az()<.5)X.gritar('susto',30);if((n||polis.length)&&performance.now()-est.ultimo>2500){est.ultimo=performance.now();X.crimen(.7,'Disparaste en plena calle')}pinta()}
  /* ayuda de puntería para el celular */
  function busca(){est.blanco=null;if(!movil||!act()||!est.gat&&!est.mira)return;let m=48;const d=new T.Vector3();cam.getWorldDirection(d);const h=Math.atan2(d.x,d.z);for(const p of[...polis,...gente]){if(p.caido)continue;const D=dis(p,J);if(D>45)continue;const a=Math.abs(Math.atan2(Math.sin(Math.atan2(p.x-J.x,p.z-J.z)-h),Math.cos(Math.atan2(p.x-J.x,p.z-J.z)-h)));if(a>.42)continue;const s=D*(1+a*3)*(polis.includes(p)?.45:1);if(s<m&&ve(J,p)){m=s;est.blanco=p}}}
  function ve(a,b){const D=dis(a,b),n=Math.ceil(D/1.1),ya=(a.y??suelo(a.x,a.z))+1.4,yb=(b.y??suelo(b.x,b.z))+1.3;for(let i=1;i<n;i++){const t=i/n;if(chocar(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.04,ya+(yb-ya)*t,1))return false}return true}
  /* policía a pie: se cubre a distancia, apunta y dispara si hay dos estrellas o más */
  function agente(p,dt,ne){const D=dis(p,J.veh||J),ar=ne>=2;p.tv=(p.tv??az())-dt;if(p.tv<0){p.tv=.35+az()*.3;p.ojo=ve(p,J.veh||J)}const quiere=ar&&p.ojo&&D<42&&!J.dentro;p.apu=(p.apu||0)+((quiere?1:0)-(p.apu||0))*Math.min(1,dt*7);if(ar||p.armaM)empuna(p,'pistola',p.apu,Math.atan2(((J.veh?J.veh.y:J.y??0)+1.2)-((p.y??0)+1.4),D),p.rt=(p.rt||0)*Math.max(0,1-dt*12));
    p.tt=(p.tt??.8+az())-dt;if(quiere&&p.apu>.9&&p.tt<0){p.tt=(ne>=4?.32:.55)+az()*.75;p.rt=1;const b=boca(p,new T.Vector3());destello(b);pum('pistola',D);const mov=J.veh?Math.abs(J.veh.v):J.v,pr=cl(.62-D*.011-(mov>4?.24:mov>1.5?.10:0)-(J.veh?.12:0),.07,.6),o=new T.Vector3(p.x,(p.y??0)+1.45,p.z),t=new T.Vector3((J.veh||J).x,((J.veh?J.veh.y:J.y)??0)+1.15,(J.veh||J).z),e=az()<pr?.08:.9+az();t.x+=(az()-.5)*2*e;t.y+=(az()-.5)*e;t.z+=(az()-.5)*2*e;const d=t.sub(o).normalize(),r=rayo(o,d,60,p);if(J.veh&&r.q===J.veh)dolor(7);trazo(b,impacto(o,d,r,r.q===J?6+ne:12,false));asusta(p.x,p.z,30)}
    return quiere?{parar:D<17,h:Math.atan2((J.veh||J).x-p.x,(J.veh||J).z-p.z)}:null}
  /* interfaz */
  const hud=document.createElement('div');hud.id='arm';$('der').append(hud);const mira=document.createElement('div');mira.id='mira';mira.hidden=true;$('hud').append(mira);const dol=document.createElement('div');dol.id='dol';$('hud').append(dol);
  const st=document.createElement('style');st.textContent=`#arm{font-weight:700;font-size:15px;min-height:20px}#arm b{color:var(--a);font-size:19px}body.tactil #arm{position:absolute;right:106px;top:100px;white-space:nowrap;min-height:0}#mira{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border-radius:50%;border:2px solid #fffbeacc;box-shadow:0 0 0 1px #0006}#mira::after{content:'';position:absolute;left:9px;top:9px;width:4px;height:4px;border-radius:50%;background:#fffbea}#mira.bl{border-color:#ff5a4a}#dol{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,#a0000000 45%,#a80f08cc)}
  #tie{position:fixed;inset:0;z-index:6;background:#0b2a22f2;display:flex;flex-direction:column;align-items:center;overflow:auto;padding:18px;touch-action:pan-y}#tie[hidden]{display:none}#tie .m{width:min(760px,100%);margin:auto}#tie h2{font-size:34px;color:var(--a)}#tie .pl{margin:4px 0 14px;font-weight:700}#tie .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}#tie .c{background:#fffbea;color:#10201b;border-radius:8px;padding:14px;display:flex;flex-direction:column;gap:6px}#tie .c .t{font-size:22px}#tie .c small{font-size:13px}#tie .c button{margin-top:auto}#tie .c button:disabled{background:#cfcab5;color:#5b625c;cursor:default}#tie .ba{height:6px;background:#0002;border-radius:3px}#tie .ba i{display:block;height:100%;background:#dc2f26;border-radius:3px}#tie .ce{margin-top:14px}`;document.head.append(st);
  const tie=document.createElement('section');tie.id='tie';tie.hidden=true;document.body.append(tie);
  function tienda(){X.pausa(true);tie.hidden=false;const G2=G;tie.innerHTML='<div class="m"><h2 class="t">Armería</h2><div class="pl">Tienes '+X.cop(G.plata)+'</div><div class="g"></div><button class="ce s">Salir</button></div>';const g=tie.querySelector('.g');
    for(const id in ARMAS){const A=ARMAS[id],a=G.armas[id],c=document.createElement('div');c.className='c';const pr=a?A.b:A.p;c.innerHTML=`<div class="t">${A.n}</div><small>${a?'Munición: '+(a.c+a.r):A.auto?'Automática':A.per?'De cerca, muy fuerte':'Tiro a tiro'}</small><small>Fuerza</small><div class="ba"><i style="width:${Math.min(100,A.dano*(A.per?5:1)*(A.per?.62:1.9)+14)}%"></i></div><small>Alcance</small><div class="ba"><i style="width:${A.alc/1.45}%"></i></div>`;const b=document.createElement('button');b.textContent=(a?'Munición ':'Comprar ')+X.cop(pr);b.disabled=G.plata<pr;b.onclick=()=>{if(G.plata<pr)return;X.ganar(-pr);if(a)a.r+=A.car*3;else{G.armas[id]={c:A.car,r:A.car*2};G.arma=id}X.sonido('bien');X.guardar();pinta();tienda()};c.append(b);g.append(c)}
    {const c=document.createElement('div');c.className='c';c.innerHTML='<div class="t">Botiquín</div><small>Te deja la salud completa</small>';const b=document.createElement('button');b.textContent='Comprar '+X.cop(30000);b.disabled=G.plata<30000||J.vida>=99;b.onclick=()=>{X.ganar(-30000);J.vida=100;X.sonido('bien');tienda()};c.append(b);g.append(c)}
    tie.querySelector('.ce').onclick=cerrar}
  function cerrar(){tie.hidden=true;X.pausa(false);pinta()}
  function pinta(){const id=act();hud.innerHTML=id?(est.rec>0?ARMAS[id].n+' <b>recargando</b>':ARMAS[id].n+' <b>'+G.armas[id].c+'</b> / '+G.armas[id].r):''}
  pinta();
  return{est,act,cambiar,recargar,tienda,cerrar,abierta:()=>!tie.hidden,agente,rayo,ve,pinta,dolor,
    /* gat: gatillo apretado; mira: apuntando */
    paso(dt,{gat,mira:mi,vivo}){const id=vivo&&!J.vuelo&&!J.caido?act():null;est.gat=gat;est.mira=mi;busca();est.cad-=dt;if(est.caliente>0)est.caliente-=dt;if(est.rec>0&&(est.rec-=dt)<=0){const a=G.armas[act()];if(a){const n=Math.min(ARMAS[act()].car-a.c,a.r);a.c+=n;a.r-=n}pinta()}
      const q=id&&!J.veh&&!J.entra&&est.rec<=0&&(mi||gat||est.caliente>5.2)?1:0;est.quiere=q;est.ap+=(q-est.ap)*Math.min(1,dt*(q?11:6));est.tiro*=Math.max(0,1-dt*13);
      if(J.veh||!id)empuna(J,null,0,0);else{const d=v1.copy(cam.position);cam.getWorldDirection(d);let inc=Math.asin(cl(d.y,-1,1));if(est.blanco)inc=Math.atan2((est.blanco.y||0)-(J.y||0)-.2,dis(est.blanco,J));empuna(J,id,est.ap,inc+est.tiro*.05,est.tiro)}
      if(gat&&id&&(ARMAS[id].auto||est.sueltaGat)){const n=G.armas[id].c;disparar();if(G.armas[id].c<n||G.armas[id].c<=0)est.sueltaGat=false}if(!gat)est.sueltaGat=true;if(movil&&gat&&est.cad<-.12)est.sueltaGat=true;
      for(const f of fl)if(f.t>0&&(f.t-=dt)<=0)f.m.visible=false;let v=false;for(let i=0;i<NT;i++)if(TT[i]>0){if((TT[i]-=dt)<=0){aT.fill(0,i*6,i*6+6);gT.attributes.position.needsUpdate=true}else v=true}tr.visible=v;
      rojo*=Math.max(0,1-dt*1.6);dol.style.opacity=Math.max(rojo,J.vida<30?.35:0).toFixed(2);mira.hidden=!(id&&(q||J.veh&&!ARMAS[id].larga)||est.blanco);mira.classList.toggle('bl',!!est.blanco)}}}
