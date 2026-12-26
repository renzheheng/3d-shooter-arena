/**
 * world_decor.js —— 地图装饰层（纯视觉，绝不产生 collider）
 *
 * 由 client.html 在 buildWorld() 之后调用：
 *   const WORLD = buildWorld(scene);
 *   decorateWorld(THREE, scene, WORLD);
 *
 * 规则：只依据已有 collider 的包围盒补细节（压顶 / 踢脚 / 护角 / 木纹压条 / 檐口 / 分缝 / 壁灯），
 * 外凸最多 0.15m，不写入 colliders，不影响服务端判定与子弹。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.decorateWorld = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  // 同一个几何体反复用，避免上百个 BoxGeometry
  function makePool(THREE) {
    const cache = new Map();
    return function boxGeo(w, h, d) {
      const k = w.toFixed(3) + '|' + h.toFixed(3) + '|' + d.toFixed(3);
      let g = cache.get(k);
      if (!g) { g = new THREE.BoxGeometry(w, h, d); cache.set(k, g); }
      return g;
    };
  }

  function decorateWorld(THREE, scene, world) {
    if (!THREE || !scene || !world || !world.colliders) return { added: 0 };
    const boxGeo = makePool(THREE);

    const MAT = {
      cornice: new THREE.MeshStandardMaterial({ color: 0x6d7480, roughness: 0.8, metalness: 0.16 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x8a6a41, roughness: 0.95 }),
      lamp: new THREE.MeshStandardMaterial({ color: 0xffe6b0, emissive: 0xffc76b, emissiveIntensity: 0.9, roughness: 0.6 }),
      lampArm: new THREE.MeshStandardMaterial({ color: 0x2f363f, roughness: 0.7, metalness: 0.5 })
    };

    // 装饰件颜色 = 掩体自身颜色的"暗一档"，不另起一套冷灰，整体才是一体的
    const toneCache = new Map();
    const tone = (col, k, rough, metal) => {
      const key = col.getHex() + '|' + k + '|' + rough + '|' + metal;
      let m = toneCache.get(key);
      if (!m) {
        const c2 = col.clone().multiplyScalar(k);
        m = new THREE.MeshStandardMaterial({ color: c2, roughness: rough, metalness: metal });
        toneCache.set(key, m);
      }
      return m;
    };

    let added = 0;
    const put = (w, h, d, x, y, z, mat) => {
      const m = new THREE.Mesh(boxGeo(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = false;
      m.receiveShadow = true;
      scene.add(m);
      added++;
      return m;
    };

    // 色相轻微抖动：让每个方盒不再是同一块死板的颜色
    const jitter = (c, k) => {
      const col = new THREE.Color(c);
      const hsl = {};
      col.getHSL(hsl);
      col.setHSL(
        (hsl.h + k * 0.02 + 1) % 1,
        Math.max(0, Math.min(1, hsl.s + k * 0.06)),
        Math.max(0.05, Math.min(0.92, hsl.l + k * 0.05))
      );
      return col;
    };

    for (const c of world.colliders) {
      const w = c.max.x - c.min.x;
      const d = c.max.z - c.min.z;
      const h = c.max.y - c.min.y;
      const cx = (c.min.x + c.max.x) / 2;
      const cz = (c.min.z + c.max.z) / 2;
      const lowStep = c.steppable && h <= 0.7;           // 0.6m 可踏步小箱
      if (c.steppable && !lowStep) continue;             // 楼梯不装饰（会被踩，容易穿模）
      if (w < 0.25 || d < 0.25 || h < 0.45) continue;    // 太薄太矮的跳过
      if (h > 40) continue;                              // 异常体块跳过

      const big = (w > 40 || d > 40);                    // 边界大墙
      const tall = h > 2.2;                              // 建筑墙 / 高箱 / 主楼
      const low = h <= 1.9;                              // 矮掩体 / 箱子

      // 这个体块自己的颜色（带一点点抖动），所有装饰件都从它派生出来
      const kTint = ((Math.round(cx * 7 + cz * 13) % 100) / 100) - 0.5;
      const bodyCol = (c.mesh && c.mesh.material && c.mesh.material.color)
        ? jitter(c.mesh.material.color.getHex(), kTint)
        : new THREE.Color(0x9a9b9d);
      const capMat = big ? tone(bodyCol, 0.44, 0.78, 0.22)
        : (tall ? tone(bodyCol, 0.56, 0.8, 0.18) : tone(bodyCol, 0.74, 0.86, 0.08));
      const plinthMat = tone(bodyCol, 0.60, 0.95, 0);
      const trimMat = tone(bodyCol, 0.52, 0.55, 0.35);
      const seamMat = tone(bodyCol, 0.42, 1, 0);

      // 可踏步小箱：只加"内嵌"顶面木纹，一点也不往外、不往上长，
      // 免得看到的箱子比撞到的碰撞体大一圈（视觉与碰撞必须齐平）
      if (lowStep) {
        put(w - 0.06, 0.03, d - 0.06, cx, c.max.y - 0.016, cz, MAT.wood);
        put(w - 0.16, 0.02, d - 0.16, cx, c.max.y - 0.006, cz, capMat);
        continue;
      }

      // 1) 顶部压顶：给每个体块一顶"帽子"
      const capT = big ? 0.16 : (tall ? 0.14 : 0.10);
      put(w + (big ? 0.24 : 0.10), capT, d + (big ? 0.24 : 0.10),
          cx, c.max.y + capT / 2 - 0.01, cz, capMat);

      // 2) 底部踢脚（内缩，不超出碰撞体）
      if (h > 0.7) {
        put(w - 0.02, 0.14, d - 0.02, cx, c.min.y + 0.07, cz, plinthMat);
      }

      // 3) 矮掩体：顶部木纹压条（箱子/木托盘的感觉）+ 中间一圈环箍（内缩）
      if (low && w >= 0.9 && d >= 0.9) {
        const n = 3;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          if (w >= d) put(w * 0.88, 0.045, 0.07, cx, c.max.y + 0.055, c.min.z + d * t, MAT.wood);
          else put(0.07, 0.045, d * 0.88, c.min.x + w * t, c.max.y + 0.055, cz, MAT.wood);
        }
        if (h >= 1.0) put(w - 0.02, 0.06, d - 0.02, cx, c.min.y + h * 0.52, cz, tone(bodyCol, 0.66, 0.7, 0.28));
      }

      // 4) 建筑墙：四角护角 + 腰线
      if (tall && !big && w > 0.6 && d > 0.6) {
        const e = 0.075, hh = Math.min(h, 4.2);
        const ys = c.min.y + hh / 2;
        put(e, hh, e, c.min.x + e / 2, ys, c.min.z + e / 2, trimMat);
        put(e, hh, e, c.max.x - e / 2, ys, c.min.z + e / 2, trimMat);
        put(e, hh, e, c.min.x + e / 2, ys, c.max.z - e / 2, trimMat);
        put(e, hh, e, c.max.x - e / 2, ys, c.max.z - e / 2, trimMat);
        if (h > 3.4) put(w + 0.05, 0.07, d + 0.05, cx, c.min.y + h * 0.55, cz, trimMat);
      }

      // 5) 大边界墙：檐口 + 竖向分缝 + 壁灯
      if (big) {
        const along = w > d ? 'x' : 'z';
        const len = along === 'x' ? w : d;
        const step = 8;
        const nSeam = Math.max(1, Math.floor(len / step));
        for (let i = 1; i <= nSeam; i++) {
          const off = -len / 2 + (len * i) / (nSeam + 1);
          if (along === 'x') put(0.10, h * 0.9, d + 0.02, cx + off, c.min.y + h * 0.45, cz, seamMat);
          else put(w + 0.02, h * 0.9, 0.10, cx, c.min.y + h * 0.45, cz + off, seamMat);
        }
        // 壁灯
        const nLamp = Math.max(1, Math.floor(len / 18));
        for (let i = 0; i < nLamp; i++) {
          const off = -len / 2 + (len * (i + 0.5)) / nLamp;
          const lx = along === 'x' ? cx + off : cx;
          const lz = along === 'x' ? cz : cz + off;
          // 只朝地图内侧伸灯
          const inward = along === 'x'
            ? (cz > 0 ? -1 : 1) * (d / 2 + 0.12)
            : (cx > 0 ? -1 : 1) * (w / 2 + 0.12);
          if (along === 'x') {
            put(0.06, 0.06, 0.26, lx, c.min.y + 3.1, lz + inward / 2, MAT.lampArm);
            put(0.20, 0.12, 0.20, lx, c.min.y + 3.02, lz + inward, MAT.lamp);
          } else {
            put(0.26, 0.06, 0.06, lx + inward / 2, c.min.y + 3.1, lz, MAT.lampArm);
            put(0.20, 0.12, 0.20, lx + inward, c.min.y + 3.02, lz, MAT.lamp);
          }
        }
      }

      // 6) 原体块颜色微随机（和上面的装饰件用同一个抖动值，保证同色系）
      if (c.mesh && c.mesh.material && c.mesh.material.color && !c.mesh.userData._tinted) {
        c.mesh.material = c.mesh.material.clone();
        c.mesh.material.color.copy(bodyCol);
        c.mesh.userData._tinted = true;
      }
    }

    return { added };
  }

  return decorateWorld;
});
