// Partículas y cuerpos rígidos (piezas que saltan en los choques)
import * as T from 'three';
import {Geo,col,matV} from './grafica.js';
import {piso,chocar} from './mundo.js';
const az=Math.random;
export function crearEfectos(E,movil){const n=movil?260:900,P=new Float32Array(n*3),C=new Float32Array(n*4),S=new Float32Array(n),L=Array.from({length:n},()=>({v:0}));let w=0;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('co',new T.BufferAttribute(C,4));g.setAttribute('ta',new T.BufferAttribute(S,1));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{al:{value:600}},vertexShader:'attribute vec4 co;attribute float ta;uniform float al;varying vec4 c;void main(){c=co;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(ta*al/-p.z,420.);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec4 c;void main(){vec2 p=gl_PointCoord-.5;float d=1.-smoothstep(.12,.5,length(p));if(c.a*d<.004)discard;gl_FragColor=vec4(c.rgb,c.a*d);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const O=new T.Points(g,m);O.frustumCulled=false;O.renderOrder=5;E.add(O);
  const X={O,emitir(x,y,z,o){const p=L[w];Object.assign(p,{x,y,z,vx:0,vy:0,vz:0,v:1,vida:1,t0:.3,t1:1,r:.5,g:.5,b:.5,a:.5,gr:0,fr:.5},o);p.V=p.vida;w=(w+1)%n},
    humo(x,y,z,k=1,osc=.08){X.emitir(x,y,z,{vx:(az()-.5)*.7,vy:1.1+az(),vz:(az()-.5)*.7,vida:1.6+az()*1.4,t0:.35*k,t1:2.2*k,r:osc,g:osc,b:osc*1.05,a:.42})},
    vapor(x,y,z){X.emitir(x,y,z,{vx:.25+(az()-.5)*.3,vy:.9+az()*.6,vz:(az()-.5)*.3,vida:2.4+az()*1.5,t0:.3,t1:2.3,r:.62,g:.64,b:.67,a:.13})},
    polvo(x,y,z,k=1){X.emitir(x,y,z,{vx:(az()-.5)*2,vy:.5+az(),vz:(az()-.5)*2,vida:.9+az()*.7,t0:.4*k,t1:2.1*k,r:.36,g:.30,b:.22,a:.28})},
    agua(x,y,z,vx,vz){X.emitir(x,y,z,{vx:vx+(az()-.5)*1.5,vy:1.4+az()*2,vz:vz+(az()-.5)*1.5,vida:.5+az()*.3,t0:.16,t1:.7,r:.5,g:.54,b:.6,a:.22,gr:-9})},
    chispa(x,y,z,k=6){X.emitir(x,y,z,{vx:(az()-.5)*k*2,vy:az()*k,vz:(az()-.5)*k*2,vida:.35+az()*.4,t0:.07,t1:.03,r:9,g:4.5,b:1,a:1,gr:-9.8,fr:.1})},
    sangre(x,y,z,d){X.emitir(x,y,z,{vx:d.x*2+(az()-.5)*1.6,vy:.6+az()*1.4,vz:d.z*2+(az()-.5)*1.6,vida:.35+az()*.3,t0:.06,t1:.16,r:.28,g:.01,b:.01,a:.85,gr:-8,fr:.4})},
    polvo(x,y,z){X.emitir(x,y,z,{vx:(az()-.5)*.8,vy:.3+az()*.6,vz:(az()-.5)*.8,vida:.5+az()*.4,t0:.08,t1:.45,r:.42,g:.40,b:.36,a:.35})},
    fuego(x,y,z,k=1){X.emitir(x,y,z,{vx:(az()-.5)*.9,vy:1.5+az()*2,vz:(az()-.5)*.9,vida:.45+az()*.45,t0:.75*k,t1:.2*k,r:6,g:1.9+az(),b:.25,a:.55})}};
  /* cuerpos rígidos */
  const N=movil?40:110,ge=new Geo();ge.caja(0,-.5,0,1,1,1,col(1,1,1,8));const D=new T.InstancedMesh(ge.fin(),matV,N);D.instanceColor=new T.InstancedBufferAttribute(new Float32Array(N*3),3);D.frustumCulled=false;D.castShadow=true;E.add(D);const Z=[];const M4=new T.Matrix4(),q=new T.Quaternion(),dq=new T.Quaternion(),e=new T.Vector3(),es=new T.Vector3(),ps=new T.Vector3();
  X.pieza=(x,y,z,vx,vy,vz,tam,c,vida=16)=>{if(Z.length>=N)Z.shift();Z.push({x,y,z,vx,vy,vz,t:tam,c,vida,q:new T.Quaternion().setFromEuler(new T.Euler(az()*6,az()*6,az()*6)),wx:(az()-.5)*14,wy:(az()-.5)*10,wz:(az()-.5)*14});return Z[Z.length-1]};X.piezas=Z;
  X.paso=(dt,x0,y0,z0)=>{O.position.set(x0,y0,z0);for(let i=0;i<n;i++){const p=L[i];if(!p.v){S[i]=0;C[i*4+3]=0;continue}p.vida-=dt;if(p.vida<=0){p.v=0;S[i]=0;C[i*4+3]=0;continue}const f=1-p.fr*dt;p.vx*=f;p.vz*=f;p.vy+=p.gr*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const u=1-p.vida/p.V;P[i*3]=p.x-x0;P[i*3+1]=p.y-y0;P[i*3+2]=p.z-z0;S[i]=p.t0+(p.t1-p.t0)*u;C[i*4]=p.r;C[i*4+1]=p.g;C[i*4+2]=p.b;C[i*4+3]=p.a*Math.min(1,(1-u)*1.6)*Math.min(1,u*9+.15)}
    g.attributes.position.needsUpdate=g.attributes.co.needsUpdate=g.attributes.ta.needsUpdate=true;
    D.position.set(x0,y0,z0);const A=D.instanceMatrix.array,K=D.instanceColor.array;for(let i=Z.length;i--;){const b=Z[i];b.vida-=dt;if(b.vida<=0){Z.splice(i,1);continue}}
    for(let i=0;i<Z.length;i++){const b=Z[i];if(!b.q0){b.vy-=9.81*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;e.set(b.wx,b.wy,b.wz);const w=e.length();if(w>.01){dq.setFromAxisAngle(e.multiplyScalar(1/w),w*dt);b.q.premultiply(dq)}
        // apoyo: la esquina más baja de la caja define el contacto
        ps.set(0,1,0).applyQuaternion(q.copy(b.q).invert());const al=(Math.abs(ps.x)*b.t[0]+Math.abs(ps.y)*b.t[1]+Math.abs(ps.z)*b.t[2])/2,s=piso(b.x,b.z,b.y)+.1+al;if(b.y<s){b.y=s;if(b.vy<0){b.vy=-b.vy*.32;if(b.vy<.5)b.vy=0}const fr=Math.max(0,1-dt*5);b.vx*=fr;b.vz*=fr;const gi=Math.max(0,1-dt*(b.vy?2:7));b.wx=b.wx*gi+b.vz*.4*(1-gi);b.wy*=gi;b.wz=b.wz*gi-b.vx*.4*(1-gi);
          if(!b.vy){const m=[b.t[0],b.t[1],b.t[2]],k=m.indexOf(Math.min(...m)),ej=es.set(+(k===0),+(k===1),+(k===2)).applyQuaternion(b.q);if(ej.y<0)ej.negate();const fal=e.crossVectors(ej,ps.set(0,1,0)),se=fal.length();if(se>.02&&ej.y<.9995){dq.setFromAxisAngle(fal.multiplyScalar(1/se),Math.min(Math.asin(Math.min(1,se)),dt*3.6));b.q.premultiply(dq)}else if(Math.abs(b.vx)+Math.abs(b.vz)<.08)b.q0=1}}
        const c=chocar(b.x,b.z,.12,b.y);if(c&&!c.o?.r){b.x=c.x;b.z=c.z;const vn=b.vx*c.nx+b.vz*c.nz;if(vn<0){b.vx-=c.nx*vn*1.35;b.vz-=c.nz*vn*1.35}}}
      M4.compose(ps.set(b.x-x0,b.y-y0,b.z-z0),b.q,es.set(...b.t).multiplyScalar(Math.min(1,b.vida)));M4.toArray(A,i*16);K[i*3]=b.c[0];K[i*3+1]=b.c[1];K[i*3+2]=b.c[2]}
    D.count=Z.length;D.instanceMatrix.needsUpdate=D.instanceColor.needsUpdate=true};
  return X}
