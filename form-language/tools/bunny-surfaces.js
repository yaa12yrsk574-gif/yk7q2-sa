function BODY_WITHOUT_LONG_EAR(stage){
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
 parts.pop();
 const sm=(a,b,k)=>{const t=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-t*t*k*.25};
 return p=>{let d=parts[0](p);for(let i=1;i<parts.length;i++)d=sm(d,parts[i](p),i>=8?.09:.22);return Math.max(d,-p[1]+.02)};
}

// Adjacent surface study: only the long ear changes. The body and other ear are fixed.
const EAR_C=[-.52,3.34,-.22],EAR_Y=bvunit([.78,.52,-.4]),EAR_X=bvunit(bvcross([0,0,1],EAR_Y)),EAR_Z=bvcross(EAR_X,EAR_Y);
function earLocal(p){const d=bvsub(p,EAR_C);return [bvdot(d,EAR_X),bvdot(d,EAR_Y),bvdot(d,EAR_Z)]}
function earWorld(u,t,w){return bvadd(EAR_C,bvadd(bvmul(EAR_X,u),bvadd(bvmul(EAR_Y,t),bvmul(EAR_Z,w))))}
// t, center width, half width, center depth, rear thickness, outer front thickness, bowl depth.
// Read by approximate longitudinal cross-sections from the measured ear. No measured vertices are copied.
const EAR_PROFILE=[[-1.04,0,.012,-.16,.012,.012,0],[-.78,0,.12,-.17,.13,.15,0],[-.48,0,.21,-.155,.15,.19,.025],[-.18,.015,.265,-.135,.18,.22,.085],[.12,.008,.303,-.115,.19,.24,.135],[.36,-.01,.317,-.11,.18,.235,.15],[.62,-.015,.304,-.055,.145,.20,.135],[.86,.012,.255,.025,.125,.14,.095],[1.02,.03,.125,.075,.07,.07,.033],[1.085,.035,.012,.09,.012,.012,0]];
function earProfile(t){const a=EAR_PROFILE;if(t<=a[0][0])return a[0].slice(1);if(t>=a.at(-1)[0])return a.at(-1).slice(1);const j=a.findIndex(q=>q[0]>t)-1,p=a[j],q=a[j+1],u=(t-p[0])/(q[0]-p[0]);return p.slice(1).map((v,i)=>v+(q[i+1]-v)*u)}
function earFaces(t,u,cup=1){const [cx,w,cz,back,front,depth]=earProfile(t),v=Math.max(0,1-u*u),s=Math.sqrt(v);return {x:cx+u*w,back:cz+back*s,front:cz-front*s+cup*depth*v*v*v}}
function earField(p,cup=1){const [u,t,z]=earLocal(p),[cx,w]=earProfile(t),x=(u-cx)/w,a=earFaces(t,Math.max(-1,Math.min(1,x)),cup);return Math.max(Math.abs(u-cx)-w,z-a.back,a.front-z,EAR_PROFILE[0][0]-t,t-EAR_PROFILE.at(-1)[0])}
const OTHER_BODY=BODY_WITHOUT_LONG_EAR("revised");
function earJointField(cup=1){return p=>{const a=OTHER_BODY(p),b=earField(p,cup),k=.055,h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}}
function earBuild(cup=1,step=.065){return bunnyConstruct("revised",step,earJointField(cup))}
function earRegion(m){return {p:m.p.filter(p=>{const [u,t,w]=earLocal(p);return t>.10&&t<1.08&&Math.abs(u)<.44&&w>-.44&&w<.29}),f:[]}}
function earSection(m,t){const seg=[];for(const f of m.f){const q=f.map(i=>earLocal(m.p[i])),cut=[];for(let j=0;j<3;j++){const a=q[j],b=q[(j+1)%3];if((a[1]<t)===(b[1]<t))continue;const v=(t-a[1])/(b[1]-a[1]);cut.push([a[0]+(b[0]-a[0])*v,a[2]+(b[2]-a[2])*v])}if(cut.length===2&&cut.every(p=>Math.abs(p[0])<.47&&p[1]>-.47&&p[1]<.32))seg.push(cut)}return seg}
