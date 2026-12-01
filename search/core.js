// TH-pentagon geometry + heptiamond torus solver
const S3=Math.sqrt(3);
const CANON=[[0,0],[1,0],[1.5,S3/2],[0.5,S3/2],[0,1/S3]]; // A B C D E
const P=(i,j)=>[i+j/2,j*S3/2];
// map canonical pentagon so that A->a, D->d, optionally reflected (E on right of a->d)
function pent(a,d,refl){
  // canonical A=(0,0), D=(.5,S3/2): unit vector at 60deg
  const dx=d[0]-a[0],dy=d[1]-a[1];
  return CANON.map(([x,y])=>{
    if(refl){ // reflect canonical across line AD first
      const c=0.5,s=S3/2; const dot=x*c+y*s; const px=2*dot*c-x, py=2*dot*s-y; x=px;y=py;
    }
    // rotate so canonical AD dir (60deg) -> (dx,dy)
    const c=0.5,s=S3/2; // rot by -60 then by angle of d-a
    const rx=x*c+y*s, ry=-x*s+y*c;
    return [a[0]+rx*dx-ry*dy, a[1]+rx*dy+ry*dx];
  });
}
function inPoly(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];
  if((a[1]>p[1])!=(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
// variants: orient 0=up,1=down ; lean bits for 3 sides
function buildVariants(){
  const out=[];
  for(let o=0;o<2;o++)for(let m=0;m<8;m++){
    const V=o==0?[P(0,0),P(1,0),P(0,1)]:[P(1,1),P(0,1),P(1,0)];
    const pents=[];
    for(let k=0;k<3;k++){
      const a=V[k],b=V[(k+1)%3]; const r=(m>>k)&1;
      pents.push(r?pent(b,a,true):pent(a,b,false));
    }
    const cells=[];
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let t=0;t<2;t++){
      const p0=P(i,j);const f=(t+1)/3;const c=[p0[0]+f*1.5,p0[1]+f*S3/2];
      if(pents.some(q=>inPoly(c,q)))cells.push([i,j,t]);
    }
    out.push({o,m,pents,cells});
  }
  return out;
}
const VARS=buildVariants();
// torus lattice HNF: (a,0),(b,d)
function makeTorus(a,b,d){
  const n=a*d*2;
  const idx=(i,j,t)=>{const q=Math.floor(j/d);j-=q*d;i-=q*b;i=((i%a)+a)%a;return (i+j*a)*2+t;};
  return {a,b,d,n,idx};
}
function solve(T,opts={}){
  const allowed=opts.allowed||VARS.map((_,i)=>i);
  const rnd=opts.rnd||Math.random; const maxNodes=opts.maxNodes||2e5;
  // placements
  const pl=[];const byCell=Array.from({length:T.n},()=>[]);
  for(let j=0;j<T.d;j++)for(let i=0;i<T.a;i++)for(const v of allowed){
    const cs=VARS[v].cells.map(([ci,cj,t])=>T.idx(i+ci,j+cj,t));
    if(new Set(cs).size<7)continue;
    const id=pl.length;pl.push({i,j,v,cs});cs.forEach(c=>byCell[c].push(id));
  }
  if(opts.shuffle)byCell.forEach(l=>{for(let k=l.length-1;k>0;k--){const r=Math.floor(rnd()*(k+1));[l[k],l[r]]=[l[r],l[k]];}});
  const cov=new Uint8Array(T.n);const sol=[];let nodes=0;const results=[];
  const fits=p=>{for(const c of pl[p].cs)if(cov[c])return false;return true;};
  function rec(left){
    if(left==0){results.push(sol.map(p=>({i:pl[p].i,j:pl[p].j,v:pl[p].v})));return !opts.all;}
    if(++nodes>maxNodes)return true;
    let best=-1,bc=1e9;
    for(let c=0;c<T.n;c++)if(!cov[c]){let k=0;for(const p of byCell[c])if(fits(p))k++;if(k<bc){bc=k;best=c;if(k<=1)break;}}
    if(bc==0)return false;
    for(const p of byCell[best])if(fits(p)){
      for(const c of pl[p].cs)cov[c]=1;sol.push(p);
      if(rec(left-7))return true;
      sol.pop();for(const c of pl[p].cs)cov[c]=0;
    }
    return false;
  }
  rec(T.n);
  return opts.all?results:(results[0]||null);
}
module.exports={VARS,makeTorus,solve,P,pent,CANON,S3};
