const {VARS,makeTorus,solve,P,S3}=require('./core.js');
function lattices(n){const L=[];for(let a=1;a<=n;a++)if(n%a==0){const d=n/a;for(let b=0;b<a;b++)L.push([a,b,d]);}return L;}
function hnf(v1,v2){ // 2 integer vectors -> [a,b,d]
  let [a1,b1]=v1,[a2,b2]=v2; // reduce on j
  while(b2!=0){const q=Math.floor(b1/b2);[a1,b1,a2,b2]=[a2,b2,a1-q*a2,b1-q*b2];}
  // now (a1,b1) has j=b1=g, (a2,0)
  if(b1<0){a1=-a1;b1=-b1;} const a=Math.abs(a2);const d=b1;const b=((a1%a)+a)%a;return [a,b,d];
}
// 12 grid ops on points (i,j)
const rot=([i,j])=>[-j,i+j]; const ref=([i,j])=>[j,i];
function op(g,p){ if(g>=6)p=ref(p); for(let k=0;k<g%6;k++)p=rot(p); return p;}
const cent=q=>{let x=0,y=0;q.forEach(p=>{x+=p[0];y+=p[1]});return [x/5,y/5];};
const xy=([i,j])=>P(i,j);
// precompute: for (g, variant) -> (di,dj,o',m') : image piece
const VC=VARS.map(v=>v.pents.map(cent));
function toIJ([x,y]){const j=y/(S3/2);return [x-j/2,j];}
const IMG=[];
for(let g=0;g<12;g++){IMG.push(VARS.map((v,vi)=>{
  // transform centroids via grid coords (linear)
  const cs=VC[vi].map(c=>xy(op(g,toIJ(c))));
  // center of piece
  const cc=xy(op(g,toIJ(v.o==0?[0.5,S3/6]:[1,S3/3])));
  for(let w=0;w<16;w++){const o=VARS[w].o;const base=o==0?[0.5,S3/6]:[1,S3/3];
    const sh=toIJ([cc[0]-base[0],cc[1]-base[1]]);const si=Math.round(sh[0]),sj=Math.round(sh[1]);
    if(Math.abs(sh[0]-si)>1e-6||Math.abs(sh[1]-sj)>1e-6)continue;
    const off=xy([si,sj]);
    if(cs.every(c=>VC[w].some(d=>Math.hypot(d[0]+off[0]-c[0],d[1]+off[1]-c[1])<1e-6)))return [si,sj,w];}
  throw 'no image';}));}
function opLinear(g,p){return op(g,p);} // ops are linear on (i,j)
function canon(lat,sol){
  let best=null;
  for(let g=0;g<12;g++){
    const [a,b,d]=hnf(op(g,[lat[0],0]),op(g,[lat[1],lat[2]]));const T=makeTorus(a,b,d);
    const pcs=sol.map(p=>{const [di,dj,w]=IMG[g][p.v];const q=op(g,[p.i,p.j]);return [q[0]+di,q[1]+dj,w];});
    for(let ti=0;ti<a;ti++)for(let tj=0;tj<d;tj++){
      const key=[a,b,d].join(',')+'|'+pcs.map(([i,j,w])=>T.idx(i+ti,j+tj,0)*8+w).sort((x,y)=>x-y).join(',');
      if(best===null||key<best)best=key;}
  }
  return best;
}
function primitive(lat,sol){const [a,b,d]=lat;const T=makeTorus(a,b,d);
  const base=sol.map(p=>T.idx(p.i,p.j,0)*8+p.v).sort((x,y)=>x-y).join(',');
  for(let ti=0;ti<a;ti++)for(let tj=0;tj<d;tj++){if(!ti&&!tj)continue;
    if(sol.map(p=>T.idx(p.i+ti,p.j+tj,0)*8+p.v).sort((x,y)=>x-y).join(',')==base)return false;}
  return true;}
const out={};const maxN=+process.argv[2]||21;
for(let n=7;n<=maxN;n+=7){const seen=new Map();const t=Date.now();
  for(const lat of lattices(n)){const T=makeTorus(...lat);const r=solve(T,{all:true,maxNodes:1e9});
    for(const s of r){if(!primitive(lat,s))continue;const k=canon(lat,s);if(!seen.has(k))seen.set(k,{lat,s});}}
  out[n]=[...seen.values()];console.error(n,seen.size,Date.now()-t,'ms');}
require('fs').writeFileSync('tilings'+maxN+'.json',JSON.stringify(out));
