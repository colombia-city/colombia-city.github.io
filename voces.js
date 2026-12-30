// Voces grabadas (voz/*.mp3, índice en voz/voces.json) con subtítulo. Nada de la voz del navegador.
const $=i=>document.getElementById(i),az=Math.random,de=a=>a[Math.floor(az()*a.length)];
export const est={si:true,ac:null,ult:null};
let L=null,hasta=0,prio=0,tS,son=null;const B=new Map(),usadas=[];
const lista=fetch('./voz/voces.json').then(r=>r.ok?r.json():[]).then(d=>L=d).catch(()=>L=[]);
const pista=a=>{let b=B.get(a);if(!b){b=fetch('./voz/'+a+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(x=>est.ac.decodeAudioData(x)).catch(()=>{B.delete(a);return null});B.set(a,b);if(B.size>8)for(const k of B.keys())if(k!==a&&k.startsWith('tm')){B.delete(k);break}}return b};
export const preparar=()=>lista.then(()=>{for(const a of new Set(L.filter(v=>v.g!=='tm').map(v=>v.a)))pista(a)});
/* g: grupo; o: {d distancia, p prioridad, m mujer, q estación, quien rótulo, alt altavoz, sigue frase que va pegada} */
export function decir(g,{d=0,p=1,m,q,quien,alt=false,sigue}={}){const ya=performance.now();if(!est.si||!est.ac||!L||d>32||ya<hasta&&p<=prio)return false;
  let O=L.filter(v=>v.g===g&&(q?v.q===q:v.q[0]!=='_')&&(m===undefined||g==='tm'||v.s===(m?'m':'h')));if(!O.length)return false;const f=O.filter(v=>!usadas.includes(v));const v=de(f.length?f:O);usadas.push(v);if(usadas.length>14)usadas.shift();
  const S=sigue?L.find(e=>e.g===g&&e.q===sigue):null,ri=g==='tm'?1:.96+az()*.08,dur=(v.d+(S?S.d+.25:0))/ri*1000;prio=p;hasta=ya+dur+500;est.ult=v;
  const e=$('voz');if(e){e.textContent='';const b=document.createElement('b');b.textContent=(quien||(g==='tm'?'TransMilenio':v.q))+': ';e.append(b,v.t+(S?' '+S.t:''));e.hidden=false;clearTimeout(tS);tS=setTimeout(()=>e.hidden=true,dur+900)}
  parar();const mio=son={n:[]};Promise.all([pista(v.a),S?pista(S.a):null]).then(([x,y])=>{const A=est.ac;if(son!==mio||!x||!est.si)return;
    const s=A.createGain(),l=A.createBiquadFilter();l.type='lowpass';l.frequency.value=alt?3600:Math.max(1800,15000/(1+d/7));let c=s;s.gain.value=Math.max(.05,1/(1+Math.max(0,d-1.5)*.16))*(alt?.75:.95);
    if(alt){const h=A.createBiquadFilter(),r=A.createDelay(.3),k=A.createGain();h.type='highpass';h.frequency.value=420;r.delayTime.value=.085;k.gain.value=.22;c.connect(h);c=h;h.connect(r).connect(k).connect(l);mio.n.push(h,r,k)}
    c.connect(l);l.connect(A.destination);const t=A.currentTime+.02,pon=(b,w,en)=>{const n=A.createBufferSource();n.buffer=b;n.playbackRate.value=ri;n.connect(s);n.start(en,Math.max(0,w.i-.03),w.d+.12);mio.n.push(n);return n};
    const a=pon(x,v,t);const z=S&&y?pon(y,S,t+v.d+.25):a;z.onended=()=>{s.disconnect();l.disconnect();if(son===mio){son=null;hasta=Math.min(hasta,performance.now()+400)}}});return true}
const parar=()=>{if(son)for(const n of son.n)try{n.stop?.()}catch{}son=null};
export const callar=()=>{parar();hasta=0;const e=$('voz');if(e)e.hidden=true};
