// 兵の体：工房の作品データをそのまま動かす。形の計算は shared/bones.js（工房と同じ）
window.MadouBody = (() => {
  const THREE = window.THREE, TPL = window.BoneTemplates, clone = o => JSON.parse(JSON.stringify(o));
  let S = null;
  const { boneGeom, poseAt, profAt, detailPointsFromMesh } = window.BoneCore.create(THREE, () => S, v => { S = v; });
  const HIDDEN = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  function prep(d) { // 足元を地面、真ん中を原点に
    const D = clone(d); D.bones = D.bones.filter(b => b.pts && b.pts.length >= 2);
    let minY = 1e9, sx = 0, sz = 0, n = 0; for (const b of D.bones) for (const p of b.pts) { minY = Math.min(minY, p[1]); sx += p[0]; sz += p[2]; n++; }
    const ox = n ? sx / n : 0, oz = n ? sz / n : 0;
    for (const b of D.bones) { b.pts = b.pts.map(p => [p[0] - ox, p[1] - minY, p[2] - oz]); if (!b.off) b.off = {}; if (!b.wp) b.wp = [{ t: 0, r: 0.04 }]; if (!b.wn) b.wn = b.wp; if (!b.dp) b.dp = b.wp; if (!b.dn) b.dn = b.dp; }
    S = D; let my = Infinity, top = 0; for (const b of D.bones) { const G = boneGeom(b); if (G) for (let i = 1; i < G.V.length; i += 3) { my = Math.min(my, G.V[i]); top = Math.max(top, G.V[i]); } } if (!isFinite(my)) my = 0;
    for (const b of D.bones) b.pts = b.pts.map(p => [p[0], p[1] - my, p[2]]); D.__o = [ox, minY + my, oz]; D.__h = Math.max(0.2, top - my); return D; }
  const shift = (P, o) => { const r = {}; for (const id in P) r[id] = P[id].map(p => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]); return r; };
  function paintGeo(G, bone, col0) { const n = G.I.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = new THREE.Color(col0), memo = {};
    for (let t = 0; t < n / 3; t++) { const hex = bone.paint && bone.paint[t], c = typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex) ? (memo[hex] || (memo[hex] = new THREE.Color(hex))) : base;
      for (let q = 0; q < 3; q++) { const s = G.I[t * 3 + q] * 3, d = (t * 3 + q) * 3; pos[d] = G.V[s]; pos[d + 1] = G.V[s + 1]; pos[d + 2] = G.V[s + 2]; col[d] = c.r; col[d + 1] = c.g; col[d + 2] = c.b; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
  class Body {
    constructor(work, color) { const d = clone(work.data); if (d.rest) for (const b of d.bones) if (d.rest[b.id]) b.pts = clone(d.rest[b.id]);
      this.D = prep(d); this.h = this.D.__h; this.g = new THREE.Group(); this.lines = new THREE.Group(); this.g.add(this.lines); this.color = color; this.meshes = new Map(); this.memo = new Map(); this.key = '';
      this.mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
      const rest = d.rest || Object.fromEntries(d.bones.map(b => [b.id, b.pts])), kind = TPL.detect(d), ok = A => A && A.len && A.keys && A.keys.length >= 2;
      this.acts = (d.acts || []).map((a, i) => ({ name: a.name, slot: a.slot, A: i === d.actI ? d.anim : a.anim })).filter(a => ok(a.A)); // 自分で付けたアニメ＝技
      this.loop = {}; for (const s of ['idle', 'walk', 'run']) { const a = this.acts.find(x => x.slot === s); let A = a && a.A; if (!A && kind) { try { A = TPL.animFor(kind, s, rest, d.bones); } catch (_) {} } if (ok(A)) this.loop[s] = A; }
      this.show(null); }
    frames(A) { let m = this.memo.get(A); if (m) return m; const P = []; S = this.D; S.anim = A; for (let f = 0; f <= A.len; f++) P.push(shift(poseAt(f), this.D.__o));
      const J = P.map(p => { const out = []; for (const b of this.D.bones) { const pts = p[b.id] && p[b.id].length === b.pts.length ? p[b.id] : b.pts; pts.forEach((v, i) => out.push({ id: b.id, i, v, r: Math.max(0.03, profAt(b.wp, i / (pts.length - 1)), profAt(b.dp, i / (pts.length - 1))) })); } return out; });
      // 一番速く動く所（剣先・拳・尾の先）と、速い間のコマ
      let bj = 0, vm = 0; const sp = (j, f) => { const a = J[f - 1][j].v, b = J[f][j].v; return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 24; };
      for (let f = 1; f <= A.len; f++) for (let j = 0; j < J[0].length; j++) { const v = sp(j, f); if (v > vm) { vm = v; bj = j; } }
      let f0 = A.len, f1 = 0; for (let f = 1; f <= A.len; f++) if (sp(bj, f) > vm * 0.35) { f0 = Math.min(f0, f); f1 = Math.max(f1, f); }
      m = { P, J, tip: bj, vmax: vm, f0: Math.max(0, f0 - 1), f1, speed: sp }; this.memo.set(A, m); return m; }
    show(A, f) { const fi = A ? Math.max(0, Math.min(A.len, Math.floor(f))) : 0; if (A && this.kA === A && this.kf === fi) return; if (!A && this.meshes.size && !this.kA) return; this.kA = A; this.kf = fi; this.setPose(A ? this.frames(A).P[fi] : null); }
    setPose(P) { S = this.D; for (const b of this.D.bones) { const tb = P && P[b.id] && P[b.id].length === b.pts.length ? Object.assign({}, b, { pts: P[b.id] }) : b, G = boneGeom(tb); if (!G) continue; let m = this.meshes.get(b.id);
        if (m && m.geometry.attributes.position.count === G.I.length) { const v = m.geometry.attributes.position.array; for (let j = 0; j < G.I.length; j++) { const s = G.I[j] * 3, d = j * 3; v[d] = G.V[s]; v[d + 1] = G.V[s + 1]; v[d + 2] = G.V[s + 2]; } m.geometry.attributes.position.needsUpdate = true; if (m.userData.pc) window.PaintCut.update(m.userData.pc.geometry, G); }
        else { if (m) { this.g.remove(m); m.geometry.dispose(); if (m.userData.pc) m.userData.pc.geometry.dispose(); } const g = paintGeo(G, b, this.color);
          if (window.PaintCut && window.PaintCut.has(b)) { m = new THREE.Mesh(g, HIDDEN); const pm = new THREE.Mesh(window.PaintCut.build(THREE, G, b, this.color), this.mat); pm.frustumCulled = false; m.add(pm); m.userData.pc = pm; } else m = new THREE.Mesh(g, this.mat);
          m.frustumCulled = false; this.g.add(m); this.meshes.set(b.id, m); } }
      const L = (this.D.detailLines || []).filter(s => Array.isArray(s.pts) && s.pts.length > 1 && this.meshes.has(s.id));
      L.forEach((s, i) => { const pts = detailPointsFromMesh(this.meshes.get(s.id), s); let l = this.lines.children[i]; if (!l) { l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: s.color || '#2b2a27' })); l.frustumCulled = false; this.lines.add(l); } if (pts.length > 1) { l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(pts); } }); }
    dispose() { for (const m of this.meshes.values()) { m.geometry.dispose(); if (m.userData.pc) m.userData.pc.geometry.dispose(); } for (const l of this.lines.children) { l.geometry.dispose(); l.material.dispose(); } this.mat.dispose(); if (this.g.parent) this.g.parent.remove(this.g); } }
  return { Body };
})();
