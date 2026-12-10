
/* Stanford Bunny study: independent primitive reconstruction, no scan vertices used in the constructed mesh. */
const BUNNY_SOURCE="https://github.com/alecjacobson/common-3d-test-models/blob/master/data/stanford-bunny.obj";
const BUNNY_RAW="https://raw.githubusercontent.com/alecjacobson/common-3d-test-models/master/data/stanford-bunny.obj";
function bunnyScan(obj){
 const p=[],f=[];for(const l of obj.split(/\n/)){const a=l.trim().split(/\s+/);if(a[0]==="v")p.push(a.slice(1,4).map(Number));if(a[0]==="f"){const q=a.slice(1).map(x=>Number(x.split("/")[0])-1);for(let i=1;i<q.length-1;i++)f.push([q[0],q[i],q[i+1]])}}
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const a of p)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],a[i]);hi[i]=Math.max(hi[i],a[i])}
 const h=hi[1]-lo[1],c=lo.map((x,i)=>i===1?x:(x+hi[i])/2);return {p:p.map(a=>a.map((x,i)=>(x-c[i])*4/h)),f,dimensions:hi.map((x,i)=>(x-lo[i])/h)};
}
function bunnyText(m,id){return ["MESH "+id+" anatomy",...m.p.map((a,i)=>"POINT "+id+" p"+i+" "+a.map(x=>x.toFixed(6)).join(" ")),...m.f.map(a=>"PLANE "+id+" "+a.map(i=>"p"+i).join(" "))].join("\n")}
const bvadd=(a,b)=>a.map((x,i)=>x+b[i]),bvsub=(a,b)=>a.map((x,i)=>x-b[i]),bvmul=(a,t)=>a.map(x=>x*t),bvdot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),bvcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],bvunit=a=>bvmul(a,1/(Math.hypot(...a)||1));
// Each part is a shape with its own longitudinal axis, width and depth.
function bunnyEll(c,r,axis=[0,1,0]){const y=bvunit(axis),x=bvunit(bvcross(Math.abs(y[2])>.94?[1,0,0]:[0,0,1],y)),z=bvcross(x,y);return p=>{const q=bvsub(p,c),a=[bvdot(q,x)/r[0],bvdot(q,y)/r[1],bvdot(q,z)/r[2]];return (Math.hypot(...a)-1)*Math.min(...r)}}
function bunnyField(stage){
 const rev=stage==="revised",parts=[
 bunnyEll([.52,1.18,.07],[1.37,1.23,1.02],[.15,1,-.12]),
 bunnyEll([-.55,1.37,.27],[.83,1.12,.86],[-.44,1,.14]),
 bunnyEll([-1.30,2.25,.61],[.61,.73,.70],[-.34,1,.17]),
 bunnyEll([-1.55,2.10,.91],[.43,.38,.46],[-.25,.7,.6]),
 bunnyEll([-.80,.29,.75],[.84,.26,.35],[1,.10,.1]),
 bunnyEll([.66,.51,.78],[.88,.48,.46],[1,.15,.2]),
 bunnyEll([.84,.91,.77],[.80,.84,.53],[.24,1,.15]),
 bunnyEll([1.51,.59,-.48],[.40,.42,.42],[.5,.8,-.3]),
 bunnyEll([-1.36,3.20,-.86],[.24,.91,.33],[.02,.77,-.64]),
 bunnyEll([-.62,3.29,-.22],[.28,.99,.35],[.73,.56,-.42])
 ];
 if(rev){parts[0]=bunnyEll([.48,1.15,.16],[1.43,1.22,1.06],[.12,1,-.12]);parts[1]=bunnyEll([-.61,1.42,.35],[.82,1.12,.87],[-.55,1,.16]);parts[2]=bunnyEll([-1.38,2.28,.53],[.57,.72,.70],[-.18,1,.1]);parts[8]=bunnyEll([-1.33,3.18,-.84],[.23,.92,.40],[.03,.76,-.65]);parts[9]=bunnyEll([-.52,3.34,-.22],[.27,.99,.32],[.78,.52,-.4]);}
 const sm=(a,b,k)=>{const t=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-t*t*k*.25};
 return p=>{let d=parts[0](p);for(let i=1;i<parts.length;i++)d=sm(d,parts[i](p),i>=8?.09:.22);return Math.max(d,-p[1]+.02)};
}
// Marching tetrahedra: analytic field to a triangle mesh, no reference geometry in this function.
function bunnyConstruct(stage="revised",step=.09,fieldOverride=null){
 const field=fieldOverride||bunnyField(stage),lo=[-2.35,-.2,-2.15],hi=[2.35,4.35,2.05],nx=Math.ceil((hi[0]-lo[0])/step),ny=Math.ceil((hi[1]-lo[1])/step),nz=Math.ceil((hi[2]-lo[2])/step),sx=nx+1,sy=ny+1,vals=new Float64Array(sx*sy*(nz+1)),at=(x,y,z)=>(z*sy+y)*sx+x;
 const point=(x,y,z)=>[lo[0]+x*step,lo[1]+y*step,lo[2]+z*step];
 for(let z=0;z<=nz;z++)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)vals[at(x,y,z)]=field(point(x,y,z));
 const p=[],f=[],edges=new Map(),offset=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],tet=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]];
 function vertex(a,b,ps,ds,ids){const key=[ids[a],ids[b]].sort((x,y)=>x-y).join("|");if(edges.has(key))return edges.get(key);const t=ds[a]/(ds[a]-ds[b]),q=ps[a].map((x,i)=>x+(ps[b][i]-x)*t),idx=p.length;edges.set(key,idx);p.push(q);return idx}
 function triangle(a,b,c){if(a===b||b===c||a===c)return;const center=bvmul(bvadd(bvadd(p[a],p[b]),p[c]),1/3),n=bvcross(bvsub(p[b],p[a]),bvsub(p[c],p[a])),e=.002,grad=[0,1,2].map(i=>{const q=center.slice(),r=center.slice();q[i]+=e;r[i]-=e;return field(q)-field(r)});if(Math.hypot(...n)<1e-12)return;f.push(bvdot(n,grad)>0?[a,b,c]:[a,c,b])}
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const ids=offset.map(a=>at(x+a[0],y+a[1],z+a[2])),ds=ids.map(i=>vals[i]);if(ds.every(v=>v>=0)||ds.every(v=>v<0))continue;const ps=offset.map(a=>point(x+a[0],y+a[1],z+a[2]));for(const t of tet){const I=t.filter(i=>ds[i]<0),O=t.filter(i=>ds[i]>=0);if(!I.length||!O.length)continue;const v=(a,b)=>vertex(a,b,ps,ds,ids);if(I.length===1)triangle(...O.map(b=>v(I[0],b)));else if(I.length===3)triangle(...I.map(a=>v(a,O[0])));else{const a=v(I[0],O[0]),b=v(I[0],O[1]),c=v(I[1],O[0]),d=v(I[1],O[1]);triangle(a,b,c);triangle(b,d,c)}}}
 return {p,f};
}
function bunnySlice(m,y){const seg=[];for(const f of m.f){const a=f.map(i=>m.p[i]),cut=[];for(let j=0;j<3;j++){const u=a[j],v=a[(j+1)%3];if((u[1]<y)===(v[1]<y))continue;const t=(y-u[1])/(v[1]-u[1]);cut.push([u[0]+(v[0]-u[0])*t,u[2]+(v[2]-u[2])*t])}if(cut.length===2)seg.push(cut)}return seg}
function bunnyMask(a,b){let i=0,u=0;for(let j=0;j<a.pix.length;j+=3){const x=a.pix[j]>a.pix[j+2]+3,y=b.pix[j]>b.pix[j+2]+3;if(x||y)u++;if(x&&y)i++}return u?i/u:0}

/* Subtractive sculpting: fixed positive field, negative volumes only. */
function carveEll(c,r,axis){return bunnyEll(c,r,axis)}
function carveEar(c,axis,w,len,depth,offset){const y=bvunit(axis),x=bvunit(bvcross([0,0,1],y)),z=bvcross(x,y);return carveEll(bvadd(c,bvmul(z,offset)),[w,len,depth],axis)}
const CARVE_GROUPS=[
 {name:"耳の内側",cuts:[carveEar([-1.33,3.18,-.84],[.03,.76,-.65],.165,.72,.27,.38),carveEar([-.52,3.34,-.22],[.78,.52,-.4],.185,.77,.24,.31)]},
 {name:"眼窩・頬",cuts:[carveEll([-1.36,2.49,1.17],[.18,.135,.24],[.15,1,-.15]),carveEll([-1.67,2.25,1.14],[.14,.23,.20],[.55,1,-.1])]},
 {name:"脚と胴体の境界",cuts:[carveEll([-.07,.91,1.04],[.14,.63,.28],[-.40,1,.13]),carveEll([.65,.43,1.13],[.51,.095,.24],[.95,.15,0]),carveEll([-.58,.43,.69],[.14,.22,.24],[.1,1,.05])]}
];
function carvedField(groupCount=3,amount=1){const base=bunnyField("revised"),cuts=CARVE_GROUPS.slice(0,groupCount).flatMap(g=>g.cuts);return p=>{const b=base(p);let v=b;for(const cut of cuts){const neg=-cut(p);const k=.065,h=Math.max(k-Math.abs(v-neg),0)/k;v=Math.max(v,neg)+h*h*k*.25}return b+Math.max(0,v-b)*amount}}
function carveBuild(groupCount=3,amount=1,step=.065){return bunnyConstruct("revised",step,carvedField(groupCount,amount))}
function carveVolume(m){let v=0;for(const f of m.f){const a=m.p[f[0]],b=m.p[f[1]],c=m.p[f[2]];v+=bvdot(a,bvcross(b,c))/6}return Math.abs(v)}
function carveStats(m){const e=new Map();for(const f of m.f)for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=[a,b].sort((x,y)=>x-y).join("|");e.set(k,(e.get(k)||0)+1)}return {vertices:m.p.length,faces:m.f.length,nonmanifold:[...e.values()].filter(v=>v!==2).length,volume:carveVolume(m)}}
function carveDistance(a,b){const cell=.14,M=new Map(),key=(x,y,z)=>x+","+y+","+z;for(const p of b.p){const i=p.map(v=>Math.floor(v/cell)),k=key(...i);if(!M.has(k))M.set(k,[]);M.get(k).push(p)}let sum=0,n=0;for(let j=0;j<a.p.length;j+=Math.max(1,Math.floor(a.p.length/5000))){const p=a.p[j],i=p.map(v=>Math.floor(v/cell));let best=Infinity;for(let radius=0;radius<=8;radius++){for(let x=-radius;x<=radius;x++)for(let y=-radius;y<=radius;y++)for(let z=-radius;z<=radius;z++){if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))!==radius)continue;for(const q of M.get(key(i[0]+x,i[1]+y,i[2]+z))||[]){const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<best)best=d}}if(best<(radius*cell)**2)break}if(Number.isFinite(best)){sum+=Math.sqrt(best);n++}}return sum/n}

// Second pass: shallow broad eye depressions and leg transitions, leaving ear cups more distinct.
const SOFT_CUTS=[
 carveEar([-1.33,3.18,-.84],[.03,.76,-.65],.175,.70,.24,.42),
 carveEar([-.52,3.34,-.22],[.78,.52,-.4],.195,.75,.24,.355),
 carveEll([-1.40,2.52,1.27],[.22,.19,.24],[.15,1,-.15]),
 carveEll([-.08,.91,1.21],[.25,.62,.24],[-.40,1,.13]),
 carveEll([.63,.39,1.30],[.48,.18,.24],[.95,.15,0])
];
const SOFT_BASE=bunnyField("revised");
function softCarvedField(p){const b=SOFT_BASE(p);let v=b;for(const [i,cut] of SOFT_CUTS.entries()){const n=-cut(p),k=i<2?.075:.145,h=Math.max(k-Math.abs(v-n),0)/k;v=Math.max(v,n)+h*h*k*.25}return b+Math.max(0,v-b)}
function softCarveBuild(step=.065){return bunnyConstruct("revised",step,softCarvedField)}
