import * as THREE from 'three';

type FrameRow = [number, number, number, number, number, number, number, number?]; // x, y, w, h, gốc x, gốc y, tỉ lệ
export interface Atlas { w: number; h: number; arena: { w: number; h: number; cy: number; k: number }; ban: { w: number; h: number; cy: number; k: number }; frames: Record<string, FrameRow> }
export interface Draw { z: number; f: string; x: number; y: number; s: number; sx?: number; sy?: number; rot?: number; a?: number; flash?: number; tint?: [number, number, number]; piv?: number }

const MAX = 900;
/** Gom mọi sprite 2D vào một lượt vẽ. Danh sách xếp theo z nên người đứng thấp hơn che người đứng sau. */
export class Batch {
  readonly mesh: THREE.Mesh; private mat!: THREE.ShaderMaterial; private W2 = 1; private H2 = 1; private pg = new Float32Array(MAX * 4); private list: Draw[] = [];
  private pos = new Float32Array(MAX * 8); private uv = new Float32Array(MAX * 8); private col = new Float32Array(MAX * 16); private fl = new Float32Array(MAX * 4);
  private geo = new THREE.BufferGeometry(); private attrs: THREE.BufferAttribute[];
  constructor(private atlas: Atlas, tex: THREE.Texture) {
    const mk = (a: Float32Array, n: number, name: string) => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(name, b); return b; };
    this.attrs = [mk(this.pos, 2, 'position'), mk(this.uv, 2, 'uv'), mk(this.col, 4, 'aCol'), mk(this.fl, 1, 'aFlash'), mk(this.pg, 1, 'aPage')];
    const idx = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) idx.set([0, 1, 2, 0, 2, 3].map((k) => k + i * 4), i * 6);
    this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3); // toạ độ chỉ có x, y nên không để three tự tính
    this.mesh = new THREE.Mesh(this.geo, this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, map2: { value: tex } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 aCol; attribute float aFlash; attribute float aPage; varying vec2 vUv; varying vec4 vCol; varying float vF; varying float vP; void main(){ vUv=uv; vCol=aCol; vF=aFlash; vP=aPage; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,0.,1.); }',
      fragmentShader: 'uniform sampler2D map; uniform sampler2D map2; varying vec2 vUv; varying vec4 vCol; varying float vF; varying float vP; void main(){ vec4 a=texture2D(map,vUv), b=texture2D(map2,vUv); vec4 t=vP<.5?a:b; if(t.a<.004) discard; gl_FragColor=vec4(mix(t.rgb*vCol.rgb,vec3(1.,.95,.84),vF),t.a*vCol.a); }',
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  /** Thêm tập hình thứ hai (các trò tải sau), vẽ chung một lượt với tập đầu */
  addPage(p: { w: number; h: number; frames: Record<string, FrameRow> }, tex: THREE.Texture) { this.W2 = p.w; this.H2 = p.h; for (const k in p.frames) this.atlas.frames[k] = [...(p.frames[k]!.slice(0, 7) as [number, number, number, number, number, number, number]), 1]; this.mat.uniforms.map2!.value = tex; }
  has(f: string) { return f in this.atlas.frames; }
  push(d: Draw) { if (this.list.length < MAX) this.list.push(d); }
  flush() {
    const { frames, w: W1, h: H1 } = this.atlas;
    this.list.sort((a, b) => a.z - b.z);
    let n = 0;
    for (const d of this.list) {
      const r = frames[d.f]; if (!r) continue;
      const [x, y, w, h, ox, oy, fs, page = 0] = r, W = page ? this.W2 : W1, H = page ? this.H2 : H1, kx = d.s * (d.sx ?? 1), ky = d.s * (d.sy ?? 1), c = Math.cos(d.rot ?? 0), s = Math.sin(d.rot ?? 0), py = d.piv ?? 0;
      const x0 = -ox * kx, x1 = (w / fs - ox) * kx, y0 = (-oy + py) * ky, y1 = (h / fs - oy + py) * ky, i = n * 8, X = d.x, Y = d.y - py * ky;
      const P = this.pos; P[i] = X + x0 * c - y0 * s; P[i + 1] = Y + x0 * s + y0 * c; P[i + 2] = X + x1 * c - y0 * s; P[i + 3] = Y + x1 * s + y0 * c; P[i + 4] = X + x1 * c - y1 * s; P[i + 5] = Y + x1 * s + y1 * c; P[i + 6] = X + x0 * c - y1 * s; P[i + 7] = Y + x0 * s + y1 * c;
      const u0 = x / W, u1 = (x + w) / W, v0 = 1 - y / H, v1 = 1 - (y + h) / H, U = this.uv; U[i] = u0; U[i + 1] = v0; U[i + 2] = u1; U[i + 3] = v0; U[i + 4] = u1; U[i + 5] = v1; U[i + 6] = u0; U[i + 7] = v1;
      const t = d.tint; for (let k = 0; k < 4; k++) { const j = n * 16 + k * 4; this.col[j] = t?.[0] ?? 1; this.col[j + 1] = t?.[1] ?? 1; this.col[j + 2] = t?.[2] ?? 1; this.col[j + 3] = d.a ?? 1; this.fl[n * 4 + k] = d.flash ?? 0; this.pg[n * 4 + k] = page; }
      n++;
    }
    this.list.length = 0;
    this.geo.setDrawRange(0, n * 6);
    for (const a of this.attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4 * a.itemSize); a.needsUpdate = true; }
  }
}
