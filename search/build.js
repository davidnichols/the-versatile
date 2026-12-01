const {VARS,CANON,S3}=require('./core.js');
const d=JSON.parse(require('fs').readFileSync('tilings28.json'));
const all=[];for(const n of [7,14,21,28])for(const t of d[n])all.push({l:t.lat,p:t.s.map(p=>[p.i,p.j,p.v])});
const wind=t=>{const ms=new Set(t.p.map(p=>p[2]%8));return ms.size==1&&(ms.has(0)||ms.has(7));};
all.forEach((t,i)=>{if(wind(t))console.error('windmill-only idx',i,'n',t.l[0]*t.l[2],'pieces',t.p.length);});
console.error(all.length);
require('fs').writeFileSync('data.json',JSON.stringify(all));
// type-1 check
function inPoly(p,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];
  if((a[1]>p[1])!=(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
const [A,B,C,D,E]=CANON;const P2=CANON.map(([x,y])=>[B[0]+C[0]-x,B[1]+C[1]-y]);
const t1=[A[0]-D[0],A[1]-D[1]],t2=[P2[3][0]-E[0],P2[3][1]-E[1]];
let bad=0;for(let k=0;k<20000;k++){const p=[Math.random()*6-3,Math.random()*6-3];let c=0;
 for(let m=-8;m<=8;m++)for(let n=-8;n<=8;n++)for(const q of [CANON,P2]){if(inPoly([p[0]-m*t1[0]-n*t2[0],p[1]-m*t1[1]-n*t2[1]],q))c++;}
 if(c!=1)bad++;}
console.error('type1 bad',bad);
