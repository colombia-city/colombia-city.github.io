// Motor, llantas, choques y pasos con sonidos grabados (Kenney, CC0). Los lazos traen .3 s repetidos en cada punta para que no se note el corte.
const cl=(x,a,b)=>x<a?a:x>b?b:x,az=Math.random,CAMBIOS=[0,.16,.33,.52,.74,1.02];
export function crearMotores(C){
  const B={},DU={motor:7.85,moto:7.8609,derrape:3.3571},sal=C.createDynamicsCompressor();sal.threshold.value=-14;sal.connect(C.destination);let L=null,alCargar=null,rpm=.5,mar=1,tq=0,vA=0,carga=0;
  const trae=n=>fetch('./son/'+n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(x=>C.decodeAudioData(x)).then(b=>B[n]=b).catch(()=>{});
  const lazo=(n,des)=>{const s=C.createBufferSource(),g=C.createGain();s.buffer=B[n];s.loop=true;s.loopStart=.3;s.loopEnd=.3+DU[n];g.gain.value=0;s.connect(g).connect(des);s.start(0,.3+az()*DU[n]);return{s,g}};
  Promise.all(['motor','moto','derrape','choque','pasos'].map(trae)).then(()=>{const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=6000;f.connect(sal);L={f};for(const n of['motor','moto'])if(B[n])L[n]=lazo(n,f);if(B.derrape)L.derrape=lazo('derrape',sal);if(B.motor)alCargar?.(B.motor,DU.motor)});
  return{listo:()=>!!L,rpm:()=>rpm,marcha:()=>mar,alCargar(f){alCargar=f;if(L&&B.motor)f(B.motor,DU.motor)},
    /* v: vehículo o null; ac: pedal -1..1; mano: freno de mano */
    paso(dt,v,ac,mano,{on,pp}){if(!L||dt<=0)return;const t=C.currentTime,S=(p,x,k=.06)=>p.setTargetAtTime(x,t,k),viva=v&&v.hp>0&&on&&v.t!=='bici'&&v.t!=='patineta';
      if(!viva){for(const n of['motor','moto','derrape'])if(L[n])S(L[n].g.gain,0,.08);rpm=.5;mar=1;return}
      const mo=v.t==='moto',gr=/bus|camion/.test(v.t),a=Math.abs(v.v),m=a/v.q.vm;tq-=dt;if(tq<0){if(mar<5&&m>CAMBIOS[mar]*.98){mar++;tq=.28}else if(mar>1&&m<CAMBIOS[mar-1]*.82){mar--;tq=.2}}
      const x=cl(m/CAMBIOS[mar],0,1.1),pisa=v.v>=-.5?Math.max(0,ac):Math.max(0,-ac),me=.56+(mar===1?x*1.0:.34+x*.72)+pisa*(a<1.5?.35:.06);rpm+=(me-rpm)*Math.min(1,dt*(tq>0?5:9));carga+=(pisa-carga)*Math.min(1,dt*7);
      const n=mo?'moto':'motor',o=mo?'motor':'moto';if(L[o])S(L[o].g.gain,0,.05);if(L[n]){S(L[n].s.playbackRate,rpm*(mo?1.12:gr?.60:v.t==='lujo'?1.32:v.t==='electrico'?.001:v.t==='cuatro'?1.08:.94),.04);S(L[n].g.gain,(.20+carga*.24+m*.10)*(tq>0?.6:1)*(gr?1.15:1),.05)}
      S(L.f.frequency,(pp&&!mo?900:2600)+carga*(pp&&!mo?900:4200)+m*1500,.08);
      const fr=(vA-a)/dt;vA=a;let d=0;if(a>5)d=cl((Math.abs(v.lat||0)-1.3)*.35,0,1)+(mano?.55:0)+(ac*v.v<0&&a>11?.4:0);if(L.derrape){S(L.derrape.g.gain,cl(d,0,1)*.34,.05);S(L.derrape.s.playbackRate,gr?.8:.92+cl(a/40,0,1)*.2,.1)}},
    choque(f){if(!B.choque)return false;const s=C.createBufferSource(),g=C.createGain();s.buffer=B.choque;s.playbackRate.value=1.15-cl(f,0,1)*.4+az()*.1;g.gain.value=cl(.18+f*.7,0,.9);s.connect(g).connect(sal);s.start();return true},
    pisada(corre,pasto,lado,des){if(!B.pasos)return false;const s=C.createBufferSource(),g=C.createGain(),l=C.createBiquadFilter();s.buffer=B.pasos;s.playbackRate.value=(corre?1.08:.96)+az()*.1;l.type='lowpass';l.frequency.value=pasto?900:7000;g.gain.value=(corre?.34:.17)*(pasto?1.3:1);s.connect(l).connect(g).connect(des);s.start(0,Math.floor(az()*Math.floor(B.pasos.duration/.4))*.4+.02,.36);return true}}}
