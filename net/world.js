/**
 * world.js —— 地图模块（自动生成，请勿手改）
 * 来源：game.html（第 626-685、686-860 行原样抽取）
 * 生成命令：node net/gen_world.js
 *
 * 浏览器与 Node 共用：视觉 mesh 照常创建，碰撞数据 colliders/PLATFORMS/HOUSES 完全一致
 * 导出：buildWorld(THREE, scene) -> { colliders, PLATFORMS, HOUSES, HOUSE_FOOTPRINTS, MAP_HALF, scene }
 */
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    let THREE;
    try { THREE = require('../three.min.js'); }
    catch (e) { THREE = require('three'); }
    module.exports = factory(THREE);
  } else {
    root.buildWorld = factory(root.THREE);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (THREE) {

function buildWorld(scene) {
  if (!scene) scene = new THREE.Scene();
  const MAP_HALF = 78;
  const rand = (a,b)=> a + Math.random()*(b-a);
const randi = (a,b)=> Math.floor(rand(a,b+1));
const clamp = (v,a,b)=> v<a?a:(v>b?b:v);
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const vec3 = (x,y,z)=> new THREE.Vector3(x,y,z);

  // 地面（只有浏览器有 document，Node 端跳过）
  if (typeof document !== 'undefined') {
// 地面
function makeGroundTexture(){
  const c = document.createElement('canvas'); c.width=c.height=256;
  const g = c.getContext('2d');
  g.fillStyle = '#7fb069'; g.fillRect(0,0,256,256);
  g.strokeStyle='rgba(70,110,60,.5)'; g.lineWidth=2;
  for(let i=0;i<=4;i++){
    g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,256); g.stroke();
    g.beginPath(); g.moveTo(0,i*64); g.lineTo(256,i*64); g.stroke();
  }
  for(let i=0;i<260;i++){ g.fillStyle='rgba(40,80,40,.25)'; g.fillRect(rand(0,256),rand(0,256),3,3); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40,40);
  return t;
}
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(MAP_HALF*2, MAP_HALF*2),
  new THREE.MeshStandardMaterial({ map:makeGroundTexture(), roughness:1 })
);
ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);
  }

const colliders = [];

// 边界墙
const WALL_MAT = new THREE.MeshStandardMaterial({ color:0x3a4458, roughness:0.9 });
function addWall(x,z,w,d){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,4,d), WALL_MAT);
  m.position.set(x,2,z); m.castShadow=true; m.receiveShadow=true; scene.add(m);
  colliders.push(boxFromMesh(m));
}
addWall(0, -MAP_HALF-3, MAP_HALF*2+6, 3);   // 南
addWall(0, MAP_HALF+3, MAP_HALF*2+6, 3);    // 北
addWall(-MAP_HALF-3, 0, 3, MAP_HALF*2+6);   // 西
addWall(MAP_HALF+3, 0, 3, MAP_HALF*2+6);    // 东

function boxFromMesh(m){
  const b = new THREE.Box3().setFromObject(m);
  return { mesh:m, min:b.min, max:b.max, box:b, top:b.max.y };
}

// 掩体（全图上下、左右对称）
const COVER_DEFS = [
  // 中路主楼（中心）
  {x:0,z:0,w:5,d:5,h:2.4},
  // 中心四角掩体
  {x:8,z:4,w:2.4,d:2.4,h:1.4}, {x:-8,z:4,w:2.4,d:2.4,h:1.4},
  {x:8,z:-4,w:2.4,d:2.4,h:1.4}, {x:-8,z:-4,w:2.4,d:2.4,h:1.4},
  // 两侧箱区
  {x:14,z:16,w:3,d:1.6,h:1.3}, {x:-14,z:16,w:3,d:1.6,h:1.3},
  {x:14,z:-16,w:3,d:1.6,h:1.3}, {x:-14,z:-16,w:3,d:1.6,h:1.3},
  {x:14,z:22,w:1.6,d:3,h:1.3}, {x:-14,z:22,w:1.6,d:3,h:1.3},
  {x:14,z:-22,w:1.6,d:3,h:1.3}, {x:-14,z:-22,w:1.6,d:3,h:1.3},
  {x:20,z:8,w:2,d:2,h:1.5}, {x:-20,z:8,w:2,d:2,h:1.5},
  {x:20,z:-8,w:2,d:2,h:1.5}, {x:-20,z:-8,w:2,d:2,h:1.5},
  {x:24,z:26,w:2.4,d:2.4,h:1.3}, {x:-24,z:26,w:2.4,d:2.4,h:1.3},
  {x:24,z:-26,w:2.4,d:2.4,h:1.3}, {x:-24,z:-26,w:2.4,d:2.4,h:1.3},
  {x:30,z:10,w:2,d:2,h:1.5}, {x:-30,z:10,w:2,d:2,h:1.5},
  {x:30,z:-10,w:2,d:2,h:1.5}, {x:-30,z:-10,w:2,d:2,h:1.5},
  // 通道掩体（轴上）
  {x:0,z:22,w:6,d:1.4,h:1.25}, {x:0,z:-22,w:6,d:1.4,h:1.25},
  {x:22,z:0,w:1.4,d:6,h:1.25}, {x:-22,z:0,w:1.4,d:6,h:1.25},
  // 高箱
  {x:12,z:18,w:2,d:2,h:2.6}, {x:-12,z:18,w:2,d:2,h:2.6},
  {x:12,z:-18,w:2,d:2,h:2.6}, {x:-12,z:-18,w:2,d:2,h:2.6},
  {x:38,z:38,w:2,d:2,h:1.5}, {x:-38,z:38,w:2,d:2,h:1.5},
  {x:38,z:-38,w:2,d:2,h:1.5}, {x:-38,z:-38,w:2,d:2,h:1.5},
  {x:42,z:30,w:2,d:2,h:1.5}, {x:-42,z:30,w:2,d:2,h:1.5},
  {x:42,z:-30,w:2,d:2,h:1.5}, {x:-42,z:-30,w:2,d:2,h:1.5},
];
const COVER_COLORS = [0x9a7b4f, 0x8a6d45, 0x6e8f5a, 0x777d8a, 0x5a6b7a];
COVER_DEFS.forEach(cd=>{
  const m = new THREE.Mesh(new THREE.BoxGeometry(cd.w, cd.h, cd.d),
    new THREE.MeshStandardMaterial({ color: pick(COVER_COLORS), roughness:0.9 }));
  m.position.set(cd.x, cd.h/2, cd.z);
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
  colliders.push(boxFromMesh(m));
});

// ============================================================
//  房屋建筑（一楼空心可通行·南北双门；二楼平台与楼梯；二楼跳下有坠落伤害）
// ============================================================

const PLATFORMS = []; // 可站立平台 {x,z,w,d,top}（地面视为 top=0）
const HOUSE_FOOTPRINTS = []; // 用于小地图绘制
const HOUSES = []; // 屋顶狙击导航点
const H_WALL   = new THREE.MeshStandardMaterial({ color:0xc9b18a, roughness:0.95 });
const H_WALL2  = new THREE.MeshStandardMaterial({ color:0x9a7a4f, roughness:0.95 });
const H_ROOF   = new THREE.MeshStandardMaterial({ color:0x8a3f35, roughness:0.9 });
const H_FLOOR  = new THREE.MeshStandardMaterial({ color:0x8f7a55, roughness:0.95 });
const H_WIN    = new THREE.MeshStandardMaterial({ color:0x3a4a5a, roughness:0.6, metalness:0.2 });

function addHouse(hx, hz, W, D){
  const FL2 = 3.0, wallT = 0.5, groundH = 2.2, wallTop = FL2 + 0.4; // groundH=2.2：加高门洞，1.85高的角色可正常通过
  const dir = hz < 0 ? 1 : -1; // 楼梯朝向地图中心
  HOUSE_FOOTPRINTS.push({ x:hx, z:hz, w:W, d:D });

  const wallH = wallTop - groundH;
  const wallCY = groundH + wallH/2;
  const segGround = (x, z, w, d)=>{
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, groundH, d), H_WALL);
    m.position.set(x, groundH/2, z);
    m.castShadow=true; m.receiveShadow=true; scene.add(m);
    colliders.push(boxFromMesh(m));
  };
  const segUpper = (x, z, w, d)=>{
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), H_WALL2);
    m.position.set(x, wallCY, z);
    m.castShadow=true; m.receiveShadow=true; scene.add(m);
    colliders.push(boxFromMesh(m));
  };
  const win = (x,y,z,ww,hh)=>{ const w=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,0.12), H_WIN); w.position.set(x,y,z); scene.add(w); };

  const south = hz + D/2, north = hz - D/2;
  const doorW = 3.0, doorSeg = (W-doorW)/2, segOff = (W+doorW)/4;
  // 一楼墙体（0→groundH）：南北各留一扇门洞 → 两扇门可通行
  segGround(hx-segOff, south, doorSeg, wallT);   // 南墙左段
  segGround(hx+segOff, south, doorSeg, wallT);   // 南墙右段
  segGround(hx-segOff, north, doorSeg, wallT);   // 北墙左段
  segGround(hx+segOff, north, doorSeg, wallT);   // 北墙右段
  segGround(hx-W/2, hz, wallT, D);   // 西墙
  segGround(hx+W/2, hz, wallT, D);   // 东墙

  // 二楼墙体（groundH→wallTop）：北/西/东三面，楼梯侧（朝中心）开放
  const openZ = hz + dir*(D/2), shutZ = hz - dir*(D/2);  // 楼梯侧 / 背面（随 dir 镜像）
  segUpper(hx-W/2, hz, wallT, D);
  segUpper(hx+W/2, hz, wallT, D);
  // 窗户
  win(hx, 2.25, shutZ + (shutZ > hz ? 0.1 : -0.1), 1.1, 0.7);
  win(hx-W/2+0.07, 2.25, hz, 0.7, 1.1);
  win(hx+W/2-0.07, 2.25, hz, 0.7, 1.1);

  // 二楼平台（可站立）
  PLATFORMS.push({ x:hx, z:hz, w:W, d:D, top:FL2 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, D), H_FLOOR);
  slab.position.set(hx, FL2-0.07, hz); slab.receiveShadow=true; scene.add(slab);

  // 楼梯（楼梯侧靠内、避开一楼东墙，从地面到二楼）
  const stepW=3.0, stepD=1.0, steps=6;
  const sx = hx + W/2 - 2.0;  // 让开 3m 门洞（原 hx+1.0 会压住门洞右半）
  for(let i=0;i<steps;i++){
    const top = FL2 - i*0.5;               // 3.0, 2.5, ..., 0.5
    const sz = hz + dir*(D/2 + 0.5 + i*1.0);
    const sm = new THREE.Mesh(new THREE.BoxGeometry(stepW, Math.max(0.12,top), stepD), H_ROOF);
    sm.position.set(sx, Math.max(0.12,top)/2, sz);
    sm.castShadow=true; sm.receiveShadow=true; scene.add(sm);
    const sc = boxFromMesh(sm); sc.steppable=true; colliders.push(sc);
    PLATFORMS.push({ x:sx, z:sz, w:stepW, d:stepD, top });
  }

  // 二楼楼梯侧墙：楼梯正上方留 2.6m 登楼口，其余封实；背面整面封实
  const sw = 2.6, sL = sx - sw/2, sR = sx + sw/2;
  segUpper((hx - W/2 + sL)/2, openZ, sL - (hx - W/2), wallT);
  segUpper((sR + hx + W/2)/2, openZ, (hx + W/2) - sR, wallT);
  segUpper(hx, shutZ, W, wallT);

  // 屋顶狙击导航点
  HOUSES.push({
    x:hx, z:hz, W, D, dir, stairX:sx,
    platformSpot: vec3(hx, FL2, hz),
    roofStairEdge: vec3(sx, FL2, hz + dir*(D/2 - 0.4)),
    stairBase: vec3(sx, 0, hz + dir*(D/2 + steps*1.0 + 1.2)),
  });
}

// 四栋房屋（上下左右对称），均带二楼+楼梯，一楼双门可通行
addHouse(-55, -12, 11, 9);
addHouse( 55, -12, 11, 9);
addHouse(-55,  12, 11, 9);
addHouse( 55,  12, 11, 9);

// 大型建筑：占地更大（一楼双门可通行）、二楼平台+楼梯（人机可上，高度与人机爬楼逻辑兼容）、
// 二楼后部立实心塔楼与塔尖增强"大型"观感；上下左右对称布局
function addLargeBuilding(hx, hz, W, D){
  const FL2 = 3.0, wallT = 0.5, groundH = 2.2, wallTop = FL2 + 0.4;
  const dir = hz < 0 ? 1 : -1; // 楼梯朝地图中心
  HOUSE_FOOTPRINTS.push({ x:hx, z:hz, w:W, d:D });

  const wallH = wallTop - groundH;
  const wallCY = groundH + wallH/2;
  const segGround = (x, z, w, d)=>{
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, groundH, d), H_WALL);
    m.position.set(x, groundH/2, z);
    m.castShadow=true; m.receiveShadow=true; scene.add(m);
    colliders.push(boxFromMesh(m));
  };
  const segUpper = (x, z, w, d)=>{
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), H_WALL2);
    m.position.set(x, wallCY, z);
    m.castShadow=true; m.receiveShadow=true; scene.add(m);
    colliders.push(boxFromMesh(m));
  };
  const win = (x,y,z,ww,hh)=>{ const w=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,0.12), H_WIN); w.position.set(x,y,z); scene.add(w); };

  const south = hz + D/2, north = hz - D/2;
  const doorW = 4.0, doorSeg = (W-doorW)/2, segOff = (W+doorW)/4;
  // 一楼墙体：南北各留更宽门洞 → 双门可通行
  segGround(hx-segOff, south, doorSeg, wallT);
  segGround(hx+segOff, south, doorSeg, wallT);
  segGround(hx-segOff, north, doorSeg, wallT);
  segGround(hx+segOff, north, doorSeg, wallT);
  segGround(hx-W/2, hz, wallT, D);
  segGround(hx+W/2, hz, wallT, D);

  // 二楼墙体：北/西/东三面，中心侧（楼梯侧）开放
  const openZ = hz + dir*(D/2), shutZ = hz - dir*(D/2);  // 楼梯侧 / 背面（随 dir 镜像）
  segUpper(hx-W/2, hz, wallT, D);
  segUpper(hx+W/2, hz, wallT, D);
  // 窗户
  win(hx, 2.25, shutZ + (shutZ > hz ? 0.1 : -0.1), 1.4, 0.7);
  win(hx-W/2+0.07, 2.25, hz, 0.9, 1.1);
  win(hx+W/2-0.07, 2.25, hz, 0.9, 1.1);

  // 二楼平台（可站立）
  PLATFORMS.push({ x:hx, z:hz, w:W, d:D, top:FL2 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, D), H_FLOOR);
  slab.position.set(hx, FL2-0.07, hz); slab.receiveShadow=true; scene.add(slab);

  // 楼梯（复用房子参数，从地面到二楼）
  const stepW=3.0, stepD=1.0, steps=6;
  const sx = hx + W/2 - 3.0;
  for(let i=0;i<steps;i++){
    const top = FL2 - i*0.5;
    const sz = hz + dir*(D/2 + 0.5 + i*1.0);
    const sm = new THREE.Mesh(new THREE.BoxGeometry(stepW, Math.max(0.12,top), stepD), H_ROOF);
    sm.position.set(sx, Math.max(0.12,top)/2, sz);
    sm.castShadow=true; sm.receiveShadow=true; scene.add(sm);
    const sc = boxFromMesh(sm); sc.steppable=true; colliders.push(sc);
    PLATFORMS.push({ x:sx, z:sz, w:stepW, d:stepD, top });
  }

  // 二楼楼梯侧墙：留 2.6m 登楼口，其余封实；背面整面封实
  const sw2 = 2.6, sL2 = sx - sw2/2, sR2 = sx + sw2/2;
  segUpper((hx - W/2 + sL2)/2, openZ, sL2 - (hx - W/2), wallT);
  segUpper((sR2 + hx + W/2)/2, openZ, (hx + W/2) - sR2, wallT);
  segUpper(hx, shutZ, W, wallT);

  // 大型装饰塔楼：二楼后部实心塔（遮挡与视觉高度），避开平台中央架枪点与楼梯侧
  const towerW = 4.5, towerH = 3.0;
  const tbz = hz - dir*D*0.3; // 靠背墙侧（平台范围内）
  const tower = new THREE.Mesh(new THREE.BoxGeometry(towerW, towerH, towerW), H_WALL2);
  tower.position.set(hx, FL2 + 0.14 + towerH/2, tbz);
  tower.castShadow=true; tower.receiveShadow=true; scene.add(tower);
  colliders.push(boxFromMesh(tower)); // 塔楼实心（挡子弹/移动，不可站立）
  const spire = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.8), H_ROOF);
  spire.position.set(hx, FL2 + 0.14 + towerH + 0.6, tbz);
  spire.castShadow=true; scene.add(spire);

  // 屋顶狙击导航点（复用结构，人机可上大型建筑屋顶）
  HOUSES.push({
    x:hx, z:hz, W, D, dir, stairX:sx,
    platformSpot: vec3(hx, FL2, hz),
    roofStairEdge: vec3(sx, FL2, hz + dir*(D/2 - 0.4)),
    stairBase: vec3(sx, 0, hz + dir*(D/2 + steps*1.0 + 1.2)),
  });
}

// 四栋大型建筑（上下左右对称）
addLargeBuilding(-55, -30, 18, 13);
addLargeBuilding( 55, -30, 18, 13);
addLargeBuilding(-55,  30, 18, 13);
addLargeBuilding( 55,  30, 18, 13);

// 队伍基地装饰
function addBase(x,z,color){
  const mat = new THREE.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:0.35 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(8,0.35,8), mat);
  m.position.set(x,0.18,z); scene.add(m);
}
addBase(-52,-52, 0x2f6bff); addBase(52,52, 0xff3b3b);

  // ============================================================
  //  追加地形（联机版）：高掩体 + 攀爬箱组（小箱 0.6 → 大箱 1.2）
  // ============================================================
  const EXTRA_HIGH = [
    { x: -42, z: 0,    w: 4.0, d: 1.0, h: 2.6 },
    { x:  42, z: 0,    w: 4.0, d: 1.0, h: 2.6 },
    { x: 0,   z: 44,   w: 1.0, d: 4.0, h: 2.6 },
    { x: 0,   z: -44,  w: 1.0, d: 4.0, h: 2.6 },
    { x: -16, z: 0,    w: 1.0, d: 3.2, h: 2.2 },
    { x:  16, z: 0,    w: 1.0, d: 3.2, h: 2.2 },
    { x: -26, z: 20,   w: 3.0, d: 1.0, h: 2.4 },
    { x:  26, z: -20,  w: 3.0, d: 1.0, h: 2.4 }
  ];
  const EXTRA_CLIMB = [
    { bx: -10, bz:  34,   bw: 3.2, bd: 2.4, sx: -10,   sz:  31.98, sw: 1.6, sd: 1.5 },
    { bx:  10, bz: -34,   bw: 3.2, bd: 2.4, sx:  10,   sz: -31.98, sw: 1.6, sd: 1.5 },
    { bx:  34, bz:  14,   bw: 2.4, bd: 3.2, sx:  31.98, sz: 14,   sw: 1.5, sd: 1.6 },
    { bx: -34, bz: -14,   bw: 2.4, bd: 3.2, sx: -31.98, sz: -14,  sw: 1.5, sd: 1.6 },
    { bx:  20, bz:  32,   bw: 3.0, bd: 2.4, sx:  20,   sz:  29.98, sw: 1.6, sd: 1.5 },
    { bx: -20, bz: -32,   bw: 3.0, bd: 2.4, sx: -20,   sz: -29.98, sw: 1.6, sd: 1.5 }
  ];
  function addExtraBox(x, z, w, d, h, col, steppable) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
    m.position.set(x, h / 2, z);
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const c = boxFromMesh(m);
    if (steppable) {
      // 0.6m 小箱：和楼梯一样标 steppable，走路能直接踏上去（≤MAX_STEP 0.65）
      // 同时把顶面登记进 PLATFORMS，重力系统才会把脚抬到 0.6 —— 两处必须成对，否则会穿模
      c.steppable = true;
      PLATFORMS.push({ x: x, z: z, w: w, d: d, top: h });
    }
    colliders.push(c);
  }
  EXTRA_HIGH.forEach(c => addExtraBox(c.x, c.z, c.w, c.d, c.h, 0x6b7480));
  EXTRA_CLIMB.forEach(c => {
    addExtraBox(c.bx, c.bz, c.bw, c.bd, 1.2, 0x8a6d45);            // 大箱：实心，要从小箱上跳上去
    addExtraBox(c.sx, c.sz, c.sw, c.sd, 0.6, 0x9a7b4f, true);      // 小箱：可踏步，走上去
  });

  return { colliders, PLATFORMS, HOUSES, HOUSE_FOOTPRINTS, COVER_DEFS, MAP_HALF, scene };
}

  return buildWorld;
});
