
function parseGeometry(d){const M=new Map();for(const l of d.split(/\n/)){const a=l.trim().split(/\s+/);if(a[0]==='MESH')M.set(a[1],{p:new Map(),f:[]});if(a[0]==='POINT')M.get(a[1]).p.set(a[2],a.slice(3).map(Number));if(a[0]==='PLANE')M.get(a[1]).f.push(a.slice(2))}return M}
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),avg=a=>mul(a.reduce(add,[0,0,0]),1/a.length),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),g=(x,c,s)=>Math.exp(-.5*((x-c)/s)**2),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function refineStudy(d){
const M=parseGeometry(d),B=M.get('body'),old=B.p,F=B.f,edge=new Map(),inc=new Map(),fc=F.map(f=>avg(f.map(k=>old.get(k)))),K=(a,b)=>[a,b].sort().join('|');
for(let i=0;i<F.length;i++){const f=F[i];for(let j=0;j<f.length;j++){const a=f[j],b=f[(j+1)%f.length],k=K(a,b);if(!edge.has(k))edge.set(k,{a,b,fs:[],id:'rE'+edge.size});edge.get(k).fs.push(i);if(!inc.has(a))inc.set(a,{fs:[],es:new Set()});inc.get(a).fs.push(i);inc.get(a).es.add(k);inc.get(a).es.add(K(f[(j+f.length-1)%f.length],a))}}
const Q=new Map(),G=[];for(const [k,v] of old){const a=inc.get(k),n=a.fs.length,c=avg(a.fs.map(i=>fc[i])),e=avg([...a.es].map(k=>{const t=edge.get(k);return avg([old.get(t.a),old.get(t.b)])}));Q.set(k,mix(v,mul(add(add(c,mul(e,2)),mul(v,n-3)),1/n),.36))}
for(const e of edge.values())Q.set(e.id,mix(avg([old.get(e.a),old.get(e.b)]),avg([old.get(e.a),old.get(e.b),...e.fs.map(i=>fc[i])]),.65));
for(let i=0;i<F.length;i++){Q.set('rF'+i,fc[i]);const f=F[i];for(let j=0;j<f.length;j++)G.push([f[j],edge.get(K(f[j],f[(j+1)%f.length])).id,'rF'+i,edge.get(K(f[(j+f.length-1)%f.length],f[j])).id])}
B.p=Q;B.f=G;
const th=.85,base=[-11*8/670,0,-.025],X=[Math.cos(th),0,-Math.sin(th)],Z=[Math.sin(th),0,Math.cos(th)],Y=[0,1,0],head=(u,y,w)=>add(base,add(mul(X,u),add(mul(Y,y),mul(Z,w)))),local=v=>[dot(sub(v,base),X),v[1],dot(sub(v,base),Z)];
function bodyWarp(v){let [x,y,z]=v;
if(y<6.45){
const chest=g(y,5.80,.52),hips=g(y,3.95,.42),mid=g(y,4.83,.58),armMask=1-smooth(.67,1.05,Math.abs(x+.08)),front=smooth(.00,.27,z),back=smooth(.00,.27,-z);
z*=1+armMask*(.26*chest+.17*hips+.12*mid);
z+=armMask*(front*(.07*chest*g(Math.abs(x+.05),.38,.3)) -back*(.17*hips*g(Math.abs(x+.06),.33,.36)+.045*chest));
if(y<3.78&&y>.4){const l=smooth(-.06,.19,x),t=g(y,3.08,.65),calf=g(y,1.67,.40);const centerR=-.38+.14*(1-smooth(2.1,3.6,y)),centerL=.53+(1-smooth(.7,3.65,y))*.92,center=centerR*(1-l)+centerL*l;const mask=1-smooth(.42,.74,Math.abs(x-center));x=center+(x-center)*(1+mask*(.12*t+.11*calf));z*=1+mask*(.24*t+.17*calf);z+=l*mask*(.31*g(y,2.18,.65)+.10*g(y,3.0,.65)-.05*g(y,.64,.3));}
return [x,y,z]}
let [u,vv,w]=local([x,y,z]),a=Math.abs(u);
if(vv<6.96){const n=g(vv,6.73,.23);u*=1+.15*n;w-=.025*n;return head(u,vv,w)}
// Rebuild the facial envelope in a head-local coordinate frame.
const front=smooth(.06,.27,w),faceMask=(1-smooth(.29,.47,a))*smooth(6.91,7.03,vv)*(1-smooth(7.49,7.63,vv));
const jaw=g(vv,7.02,.14);u*=1+.20*jaw;const uu=Math.abs(u);
const plane=.355-.26*uu*uu-.28*uu;
const brow=.090*g(vv,7.475,.052)*g(uu,.19,.14);
const orbit=-.044*g(vv,7.39,.044)*g(uu,.205,.092);
const cheek=.055*g(vv,7.26,.12)*g(uu,.265,.12);
const nose=.195*g(uu,0,.064)*g(vv,7.29,.081)+.09*g(uu,0,.06)*g(vv,7.40,.11)+.047*g(uu,.09,.041)*g(vv,7.235,.033);
const muzzle=.065*g(uu,0,.14)*g(vv,7.13,.105),upper=.022*g(uu,0,.116)*g(vv,7.119,.019),lower=.032*g(uu,0,.105)*g(vv,7.08,.025),seam=-.018*g(uu,0,.115)*g(vv,7.103,.010),chin=.04*g(uu,0,.14)*g(vv,6.98,.06);
const target=plane+brow+orbit+cheek+nose+muzzle+upper+lower+seam+chin;
w=w*(1-front*faceMask*.83)+target*front*faceMask*.83;
if(vv>7.56){const angle=Math.atan2(w,u),hair=g(vv,7.77,.23),rad=Math.hypot(u,w);if(rad>.03){const f=1+.025*hair+.022*hair*Math.cos(9*angle+vv*23)+.012*hair*Math.sin(17*angle-vv*34);u*=f;w*=f}}
return head(u,vv,w)}
for(const [k,v] of Q)Q.set(k,bodyWarp(v));
// Separate feature geometry that visually floated above the face is removed. Ears are inset into the skin.
for(const id of [...M.keys()]){if(/_lid$|_lip$/.test(id))M.delete(id)}
for(const [id,m] of M){if(id==='body')continue;for(const [k,v] of m.p){if(/_ear$/.test(id)){let [u,y,w]=local(v);const s=id.startsWith('R')?-1:1;u-=s*.080;u=s*(.385+(Math.abs(u)-.385)*.70);m.p.set(k,head(u,y-.015,w+.018))}else if(/_toe_/.test(id)){m.p.set(k,bodyWarp(v))}}}
// Check the real triangle geometry, not just the language.
let count=0,tri=0,areas=Infinity;for(const [id,m] of M){const E=new Map();for(const f of m.f){for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],k=K(a,b),e=E.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;E.set(k,e)}for(let i=1;i<f.length-1;i++){const [a,b,c]=[f[0],f[i],f[i+1]].map(k=>m.p.get(k));const s=Math.hypot(...cross(sub(b,a),sub(c,a)))/2;if(!Number.isFinite(s)||s<1e-11)throw Error('degenerate '+id);areas=Math.min(areas,s);tri++}}if([...E.values()].some(e=>e[0]!==2||e[1]!==0))throw Error('open '+id);count+=m.p.size}
const data=['# DAVID visual review 01','# Depth, torso, leg pose, jaw and orbital envelope revised after rendering v0.9.','# No separate floating lip or eyelid meshes. Inferred depth, not measured scan.',...[...M].flatMap(([id,m])=>['MESH '+id+' anatomy',...[...m.p].map(([k,v])=>'POINT '+id+' '+k+' '+v.map(x=>Math.round(x*1e6)/1e6).join(' ')),...m.f.map(f=>'PLANE '+id+' '+f.join(' '))])].join('\n');
return {data,stats:{vertices:count,triangles:tri,meshCount:M.size,minArea:areas,bodyPoints:Q.size}}}
function renderStudy(d,angles,opt={}){
const W=opt.width||960,H=opt.height||520,cell=W/angles.length,pix=new Uint8Array(W*H*3),zb=new Float64Array(W*H).fill(-Infinity),M=parseGeometry(d);let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
for(const m of M.values()){m.n=new Map([...m.p.keys()].map(k=>[k,[0,0,0]]));m.tri=m.f.flatMap(f=>f.slice(1,-1).map((k,i)=>[f[0],k,f[i+2]]));for(const p of m.p.values())for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}for(const f of m.tri){const [a,b,c]=f.map(k=>m.p.get(k)),n=cross(sub(b,a),sub(c,a));for(const k of f)m.n.set(k,add(m.n.get(k),n))}for(const [k,n] of m.n)m.n.set(k,norm(n))}
const center=opt.center||mul(add(lo,hi),.5),scale=(H-32)/(opt.extent||hi[1]-lo[1]);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3,v=235-Math.round(y/H*12);pix[i]=v;pix[i+1]=v+2;pix[i+2]=v+4}
for(let j=0;j<angles.length;j++){const angle=angles[j],right=[Math.cos(angle),0,-Math.sin(angle)],front=[Math.sin(angle),0,Math.cos(angle)],light=norm(add(add(mul(right,-.45),[0,.75,0]),mul(front,.65))),fill=norm(add(mul(right,.6),mul(front,-.3)));const shade=n=>{const v=.38+.53*Math.max(0,dot(n,light))+.10*Math.max(0,dot(n,fill));return [Math.min(255,240*v),Math.min(255,232*v),Math.min(255,218*v)]};
for(const m of M.values()){const p=new Map();for(const [k,v] of m.p){const a=sub(v,center);p.set(k,[j*cell+cell/2+dot(a,right)*scale,H/2-a[1]*scale,dot(a,front)])}for(const f of m.tri){const [a,b,c]=f.map(k=>p.get(k)),[na,nb,nc]=f.map(k=>m.n.get(k)),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-8)continue;const x0=Math.max(Math.floor(j*cell),Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(Math.ceil((j+1)*cell)-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den,v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den,w=1-u-v;if(Math.min(u,v,w)<-1e-7)continue;const z=u*a[2]+v*b[2]+w*c[2],i=y*W+x;if(z<=zb[i])continue;zb[i]=z;pix.set(shade(norm(add(add(mul(na,u),mul(nb,v)),mul(nc,w)))),i*3)}}}}
return {pix,W,H}}
function pngData({pix,W,H}){const raw=new Uint8Array(H*(W*3+1));for(let y=0;y<H;y++)raw.set(pix.subarray(y*W*3,(y+1)*W*3),y*(W*3+1)+1);const u32=v=>[(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255],crc=a=>{let c=0xffffffff;for(const b of a){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0},chunk=(s,d)=>{const t=Uint8Array.from([...s].map(c=>c.charCodeAt(0))),a=new Uint8Array(4+d.length);a.set(t);a.set(d,4);return [Uint8Array.from(u32(d.length)),a,Uint8Array.from(u32(crc(a)))]};let aa=1,bb=0;for(const v of raw){aa=(aa+v)%65521;bb=(bb+aa)%65521}const z=[Uint8Array.from([0x78,1])];for(let i=0;i<raw.length;i+=65535){const n=Math.min(65535,raw.length-i);z.push(Uint8Array.from([i+n===raw.length?1:0,n&255,n>>8,(~n)&255,((~n)>>8)&255]),raw.subarray(i,i+n))}z.push(Uint8Array.from(u32((bb<<16)|aa)));const cat=a=>{const b=new Uint8Array(a.reduce((s,v)=>s+v.length,0));let i=0;for(const v of a){b.set(v,i);i+=v.length}return b};const png=cat([Uint8Array.from([137,80,78,71,13,10,26,10]),...chunk('IHDR',Uint8Array.from([...u32(W),...u32(H),8,2,0,0,0])),...chunk('IDAT',cat(z)),...chunk('IEND',new Uint8Array())]);const B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let o='';for(let i=0;i<png.length;i+=3){const a=png[i],b=png[i+1]||0,c=png[i+2]||0;o+=B[a>>2]+B[((a&3)<<4)|(b>>4)]+(i+1<png.length?B[((b&15)<<2)|(c>>6)]:'=')+(i+2<png.length?B[c&63]:'=')}return 'data:image/png;base64,'+o}
function stack(a,b){if(a.W!==b.W)throw Error('width');const pix=new Uint8Array(a.pix.length+b.pix.length);pix.set(a.pix);pix.set(b.pix,a.pix.length);return {pix,W:a.W,H:a.H+b.H}}

// Reusable orthographic software renderer and first review correction.
