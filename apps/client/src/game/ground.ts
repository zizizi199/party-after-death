import * as THREE from 'three';
import topUrl from '../assets/ban-co.webp';
import waterUrl from '../assets/ban-co-nuoc.webp';
import sideUrl from '../assets/ban-co-vien.webp';

/** Khung nhìn của lớp hình dựng đứng khi đang ở bàn cờ 3D: cao 10 đơn vị, tâm ở giữa màn hình */
export const VIEW = 10;
const FOV = 30, TAN = Math.tan((FOV / 2) * (Math.PI / 180));
export interface Look { x: number; y: number; /** Khoảng cách */ d: number; /** Góc chúc xuống và góc xoay, radian */ pitch: number; yaw: number }

/**
 * Bàn cờ 3D kiểu sách dựng hình: mặt đất là tranh trải lên mặt phẳng thật, viền xếp chồng thành độ dày, máy quay phối cảnh.
 * Nhân vật, nhà cửa vẫn là sprite của `Batch`: `at` đổi một điểm trên mặt đất ra chỗ đứng và cỡ trên màn hình.
 */
export class Ground {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(FOV, 1, 1, 160);
  look: Look = { x: 0, y: 0, d: 40, pitch: 0.95, yaw: 0 }; ready = false;
  private asp = 1; private ex = 0; private ey = 0; private ez = 0; private water!: THREE.Texture; private v = new THREE.Vector3();
  constructor() { this.scene.fog = new THREE.Fog(0x6a35a0, 48, 105); }
  async load(get: (u: string) => Promise<THREE.Texture>, w: number, h: number, tile: number, aniso: number) {
    const [top, side, water] = await Promise.all([get(topUrl), get(sideUrl), get(waterUrl)]); this.water = water; water.wrapS = water.wrapT = THREE.RepeatWrapping; water.repeat.set(150 / tile, 150 / tile); for (const t of [top, side, water]) t.anisotropy = aniso;
    const plane = (i: number, y: number, sw: number, sh: number, o: THREE.MeshBasicMaterialParameters, dx = 0, dz = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true, ...o })); m.rotation.x = -Math.PI / 2; m.position.set(dx, y, dz); m.renderOrder = i; this.scene.add(m); };
    plane(0, -0.62, 150, 150, { map: water, transparent: false }); plane(1, -0.6, w, h, { map: side, color: 0x1c1124, opacity: 0.42 }, 0.28, 0.4);
    // từ dưới lên: nét mực đáy, rồi thành đá sáng dần
    [[-0.5, 0x1c1124], [-0.42, 0x5a3468], [-0.28, 0x684078], [-0.14, 0x774d85]].forEach(([y, c], i) => plane(2 + i, y!, w * (i ? 1 : 1.004), h * (i ? 1 : 1.006), { map: side, color: c }));
    plane(9, 0, w, h, { map: top }); this.ready = true;
  }
  /** Gọi mỗi khung trước khi vẽ. `ox`, `oy` là độ rung. */
  aim(asp: number, time: number, ox = 0, oy = 0) {
    const l = this.look, c = Math.cos(l.pitch); this.asp = asp; this.cam.aspect = asp; this.ex = l.x + Math.sin(l.yaw) * c * l.d + ox; this.ey = Math.sin(l.pitch) * l.d + oy; this.ez = l.y + Math.cos(l.yaw) * c * l.d;
    (this.scene.fog as THREE.Fog).near = l.d * 1.3; (this.scene.fog as THREE.Fog).far = l.d * 2.6; this.cam.far = l.d * 4; this.cam.position.set(this.ex, this.ey, this.ez); this.cam.lookAt(l.x + ox, oy, l.y); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); if (this.water) this.water.offset.set(time * 0.006, Math.sin(time * 0.3) * 0.004);
  }
  /** Điểm (x, y) trên bàn cờ, cao `h`: toạ độ màn hình của lớp sprite, tỉ lệ, độ gần (càng gần càng lớn) */
  at(x: number, y: number, h = 0): [number, number, number, number] {
    const v = this.v.set(x, h, y).applyMatrix4(this.cam.matrixWorldInverse), dz = Math.max(0.5, -v.z), k = VIEW / (2 * dz * TAN); return [v.x * k, -v.y * k, k, this.look.d - dz];
  }
  /** Chỗ trên bàn cờ ứng với một điểm chạm */
  pick(X: number, Y: number): [number, number] {
    const v = this.v.set((X * 2) / (VIEW * this.asp), (-Y * 2) / VIEW, 0.5).unproject(this.cam), t = this.ey / Math.max(0.001, this.ey - v.y); return [this.ex + (v.x - this.ex) * t, this.ez + (v.z - this.ez) * t];
  }
  /** Khoảng cách để thấy trọn một vùng rộng `w`, sâu `h` trên mặt đất */
  fit(w: number, h: number, asp: number, pitch: number) { return Math.max(w / (2 * TAN * asp), (h * Math.sin(pitch)) / (2 * TAN)); }
}
