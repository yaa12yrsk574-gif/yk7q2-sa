// Ashura mask editor 01: direct deformation of the existing 3D mesh.
(()=>{
const $=id=>document.getElementById(id), status=$('editStatus');
const base=models.map(m=>m.v.map(v=>v.slice())), baseLines=outlines.map(e=>e.map(v=>v.slice()));
let ops=[],redo=[],gesture=null,editing=true,view='front',raf=0,hover=null;
const key='ashura-mask-c-editor-v1';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function transform(p,o){
 let q=p.slice();
 const i=o.view==='side'?2:0, j=o.view==='top'?2:1, sign=o.view==='top'?-1:1, a=q[i], b=q[j]*sign;
 const w=(u)=>{const d=Math.hypot(a-u,b-o.y)/o.r;return d>=1?0:(1-d*d)**2;};
 let k=w(o.x), dx=o.dx*k,dy=o.dy*k;
 if(o.sym&&i===0&&Math.abs(o.x)>.008){
   const l=w(-o.x);dx-=o.dx*l;dy+=o.dy*l;
 }
 if(o.sym&&i===0&&Math.abs(o.x)<=.008)dx=0;
 q[i]+=dx;q[j]+=dy*sign;
 return q;
}
function replay(p,list){for(const o of list)p=transform(p,o);return p;}
function normal(a,b,c){
 const u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const l=Math.hypot(...n)||1;return n.map(x=>x/l);
}
const baseNormals=models.map(m=>m.n.map(n=>n.slice()));
function rebuild(extra=null){
 const list=extra?[...ops,extra]:ops;
 for(let j=0;j<models.length;j++){
  const m=models[j];m.v=base[j].map(p=>replay(p,list));
  m.n=list.length?m.f.map(f=>normal(...f.map(i=>m.v[i]))):baseNormals[j].map(n=>n.slice());
 }
 for(let i=0;i<outlines.length;i++)outlines[i]=baseLines[i].map(p=>replay(p,list));
}
const originalDraw=draw;
draw=function(){
 originalDraw();
 if(!editing||!hover)return;
 const S=Math.min(c.width,c.height)*2.85*zoom;
 const x=c.width/2+hover[0]*S,y=c.height/2-hover[1]*S;
 ctx.save();ctx.strokeStyle='#3290c5';ctx.lineWidth=2*(devicePixelRatio||1);ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(x,y,radius()*S,0,2*Math.PI);ctx.stroke();ctx.restore();
};
function radius(){return Number($('brushRadius').value)/1000;}
function schedule(){
 if(raf)return;
 raf=requestAnimationFrame(()=>{raf=0;rebuild(gesture?.op||null);draw();});
}
function position(e){
 const b=c.getBoundingClientRect(),s=Math.min(b.width,b.height)*2.85*zoom;
 return [(e.clientX-b.left-b.width/2)/s,(b.height/2-e.clientY+b.top)/s];
}
function setView(v){
 view=v;
 if(v==='front'){yaw=0;pitch=0;}
 if(v==='side'){yaw=Math.PI/2;pitch=0;}
 if(v==='angle'){yaw=.65;pitch=.08;}
 if(v==='top'){yaw=0;pitch=Math.PI/2;}
 if(v==='angle')editing=false;
 sync();draw();
}
function sync(){
 $('editMode').classList.toggle('active',editing);
 $('rotateMode').classList.toggle('active',!editing);
 $('undoEdit').disabled=!ops.length;$('redoEdit').disabled=!redo.length;
 $('symmetry').disabled=view==='side';
 $('editHint').textContent=editing?(view==='side'?'横から奥行き・高さをドラッグ':view==='top'?'上から幅・奥行きをドラッグ（顔の前は下）':'正面から角・目・輪郭をドラッグ'):'ドラッグで自由回転';
 c.style.cursor=editing?'crosshair':'grab';
}
function saveLocal(){
 try{localStorage.setItem(key,JSON.stringify({version:1,ops}));status.textContent='端末に保存済み';}
 catch(e){status.textContent='端末保存不可。編集データを書き出してください。';}
 sync();
}
function valid(data){
 if(data?.version!==1||!Array.isArray(data.ops)||data.ops.length>1000)throw Error('編集データの形式が違います');
 for(const o of data.ops){
 if(!['front','side','top'].includes(o.view)||!['x','y','dx','dy','r'].every(k=>Number.isFinite(o[k]))||o.r<.015||o.r>.2||Math.abs(o.dx)>.08||Math.abs(o.dy)>.08||Math.abs(o.x)>1||Math.abs(o.y)>1)throw Error('不正な編集データ');
 }
 return data.ops;
}
function loadData(data){ops=valid(data);redo=[];rebuild();draw();saveLocal();}
function intercept(e){e.preventDefault();e.stopImmediatePropagation();}
c.addEventListener('pointerdown',e=>{
 if(!editing||gesture)return;
 intercept(e);const [x,y]=position(e);
 const s=radius();
 // Ignore empty space, using the current projected mesh for hit proximity.
 const near=models.some(m=>m.v.some(p=>Math.hypot((view==='side'?p[2]:p[0])-x,(view==='top'?-p[2]:p[1])-y)<s*.8));
 if(!near)return;
 c.setPointerCapture(e.pointerId);
 gesture={id:e.pointerId,op:{view,x,y,r:s,dx:0,dy:0,sym:$('symmetry').checked&&view!=='side'}};
 hover=[x,y];draw();
},true);
c.addEventListener('pointermove',e=>{
 if(!editing)return;
 intercept(e);const p=position(e);hover=p;
 if(gesture&&gesture.id===e.pointerId){
  const o=gesture.op,limit=Math.min(.045,o.r*.30);
  o.dx=clamp(p[0]-o.x,-limit,limit);o.dy=clamp(p[1]-o.y,-limit,limit);
  schedule();
 }else draw();
},true);
function finish(e,cancel=false){
 if(!editing)return;
 intercept(e);
 if(!gesture||gesture.id!==e.pointerId)return;
 const o=gesture.op;gesture=null;hover=null;
 if(raf){cancelAnimationFrame(raf);raf=0;}
 if(!cancel&&Math.hypot(o.dx,o.dy)>.0005&&ops.length<1000){ops.push({...o});redo=[];saveLocal();}
 rebuild();draw();sync();
}
c.addEventListener('pointerup',e=>finish(e),true);
c.addEventListener('pointercancel',e=>finish(e,true),true);
c.addEventListener('pointerleave',()=>{if(!gesture){hover=null;draw();}});
$('front').onclick=()=>setView('front');
$('side').onclick=()=>setView('side');
$('angle').onclick=()=>setView('angle');
$('top').onclick=()=>setView('top');
$('editMode').onclick=()=>{editing=true;setView(view==='side'||view==='top'?view:'front');};
$('rotateMode').onclick=()=>{editing=false;hover=null;sync();draw();};
$('undoEdit').onclick=()=>{if(!ops.length)return;redo.push(ops.pop());rebuild();draw();saveLocal();};
$('redoEdit').onclick=()=>{if(!redo.length)return;ops.push(redo.pop());rebuild();draw();saveLocal();};
$('resetEdit').onclick=()=>{if(ops.length&&!confirm('最初のお面に戻しますか？'))return;ops=[];redo=[];rebuild();draw();saveLocal();};
$('brushRadius').oninput=()=>{$('brushValue').textContent=$('brushRadius').value+' mm';draw();};
function download(name,blob){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('saveProject').onclick=()=>download('ashura-mask-c-edit.json',new Blob([JSON.stringify({version:1,ops})],{type:'application/json'}));
$('loadProject').onchange=async e=>{try{const f=e.target.files[0];if(f){if(f.size>500000)throw Error('ファイルが大きすぎます');loadData(JSON.parse(await f.text()));}}catch(err){status.textContent='読込失敗：'+err.message;}e.target.value='';};
$('exportObj').onclick=()=>{
 let s='# Ashura mask / edited mesh\n',off=1;
 models.forEach((m,i)=>{s+='o '+(i?'forehead_crest':'mask_shell')+'\n';for(const v of m.v)s+='v '+v.map(x=>x.toFixed(7)).join(' ')+'\n';for(const f of m.f)s+='f '+f.map(x=>x+off).join(' ')+'\n';off+=m.v.length;});
 download('ashura-mask-c-edited.obj',new Blob([s],{type:'text/plain'}));
};
$('exportGlb').onclick=()=>{
 // GLB 2.0, two mesh nodes, position and triangle index buffers.
 let chunks=[],views=[],accessors=[],meshes=[],nodes=[],materials=[],offset=0;
 function append(array,target){
  const b=new Uint8Array(array.buffer,array.byteOffset,array.byteLength),len=(b.length+3)&~3,padded=new Uint8Array(len);padded.set(b);
  const ix=views.length;views.push({buffer:0,byteOffset:offset,byteLength:b.length,target});chunks.push(padded);offset+=len;return ix;
 }
 for(let j=0;j<models.length;j++){
  const m=models[j],pos=new Float32Array(m.v.flat()),ind=new Uint32Array(m.f.flat());
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<pos.length;i++){const a=i%3;min[a]=Math.min(min[a],pos[i]);max[a]=Math.max(max[a],pos[i]);}
  const p=accessors.length;accessors.push({bufferView:append(pos,34962),componentType:5126,count:m.v.length,type:'VEC3',min,max});
  const k=accessors.length;accessors.push({bufferView:append(ind,34963),componentType:5125,count:ind.length,type:'SCALAR'});
  const name=j?'forehead_crest':'mask_shell';materials.push({name,pbrMetallicRoughness:{baseColorFactor:[...m.color.map(v=>v/255),1],metallicFactor:0,roughnessFactor:.85}});
  meshes.push({name,primitives:[{attributes:{POSITION:p},indices:k,material:j,mode:4}]});nodes.push({name,mesh:j});
 }
 const gltf={asset:{version:'2.0',generator:'Ashura mask editor'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,materials,buffers:[{byteLength:offset}],bufferViews:views,accessors};
 const json=new TextEncoder().encode(JSON.stringify(gltf)),jl=(json.length+3)&~3,total=12+8+jl+8+offset;
 const buf=new ArrayBuffer(total),dv=new DataView(buf),u=new Uint8Array(buf);
 [0x46546c67,2,total,jl,0x4e4f534a].forEach((v,i)=>dv.setUint32(i*4,v,true));u.fill(32,20,20+jl);u.set(json,20);
 dv.setUint32(20+jl,offset,true);dv.setUint32(24+jl,0x004e4942,true);let at=28+jl;for(const b of chunks){u.set(b,at);at+=b.length;}
 download('ashura-mask-c-edited.glb',new Blob([buf],{type:'model/gltf-binary'}));
};
try{const saved=localStorage.getItem(key);if(saved)loadData(JSON.parse(saved));}catch(e){status.textContent='保存データは読み込めませんでした';}
setView('top');sync();
})();
