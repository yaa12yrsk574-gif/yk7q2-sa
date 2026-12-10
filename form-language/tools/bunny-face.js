/* Face transfer study. All eye controls use the same head envelope, coordinates, and sampling interval.
 * Analytic parameters were calibrated against cross sections of this SAME Stanford Bunny scan.
 * Boolean subtraction remeshes the envelope; the smooth-floor condition deforms that envelope.
 * This is reconstruction evidence, not an unseen-shape or human-face benchmark.
 */
const FACE_PROFILE = {
  center: [-1.3, 2.65, .65],
  right: [.7648421872844885, 0, -.644217687237691],
  front: [.644217687237691, 0, .7648421872844885],
  bounds: [-.62, .48, 2.18, 3.06], fade: [.12, .10],
  eye: {"u":-0.04,"y":2.85,"ru":0.26,"rv":0.14,"tilt":0.3,"depth":0.1155433,"globe":0.0515895},
  cut: {"radius":0.2958522,"centerDepth":0.65,"matchedCenterDepth":0.0639538}
};
function faceSmooth(t) { t=Math.max(0,Math.min(1,t)); return t*t*t*(t*(t*6-15)+10); }
function faceLocal(p) {
  const q=bvsub(p,FACE_PROFILE.center);
  return [bvdot(q,FACE_PROFILE.right),p[1],bvdot(q,FACE_PROFILE.front)];
}
function faceSupport(u,y) {
  const [a,b,c,d]=FACE_PROFILE.bounds,[fu,fy]=FACE_PROFILE.fade;
  return faceSmooth((u-a)/fu)*faceSmooth((b-u)/fu)*faceSmooth((y-c)/fy)*faceSmooth((d-y)/fy);
}
function faceEyeRadius(u,y) {
  const e=FACE_PROFILE.eye;
  return ((u-e.u)/e.ru)**2+((y-e.y-e.tilt*(u-e.u))/e.rv)**2;
}
function faceJoinedDepth(u,y) {
  const e=FACE_PROFILE.eye,r2=faceEyeRadius(u,y);
  // The floor and embedded center share the same closed rim. Value and slope vanish at their boundary.
  return -e.depth*Math.max(0,1-r2)**2+e.globe*Math.max(0,1-r2/(.42*.42))**2;
}
function faceWarp(m,mode='joined') {
  if(!['base','envelope','joined'].includes(mode)) throw Error('Unknown face condition');
  if(mode==='base') return {p:m.p.map(p=>p.slice()),f:m.f};
  const p=m.p.map(p=>{
    const [u,y,w]=faceLocal(p),g=faceSupport(u,y)*faceSmooth((w-.02)/.18);
    if(!g) return p.slice();
    let d=0;
    if(mode==='joined') d+=faceJoinedDepth(u,y);
    return bvadd(p,bvmul(FACE_PROFILE.front,g*d));
  });
  return {p,f:m.f};
}
function faceSection(m,y) {
  const out=[];
  for(const [a,b] of bunnySlice(m,y)) {
    const q=[faceLocal([a[0],y,a[1]]),faceLocal([b[0],y,b[1]])];
    if(q.every(p=>p[0]>-.64&&p[0]<.5&&p[2]>.05)) out.push(q.map(p=>[p[0],p[2]]));
  }
  return out;
}

const FACE_HEAD = {"head":{"center":[-1.3827171494037893,2.5499999999999994,0.35000000000000003],"radii":[0.5673304180357969,0.6399999999999999,0.9389569002226582],"axis":[-0.29999999999999993,1,-0.24999999999999997]},"muzzle":{"center":[-1.5779426622624093,2.257167454305528,0.7852145330473987],"radii":[0.4263563039252057,0.321493744077506,0.7002829418538913],"axis":[0.19999999999999998,1,-0.13035946832254164]},"fit_mae":0.02670489381383572,"samples":3229};

function faceEnvelopeField() {
 const h=FACE_HEAD.head,m=FACE_HEAD.muzzle,parts=[
  bunnyEll([.48,1.15,.16],[1.43,1.22,1.06],[.12,1,-.12]),
  bunnyEll([-.61,1.42,.35],[.82,1.12,.87],[-.55,1,.16]),
  bunnyEll(h.center,h.radii,h.axis),bunnyEll(m.center,m.radii,m.axis),
  bunnyEll([-.80,.29,.75],[.84,.26,.35],[1,.10,.1]),
  bunnyEll([.66,.51,.78],[.88,.48,.46],[1,.15,.2]),
  bunnyEll([.84,.91,.77],[.80,.84,.53],[.24,1,.15]),
  bunnyEll([1.51,.59,-.48],[.40,.42,.42],[.5,.8,-.3]),
  bunnyEll([-1.33,3.18,-.84],[.23,.92,.40],[.03,.76,-.65]),
  bunnyEll([-.52,3.34,-.22],[.27,.99,.32],[.78,.52,-.4])
 ];
 return p=>{let d=parts[0](p);for(let i=1;i<parts.length;i++){const v=parts[i](p),k=i>=8?.09:.22,t=Math.max(k-Math.abs(d-v),0)/k;d=Math.min(d,v)-t*t*k*.25}return Math.max(d,-p[1]+.02)};
}
function faceEnvelopeBuild(step=.04) { return bunnyConstruct('revised',step,faceEnvelopeField()); }

function faceCutField() {
 const base=faceEnvelopeField(),c=FACE_PROFILE.cut,e=FACE_PROFILE.eye;
 return p=>{
  const [u,y,w]=faceLocal(p),r2=faceEyeRadius(u,y)+((w-c.centerDepth)/c.radius)**2;
  const cut=(Math.sqrt(r2)-1)*Math.min(e.ru,e.rv,c.radius);
  return Math.max(base(p),-cut);
 };
}
function faceCutBuild(step=.04) { return bunnyConstruct('revised',step,faceCutField()); }
