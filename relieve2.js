// Relieve fino de Bogotá: modelo digital del terreno de IDECA 2025 (CC BY 4.0) a 32 m, y a 4 m en Monserrate y Guadalupe.
const lee=f=>fetch('./'+f).then(r=>r.json()).catch(()=>null);
function dec(s,n,m,q){const b=atob(s),H=new Float32Array(n*m);let p=0;for(let j=0;j<m;j++){let a=0;for(let i=0;i<n;i++){let v=0,k=0,c;do{c=b.charCodeAt(p++);v+=(c&127)*2**k;k+=7}while(c>127);a+=v%2?-(v+1)/2:v/2;H[j*n+i]=a/q}}return H}
const [G,P]=await Promise.all([lee('suelo.json'),lee('parches.json')]);
const S=32,H=G&&dec(G.h,G.nx,G.nz,10);export const parches=(P||[]).map(p=>({...p,H:dec(p.h,p.k,p.k,20),x1:p.x0+(p.k-1)*4,z1:p.z0+(p.k-1)*4}));
const K=.4579**2+.889**2,cl=(x,a,b)=>x<a?a:x>b?b:x;
/* [altura, peso] */
export function fino(x,z){if(!H)return null;const a=(x-G.x0)/S,b=(z-G.z0)/S,i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=G.nx-1||j>=G.nz-1)return null;const n=(-z/110574-.0790797)*110585,e=(x/110980-.0233152)*110954,u=((-.4579*n+.889*e)/K)/48+400,v=((-.889*n-.4579*e)/K)/48+432,w=cl(Math.min(u,700-u,v,1055-v)*48/900,0,1);if(w<=0)return null;const k=j*G.nx+i,f=a-i,g=b-j,h=(H[k]*(1-f)+H[k+1]*f)*(1-g)+(H[k+G.nx]*(1-f)+H[k+G.nx+1]*f)*g;return[h,w*w*(3-2*w)]}
export function parche(x,z){for(const p of parches){if(x<=p.x0||x>=p.x1||z<=p.z0||z>=p.z1)continue;const a=(x-p.x0)/4,b=(z-p.z0)/4,i=Math.min(p.k-2,Math.floor(a)),j=Math.min(p.k-2,Math.floor(b)),f=a-i,g=b-j,k=j*p.k+i,A=p.H;const h=f+g<1?A[k]+(A[k+1]-A[k])*f+(A[k+p.k]-A[k])*g:A[k+p.k+1]+(A[k+p.k]-A[k+p.k+1])*(1-f)+(A[k+1]-A[k+p.k+1])*(1-g);return[h,cl(Math.min(x-p.x0,p.x1-x,z-p.z0,p.z1-z)/14,0,1)]}return null}
export const hondo=(x,z)=>{for(const p of parches)if(x>p.x0+18&&x<p.x1-18&&z>p.z0+18&&z<p.z1-18)return 16;return 0};
