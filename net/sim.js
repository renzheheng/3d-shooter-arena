/**
 * sim.js —— 战斗模拟层（由 gen_sim.js 生成，请勿手改）
 * 来源：game.html 原样抽取；不含渲染与 DOM，事件输出给客户端
 */
'use strict';
const THREE = require('../three.min.js');
const buildWorld = require('./world.js');

const _noop = () => {};
function makeCanvas2d() {
  return new Proxy({}, {
    get(t, k) {
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern')
        return () => ({ addColorStop: _noop });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (k === 'canvas') return { width: 64, height: 64 };
      return () => null;
    }
  });
}

/** 创建一局模拟 */
function createSim() {
  // ================= 世界 =================
  const W = buildWorld();
  const scene = W.scene;
  const colliders = W.colliders;
  const PLATFORMS = W.PLATFORMS;
  const HOUSES = W.HOUSES;
  const HOUSE_FOOTPRINTS = W.HOUSE_FOOTPRINTS;
  const COVER_DEFS = W.COVER_DEFS;
  const MAP_HALF = W.MAP_HALF;
  // 与 game.html 一致的基础常量（MAP_HALF 由 world 模块提供）
  const WIN_SCORE = 30;
  const PLAYER_HP = 100;

  // ================= 浏览器对象替身 =================
  const fakeEl = () => ({
    style: {}, className: '', innerHTML: '', children: [],
    appendChild: _noop, removeChild: _noop, setAttribute: _noop, addEventListener: _noop
  });
  const document = {
    getElementById: fakeEl,
    querySelector: fakeEl,
    createElement: () => ({ style: {}, width: 64, height: 64, getContext: makeCanvas2d, appendChild: _noop }),
    exitPointerLock: _noop,
    addEventListener: _noop,
    body: { appendChild: _noop }
  };
  const SND = new Proxy({}, { get: () => _noop });
  const camera = {
    fov: 75, updateProjectionMatrix: _noop,
    position: { set: _noop, copy: _noop },
    rotation: { set: _noop },
    getWorldDirection: v => v,
    getWorldPosition: v => v
  };

  // ================= 局内状态容器 =================
  let damageFlash = 0;
  const explosions = [];
  const drones = [];
  const hackTowers = [];
  const projectiles = [];
  let dualMode = false;
  // 注意：paused / gameResult / matchState / teamScore 由抽取的"击杀/重生/计分"块声明

  // 人类玩家不走 player 单例：用永不命中的哑实体占位，让通用代码自然走实体分支
  const makeDummy = () => ({
    team: '__none', cls: '__none', alive: false, ghostT: 0,
    pos: new THREE.Vector3(0, -999, 0), vel: new THREE.Vector3(),
    yaw: 0, pitch: 0, health: 0, maxHealth: 0,
    shieldActive: false, shieldHP: 0, healT: 0, repairT: 0, phoenixT: 0,
    lastHurt: -999, spawnProtect: 0, kills: 0, deaths: 0, streak: 0, bestStreak: 0,
    _shieldMesh: null, controlLocked: 0, isHuman: false
  });
  const player = makeDummy();
  const player2 = makeDummy();
  const playerHitbox = { body: new THREE.Box3(), head: new THREE.Box3() };
  const player2Hitbox = { body: new THREE.Box3(), head: new THREE.Box3() };

  // ================= UI / 音效桩 =================
  const _t0 = Date.now();
  function now() { return (Date.now() - _t0) / 1000; }
  function lerpAngle(a, b, t) {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
  function showCenter() {}
  function showStreak() {}
  function showHitmarker() {}
  function showRespawn() {}
  function hideRespawn() {}
  function updateScoreUI() {}
  function updateSkillHUD() {}
  function updateWeaponUI() {}
  function updateStatusUI() {}
  function addKillFeed() {}
  function rebuildGun() {}
  function rebuildGun2() {}
  function setGhostVisual(ent, on) { if (ent) ent._ghost = !!on; }
  function setCmdMark() {}
  function cleanupCmdMarks() {}
  function pickCmdTarget() { return null; }
  function selectCmdTarget() {}
  function updateFX() {}
  function spawnExplosion() {}
  function damageP2() {}
  function updateDrones() {}
  function applyDroneHit() {}
  function droneExplodeAoE() {}
  function spawnHackTower() {}
  function updateHackTowers() {}
  function empBlast() {}
  function spawnDrone() {}
  function useMechanicSkill() {}
  function useHackerSkill() {}
  function useMedicSkill() {}
  function useAssaultSkill() {}
  function usePhoenixSkill() {}
  function useSniperSkill() {}
  function useGhostSkill() {}
  function useCommanderSkill() {}
  function shieldPressStart() {}
  function shieldPressEnd() {}
  function openCmdMenu() {}
  function closeCmdMenu() {}
  function refreshCmdList() {}
  function isTargetMarked() { return false; }
  function getCmdMarks(t) { return cmdState[t].marks; }
  function botShieldMesh(b) {
    if (!b._fakeShield) b._fakeShield = { visible: false, geometry: { dispose: _noop }, material: { dispose: _noop } };
    return b._fakeShield;
  }
  function playerShieldMesh() { return { visible: false }; }
  function nearestEnemyHead() { return null; }
  function toggleRocket() {}
  function exitRocketMode() {}
  function startRocketReload() {}
  function fireRocket() {}
  function startHoldGrenade() {}
  function updateGrenadePreview() {}
  function cancelGrenadeHold() {}
  function throwGrenade() {}
  function demoChargePower() { return 0; }
  function grenadeThrowVel() { return new THREE.Vector3(); }
  function demoRangeForPower() { return 0; }
  function demoPowerForRange() { return 0; }
  function botGrenadeVel() { return new THREE.Vector3(); }
  function buildNavGrid() {}
  function navIdx() { return 0; }
  function navCenter() { return new THREE.Vector3(); }
  function findDronePath() { return []; }
  function nearestLowTeammate() { return null; }
  function areaDamage() {}
  function explodeProjectile() {}
  function switchWeapon() {}
  function startReload() {}
  function updateReload() {}
  function updateDualPlayer2() {}
  function updateDualHUD() {}
  function checkDualWin() {}
  function applyInput() {}
  function endGame(winner) { matchState = 'over'; gameResult = { winner }; }

  // ================= 原样抽取的战斗逻辑 =================
  // ==== [常量与职业表] 原码 440-475 行 ====
const WEAPON_DEFS = {
  rifle:   { name:'突击步枪', icon:'RIF', dmg:26, rpm:620, mag:30, reload:1.7, spread:0.012, pellets:1, auto:true,  range:220, zoom:1.5,  sound:'rifle' },
  smg:     { name:'冲锋枪',   icon:'SMG', dmg:15, rpm:950, mag:45, reload:2.0, spread:0.020, pellets:1, auto:true,  range:160, zoom:1.35, sound:'smg' },
  shotgun: { name:'霰弹枪',   icon:'SHG', dmg:18, rpm:75,  mag:8,  reload:2.5, spread:0.028, pellets:8, auto:false, range:60,  zoom:1.2,  sound:'shotgun' },
  sniper:  { name:'狙击枪',   icon:'SNP', dmg:122,rpm:42,  mag:5,  reload:2.9, spread:0.002, pellets:1, auto:false, range:400, zoom:4.2,  sound:'sniper', scope:true }
};
WEAPON_DEFS.katana = { name:'武士刀', icon:'KTN', dmg:75, rpm:50, mag:0, reload:0, spread:0, pellets:0, auto:true, range:4, zoom:1, melee:true };
const WEAPON_ORDER = ['rifle','smg','shotgun','sniper','katana'];

// 职业系统（E 键技能）
const CLASS_DEFS = {
  demo:  { name:'爆破手', cd:10,  desc:'按住 E 蓄力投掷手雷 · 1.5s 内近距，蓄力至峰值可达 3/4 地图 · 范围伤害 80 · CD 10s' },
  medic: { name:'医疗兵', cd:8,   maxCharges:3, desc:'按 E 立即回 40 血（满血则治疗最近队友 30）· 无冷却 · 每 8 秒充能 1 次 · 上限 3' },
  rocket:{ name:'火箭兵', cd:0,   desc:'按 E 切换火箭筒 · 右键瞄准 · 左键开炮 · 直击 100 · 溅射伤害 · 换弹 5s' },
  assault:{ name:'突击手', cd:18, dur:6, desc:'按 E 开启极速模式 6 秒 · 移速 +75% · 广角视野 · 换弹加速 · CD 18s' },
  sniper: { name:'天才少年', cd:26, dur:6, desc:'按 E 进入手感模式 6 秒 · 移速 -25% · 准心自动吸附敌人头部 · 全图透视 · CD 26s' },
  shield: { name:'盾卫', cd:18, dur:5, desc:'长按 E 举盾 200 血抵挡正面伤害（松开收起）· 短按 E 修盾 8s +50 · 盾碎需修盾' },
  ghost:  { name:'幽灵', cd:18, dur:6, desc:'按 E 隐形 6 秒 · 隐身无敌（仅开火现形）· 移速 +25% · CD 18s' },
  mechanic:{ name:'机械师', cd:22, desc:'按E放出2个追踪机器人Tgh-2·造成范围debuff（伤害20、减速50%、无法打药）·CD 22s' },
  commander:{ name:'指挥官', cd:8, desc:'按 E 标记一名 >80 血敌人 · 队友优先集火 · 击杀后全队 8 秒移速+伤害增益' },
  hacker: { name:'黑客', cd:18, empDur:2, desc:'按 E 放置黑客电脑 · 9 秒内每 3 秒释放 EMP（共 3 次）· 半径 30 · 命中 2 秒武器干扰 · CD 18s' },
  phoenix:{ name:'不死鸟', cd:25, dur:5, maxHp:150, desc:'血量 150 · 按 E 开启不死鸟时刻 5 秒 · 锁血 · 每击杀 1 人 +2 秒并回 25 血 · CD 25s' }
};
const ROCKET_MAG = 1, ROCKET_RELOAD = 4;
// 盾卫：实体盾牌（200血，长按E开/松开收，短按E修盾）
const SHIELD_MAX = 200, SHIELD_REPAIR_TIME = 8, SHIELD_REPAIR_AMOUNT = 50;
// 机械师：追踪自爆机器人 Tgh-2
const DRONE_HP = 75, DRONE_SPEED = 5.4*1.5, DRONE_LIFE = 15, DRONE_DMG = 20,
      DRONE_SLOW = 0.5, DRONE_SLOW_T = 5, DRONE_RADIUS = 0.9, DRONE_BLAST_R = 2.5;
CLASS_DEFS.samurai = { name:'武士', cd:20, dur:4, desc:'按 E 开启狂暴 4 秒 · 移速 +25% · 武器固定武士刀 · 左键 120°6 米扇形 90 点 · 击杀 +2 秒（最多 +8）' };
const CLASS_KEYS = ['demo','medic','rocket','assault','sniper','shield','ghost','mechanic','commander','hacker','phoenix','samurai'];

// 指挥官标记状态（每队可多个标记，每个指挥官一个）：marks=[{target,owner}], buffT=击杀后全队增益
const cmdState = {
  blue: { marks: [], buffT:0 },
  red:  { marks: [], buffT:0 }
};
const CMD_BUFF_TIME = 8, CMD_DMG_BONUS = 1.3, CMD_SPEED_BONUS = 1.25, CMD_HP_THRESHOLD = 80;

  // ==== [名字/出生点/工具] 原码 508-521 行 ====
const BOT_NAMES_BLUE = ['铁柱','大鹏','小满','阿凯'];
const BOT_NAMES_RED  = ['猎手','毒蛇','鬼影','雷霆','黑豹'];

const BLUE_SPAWNS = [[-56,-56],[-58,-40],[-40,-58],[-52,-46],[-46,-52]];
const RED_SPAWNS  = [[ 56, 56],[ 58, 40],[ 40, 58],[ 52, 46],[ 46, 52]];

// ============================================================
//  工具
// ============================================================
const rand = (a,b)=> a + Math.random()*(b-a);
const randi = (a,b)=> Math.floor(rand(a,b+1));
const clamp = (v,a,b)=> v<a?a:(v>b?b:v);
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const vec3 = (x,y,z)=> new THREE.Vector3(x,y,z);

  // ==== [身高与碰撞半径] 原码 1016-1016 行 ====
const EYE_H = 1.62, BODY_R = 0.5, HEAD_H = 1.72;

  // ==== [实体与建模] 原码 1031-1249 行 ====
const bots = [];
const botMaterials = {
  blueBody: new THREE.MeshStandardMaterial({ color:0x3a6ff5, roughness:0.6 }),
  redBody:  new THREE.MeshStandardMaterial({ color:0xe23b3b, roughness:0.6 }),
  skin:     new THREE.MeshStandardMaterial({ color:0xe0b08a, roughness:0.7 }),
  dark:     new THREE.MeshStandardMaterial({ color:0x22252b, roughness:0.8 }),
  olive:    new THREE.MeshStandardMaterial({ color:0x5a6b3a, roughness:0.85 }),
  white:    new THREE.MeshStandardMaterial({ color:0xe6e6e6, roughness:0.7 }),
  metal:    new THREE.MeshStandardMaterial({ color:0x6f7a86, roughness:0.5, metalness:0.6 }),
  orange:   new THREE.MeshStandardMaterial({ color:0xd86a2a, roughness:0.7 }),
  crossRed: new THREE.MeshStandardMaterial({ color:0xcc2222, roughness:0.5 }),
  camo:     new THREE.MeshStandardMaterial({ color:0x4a5d3a, roughness:0.85 }),
  cyan:     new THREE.MeshStandardMaterial({ color:0x2fd4e0, roughness:0.4, emissive:0x0aa0b0, emissiveIntensity:0.6 })
};

// 职业专属建模配件（低多边形风格，按职业追加不同装备/外观）；返回本次添加的网格数组
function addClassModel(cls, g){
  const ms=[];
  const box=(w,h,d,x,y,z,mat)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat); m.position.set(x,y,z); m.castShadow=true; g.add(m); ms.push(m); return m; };
  if(cls==='demo'){ // 爆破手：头盔+背后炸药包+胸前爆破雷
    box(0.5,0.16,0.5, 0,1.92,0, botMaterials.dark);
    box(0.12,0.14,0.5, 0,1.86,-0.12, botMaterials.dark);
    box(0.46,0.52,0.24, 0,0.62,-0.36, botMaterials.olive);
    box(0.2,0.1,0.12, 0.26,0.92,0.27, botMaterials.orange);
  } else if(cls==='medic'){ // 医疗兵：白帽红十字+白胸带+红十字臂章
    box(0.46,0.1,0.46, 0,1.88,0, botMaterials.white);
    box(0.12,0.12,0.06, 0,1.88,0.23, botMaterials.crossRed);
    box(0.84,0.18,0.3, 0,0.74,0.06, botMaterials.white);
    box(0.28,0.18,0.1, 0.3,0.72,0.26, botMaterials.crossRed);
  } else if(cls==='rocket'){ // 火箭兵：重甲头盔+双肩甲+背后火箭筒
    box(0.5,0.16,0.5, 0,1.92,0, botMaterials.dark);
    box(0.26,0.2,0.14, -0.42,1.3,0, botMaterials.metal);
    box(0.26,0.2,0.14, 0.42,1.3,0, botMaterials.metal);
    box(0.3,0.92,0.3, 0,0.85,-0.36, botMaterials.metal);
    box(0.34,0.1,0.36, 0,0.6,0.26, botMaterials.olive);
  } else if(cls==='assault'){ // 突击手：护目镜+双肩垫+战术背心
    box(0.12,0.06,0.05, 0,1.7,0.22, botMaterials.dark);
    box(0.22,0.16,0.12, -0.4,1.15,0, botMaterials.dark);
    box(0.22,0.16,0.12, 0.4,1.15,0, botMaterials.dark);
    box(0.84,0.3,0.08, 0,0.95,0.25, botMaterials.olive);
  } else if(cls==='sniper'){ // 狙击手：兜帽+吉利披肩+伪装丛
    box(0.5,0.28,0.5, 0,1.84,0, botMaterials.camo);
    box(0.86,0.4,0.08, 0,1.02,0.28, botMaterials.camo);
    box(0.4,0.12,0.4, 0.2,1.9,0, botMaterials.camo);
    box(0.14,0.3,0.12, -0.28,0.85,0.3, botMaterials.olive);
  } else if(cls==='shield'){ // 盾卫：头盔面罩+双肩甲+持大型能量盾+胸甲
    box(0.5,0.16,0.5, 0,1.92,0, botMaterials.dark);
    box(0.46,0.1,0.46, 0,1.9,0, botMaterials.metal);
    box(0.26,0.2,0.14, -0.42,1.32,0, botMaterials.metal);
    box(0.26,0.2,0.14, 0.42,1.32,0, botMaterials.metal);
    box(0.9,0.5,0.16, 0,0.9,0.28, botMaterials.olive);
    box(0.02,1.15,0.75, 0.42,0.95,0.5, botMaterials.metal); // 手举盾
    box(0.34,0.4,0.05, 0.42,0.95,0.5, botMaterials.orange); // 盾牌能量核
  } else if(cls==='ghost'){ // 幽灵：兜帽+发光护目镜+披风+匕首
    box(0.5,0.3,0.5, 0,1.82,0, botMaterials.dark);
    box(0.1,0.05,0.04, -0.13,1.68,0.23, botMaterials.orange);
    box(0.1,0.05,0.04, 0.13,1.68,0.23, botMaterials.orange);
    box(0.86,0.62,0.06, 0,0.72,0.3, botMaterials.dark);
    box(0.1,0.34,0.1, -0.3,0.8,0.32, botMaterials.metal);
  } else if(cls==='mechanic'){ // 机械师：工程头盔+护目镜+扳手+工具背包+信号天线
    box(0.5,0.2,0.5, 0,1.9,0, botMaterials.metal);
    box(0.34,0.1,0.06, 0,1.86,0.24, botMaterials.orange);
    box(0.86,0.5,0.1, 0,0.98,0.27, botMaterials.orange);
    box(0.1,0.34,0.1, -0.34,0.9,0.26, botMaterials.metal);
    box(0.2,0.42,0.16, 0,0.72,-0.34, botMaterials.dark);
    box(0.03,0.3,0.03, 0.32,2.0,0, botMaterials.metal);
    box(0.06,0.06,0.06, 0.32,2.16,0, botMaterials.orange);
  } else if(cls==='commander'){ // 指挥官：大檐军帽+帽檐+肩章+胸前望远镜
    box(0.5,0.14,0.5, 0,1.9,0, botMaterials.dark);
    box(0.58,0.08,0.18, 0,1.84,0.14, botMaterials.dark);
    box(0.24,0.12,0.1, -0.32,1.32,0.28, botMaterials.olive);
    box(0.26,0.2,0.08, -0.44,1.26,0, botMaterials.orange);
    box(0.26,0.2,0.08, 0.44,1.26,0, botMaterials.orange);
    box(0.86,0.2,0.06, 0,1.05,0.28, botMaterials.metal);
  } else if(cls==='hacker'){ // 黑客：兜帽+发光耳机+胸前数据带+手持终端
    box(0.5,0.26,0.5, 0,1.84,0, botMaterials.dark);
    box(0.2,0.08,0.08, 0,1.68,0.3, botMaterials.cyan);
    box(0.86,0.3,0.06, 0,1.06,0.28, botMaterials.cyan);
    box(0.16,0.4,0.08, -0.3,0.9,0.3, botMaterials.metal);
    box(0.1,0.05,0.05, -0.3,1.1,0.32, botMaterials.orange);
  } else if(cls==='phoenix'){ // 不死鸟：黑色双翼+火焰色头冠+胸甲火焰纹
    // 躯干两侧黑色薄长方体翅膀（左翼）
    const wingL = box(0.08,0.85,0.65, -0.52,0.95,0, botMaterials.dark);
    wingL.rotation.z = 0.25; // 翅膀微微上扬
    // 右翼
    const wingR = box(0.08,0.85,0.65, 0.52,0.95,0, botMaterials.dark);
    wingR.rotation.z = -0.25;
    // 火焰色头冠（不死鸟特征）
    box(0.3,0.18,0.3, 0,1.95,0, botMaterials.orange);
    box(0.18,0.12,0.18, 0,2.05,0, botMaterials.orange);
    // 胸甲火焰纹
    box(0.5,0.35,0.08, 0,0.95,0.28, botMaterials.dark);
    box(0.15,0.2,0.05, 0,0.95,0.33, botMaterials.orange);
  }
  return ms;
}

// 每队已用职业（保证同队 5 人职业互不重复）
const usedBlueClasses = new Set();
const usedRedClasses = new Set();

function makeBot(team, name, spawn){
  // 每队职业不重复：从该队尚未使用的职业中抽（红队5人互异 / 蓝队4人互异）
  const usedSet = team==='blue' ? usedBlueClasses : usedRedClasses;
  let cls;
  {
    const pool = CLASS_KEYS.filter(k=>!usedSet.has(k));
    if(pool.length===0){ usedSet.clear(); cls = pick(CLASS_KEYS); }
    else cls = pick(pool);
    usedSet.add(cls);
  }
  const g = new THREE.Group();
  const bodyMat = team==='blue'?botMaterials.blueBody:botMaterials.redBody;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8,1.15,0.5), bodyMat);
  body.position.y = 0.62; body.castShadow=true; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42,0.38,0.42), botMaterials.skin);
  head.position.y = 1.62; head.castShadow=true; g.add(head);
  const hat = new THREE.Mesh(new THREE.BoxGeometry(0.46,0.12,0.46), botMaterials.dark);
  hat.position.y = 1.85; g.add(hat);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.12,0.12,0.55), botMaterials.dark);
  gun.position.set(0,1.15,0.45); g.add(gun);
  const clsMeshes = addClassModel(cls, g); // 职业专属配件（记录以便换职业时清理）
  scene.add(g);
  const nameSprite = makeLabel('['+CLASS_DEFS[cls].name+'] '+name, team==='blue'?'#7ab8ff':'#ff7a7a');
  nameSprite.position.y = 2.3; g.add(nameSprite);
  // 狙击手全图透视轮廓（玩家为狙击手时显示：红色半透明轮廓穿透墙体，显示敌人身体位置；幽灵隐身时不显示）
  const marker = new THREE.Mesh(new THREE.BoxGeometry(0.8,1.8,0.5), new THREE.MeshBasicMaterial({ color:0xff4040, transparent:true, opacity:0.4, depthTest:false, depthWrite:false }));
  marker.position.y = 0.9; marker.visible=false; marker.renderOrder=998;
  g.add(marker);

  // 血条
  const hpBar = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.15,0.13), new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:0.55 }));
  hpBar.add(bg);
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.09),
    new THREE.MeshBasicMaterial({ color: team==='blue'?0x3ddc84:0x3ddc84 }));
  fg.position.z = 0.001; hpBar.add(fg);
  hpBar.position.y = 2.05; hpBar.name='hpbar'; g.add(hpBar);

  // 打药读条（无目标低血时显示）
  const healBar = new THREE.Group();
  const hbg = new THREE.Mesh(new THREE.PlaneGeometry(1.15,0.13), new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:0.55 }));
  healBar.add(hbg);
  const hfg = new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.09), new THREE.MeshBasicMaterial({ color:0x2fbf71 }));
  hfg.position.z = 0.001; healBar.add(hfg);
  healBar.position.y = 1.95; healBar.visible=false; g.add(healBar);

  // 负载随机
  const loadout = ['rifle','rifle','smg','shotgun','sniper'];
  const wpn = team==='red' ? pick(loadout) : pick(['rifle','rifle','smg','shotgun']);

  const bot = {
    team, name, clsName:CLASS_DEFS[cls].name, group:g, bodyMesh:body, headMesh:head, _bodyMat:bodyMat, hpBar, hpFg:fg, healBar, healFg:hfg,
    gun, clsMeshes, nameSprite, marker,
    pos: vec3(spawn[0],0,spawn[1]), vel:vec3(), yaw:rand(0,Math.PI*2),
    health: cls==='phoenix'?150:100, maxHealth: cls==='phoenix'?150:100, alive:true,
    weaponKey:wpn, fireCd:0, reloading:false, reloadT:0, ammo:{}, switchCd:0, reactionT:0, _lastCanSee:false, lostSightT:0, frenzyT:0, frenzyExtra:0, samuraiFirst:0,
    speed: rand(4.4,5.2),
    accuracy: rand(0.42,0.68),
    aggression: rand(0.4,0.85),
    target:null, lastKnown:null, thinkT:rand(0,0.2), targetLostT:0,
    strafeDir: rand(-1,1)>=0?1:-1, strafeT:0,
    wanderGoal:null, wanderT:0, stuckT:0, unstickT:0, unstickYaw:0, _unstuckDist:0, _unstuckFail:0, lastPos:vec3(),
    roof:null, roofCool:rand(3,12), roofTend:rand(0.2,1.0),
    seekCover:null, // 血量低时找掩体打药的目标点
    cls, skillCd:rand(5,15), skillCharges:(cls==='medic'?CLASS_DEFS.medic.maxCharges:1), medicChargeT:0, assaultT:0, snipeT:0, slowT:0, moraleT:0, empT:0, phoenixT:0,
    shieldActive:false, shieldHP:SHIELD_MAX, repairT:0, lastHurt:-99, ghostT:0, shieldMesh:null,
    rocketMode:false, rocketAmmo:ROCKET_MAG, rocketReload:false,
    respawnT:0, spawnProtect:0, healT:0, _fallFrom:0,
    hitbox:{ body:new THREE.Box3(), head:new THREE.Box3() }
  };
  WEAPON_ORDER.forEach(k=> bot.ammo[k]=WEAPON_DEFS[k].mag);
  bots.push(bot);
  return bot;
}

// 开局时若玩家职业与队友撞车，给该队友换一个空闲职业（并同步模型与名字标签）
function setBotClass(bot, newCls){
  if(bot.cls===newCls) return;
  // 移除旧职业配件并释放几何体/材质
  (bot.clsMeshes||[]).forEach(m=>{
    bot.group.remove(m);
    if(m.geometry) m.geometry.dispose();
    if(m.material) m.material.dispose();
  });
  bot.cls = newCls;
  bot.clsName = CLASS_DEFS[newCls].name;
  bot.clsMeshes = addClassModel(newCls, bot.group);
  // 更新名字标签
  if(bot.nameSprite){ bot.group.remove(bot.nameSprite); bot.nameSprite.material.map.dispose(); bot.nameSprite.material.dispose(); }
  const t = makeLabel('['+CLASS_DEFS[newCls].name+'] '+(bot.name||''), bot.team==='blue'?'#7ab8ff':'#ff7a7a');
  t.position.y = 2.3; bot.group.add(t);
  bot.nameSprite = t;
  // 重置职业技能状态
  bot.assaultT=0; bot.snipeT=0; bot.ghostT=0; bot.slowT=0; bot.rocketMode=false; bot.demoCharging=false; bot.phoenixT=0;
  bot.maxHealth = newCls==='phoenix' ? 150 : 100;
  bot.health = Math.min(bot.health, bot.maxHealth);
  bot.shieldActive=false; bot.shieldHP=SHIELD_MAX; bot.repairT=0; bot.lastHurt=-99;
  // 非盾卫职业：移除盾牌mesh并释放资源，防止残留显示
  if(newCls!=='shield' && bot.shieldMesh){
    bot.group.remove(bot.shieldMesh);
    if(bot.shieldMesh.geometry) bot.shieldMesh.geometry.dispose();
    if(bot.shieldMesh.material) bot.shieldMesh.material.dispose();
    bot.shieldMesh=null;
  } else if(bot.shieldMesh){
    bot.shieldMesh.visible=false;
  }
}

function makeLabel(text, color){
  const c = document.createElement('canvas'); c.width=512; c.height=48;
  const g = c.getContext('2d');
  g.font='bold 30px "Microsoft YaHei",Arial'; g.textAlign='center'; g.textBaseline='middle';
  g.shadowColor='#000'; g.shadowBlur=8;
  g.fillStyle=color; g.fillText(text,256,24);
  const t = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, transparent:true, depthWrite:false }));
  s.scale.set(3.0,0.3,1); return s;
}

  // ==== [实体命中箱] 原码 1254-1260 行 ====
function updateBotHitbox(b){
  const p=b.pos;
  b.hitbox.body.min.set(p.x-0.45,p.y,p.z-0.3);
  b.hitbox.body.max.set(p.x+0.45,p.y+1.35,p.z+0.3);
  b.hitbox.head.min.set(p.x-0.22,p.y+1.45,p.z-0.22);
  b.hitbox.head.max.set(p.x+0.22,p.y+1.85,p.z+0.22);
}

  // ==== [物理与重力] 原码 1265-1384 行 ====
const GRAVITY = 22;
const MAX_STEP = 0.65; // 楼梯台阶等可自动踏上的最大高度差
function collideCircle(box, px, pz, r, feetY){
  // 高度判定：实体竖直范围与箱子无重叠则穿透（站在箱子顶上/在箱子下）
  if(feetY !== undefined){
    const charTop = feetY + 1.85;
    if(charTop <= box.min.y + 0.05 || feetY >= box.max.y - 0.05) return false;
  }
  const cx = clamp(px, box.min.x, box.max.x);
  const cz = clamp(pz, box.min.z, box.max.z);
  const dx = px-cx, dz = pz-cz;
  return dx*dx+dz*dz < r*r;
}
// 穿透挤出：实体中心已陷进墙内（非steppable碰撞体）时，沿最短穿透方向推出，防止永久卡在墙里当靶子
function pushOutOfColliders(ent){
  const feet = ent.pos.y;
  for(const c of colliders){
    if(c.steppable) continue; // 楼梯/台阶允许站在上面，跳过
    if(!(feet < c.max.y - 0.05 && feet + 1.85 > c.min.y + 0.05)) continue; // 只处理与身体竖直重叠的块（二楼悬空墙不参与）
    if(ent.pos.x>c.min.x && ent.pos.x<c.max.x && ent.pos.z>c.min.z && ent.pos.z<c.max.z && feet < c.max.y){
      const dl=ent.pos.x-c.min.x, dr=c.max.x-ent.pos.x, db=ent.pos.z-c.min.z, df=c.max.z-ent.pos.z;
      const m=Math.min(dl,dr,db,df);
      if(m===dl) ent.pos.x=c.min.x-0.02;
      else if(m===dr) ent.pos.x=c.max.x+0.02;
      else if(m===db) ent.pos.z=c.min.z-0.02;
      else ent.pos.z=c.max.z+0.02;
      return true;
    }
  }
  return false;
}
// 中心是否已经压在某块里：只给 6cm 容差，贴墙走（半径 0.5）不算，避免被当成"本来重叠"而穿墙
function insideBlock(c, px, pz){
  return px > c.min.x - 0.06 && px < c.max.x + 0.06 &&
         pz > c.min.z - 0.06 && pz < c.max.z + 0.06;
}
function moveEntity(ent, dx, dz, dt, wallhack){
  const feet = ent.pos.y;
  // X 轴
  let nx = ent.pos.x + dx;
  if(!wallhack){
    for(const c of colliders){
      if(collideCircle(c, nx, ent.pos.z, BODY_R, feet)){
        // 楼梯台阶：高度差不大则允许踏上（由重力系统抬脚）
        if(c.steppable && c.max.y - feet <= MAX_STEP) continue;
        if (insideBlock(c, ent.pos.x, ent.pos.z)) continue; // 本来就压在块里（接缝/缝隙）：放行脱困
        nx = ent.pos.x; break;
      }
    }
  }
  ent.pos.x = nx;
  // Z 轴
  let nz = ent.pos.z + dz;
  if(!wallhack){
    for(const c of colliders){
      if(collideCircle(c, ent.pos.x, nz, BODY_R, feet)){
        if(c.steppable && c.max.y - feet <= MAX_STEP) continue;
        if (insideBlock(c, ent.pos.x, ent.pos.z)) continue; // 同上（Z 轴）
        nz = ent.pos.z; break;
      }
    }
  }
  ent.pos.z = nz;
  // 边界
  ent.pos.x = clamp(ent.pos.x, -MAP_HALF+1, MAP_HALF-1);
  ent.pos.z = clamp(ent.pos.z, -MAP_HALF+1, MAP_HALF-1);
}

function applyGravity(ent, dt){
  if(ent.onGround) ent._fallFrom = ent.pos.y;
  const prevY = ent.pos.y;
  ent.vel.y -= GRAVITY*dt;
  ent.pos.y += ent.vel.y*dt;
  // 脚下最高可站平台（地面视为 top=0）
  // 只有两种情况可站上某表面：①本帧之前就在它上面/从上方落下 ②小台阶踏步（≤MAX_STEP）
  // ——避免一楼空心后，站在一楼的实体被直接吸到二楼平台
  let target = 0;
  for(const p of PLATFORMS){
    if(ent.pos.x>=p.x-p.w/2 && ent.pos.x<=p.x+p.w/2 &&
       ent.pos.z>=p.z-p.d/2 && ent.pos.z<=p.z+p.d/2){
      const reachable = (prevY >= p.top - 0.06) || (p.top - prevY <= MAX_STEP + 0.05);
      if(reachable && p.top>target) target=p.top;
    }
  }
  // 从上方落入实心碰撞体（一楼外墙、高箱等）时落在其顶面，避免从屋顶跳下卡进墙里
  for(const c of colliders){
    if(ent.pos.x>=c.min.x && ent.pos.x<=c.max.x &&
       ent.pos.z>=c.min.z && ent.pos.z<=c.max.z &&
       prevY >= c.max.y - 0.06 && c.max.y > target){
      target = c.max.y;
    }
  }
  // 脚在表面顶面或以下：直接落/站到该表面
  if(ent.pos.y <= target + 0.01){
    const landedY = target;
    const fall = ent._fallFrom - landedY;
    ent.pos.y = landedY;
    if(ent.vel.y<0) ent.vel.y=0;
    ent.onGround = true;
    ent._fallFrom = landedY;
    // 坠落伤害：下落超过阈值按距离计算
    if(fall > 1.05){
      const dmg = Math.min(60, Math.round((fall-1.05)*10.2));
      if(dmg>0) applyFallDamage(ent, dmg);
    }
  } else {
    ent.onGround = false;
  }
  if(ent.pos.y < 0) ent.pos.y = 0; // 安全钳制，绝不沉到地下
}

function applyFallDamage(ent, dmg){
  if(ent===player){
    if(!player.alive || player.spawnProtect>0) return;
    if(player.ghostT>0) return; // 幽灵隐身无敌：坠落也不掉血
    player.health -= dmg;
    player.lastHurt = now();
    if(player.healT>0){ player.healT=0; document.getElementById('healwrap').style.display='none'; }
    damageFlash = 1;
    if(player.health<=0){ player.health=0; killPlayer(null, false); }
  } else {
    if(!ent.alive || ent.spawnProtect>0) return;
    if(ent.ghostT>0) return; // 幽灵隐身无敌
    ent.health -= dmg;
    if(ent.healT>0){ ent.healT=0; ent.healBar.visible=false; }
    if(ent.health<=0){ ent.health=0; killEntity(ent, null, false); }
  }
}

  // ==== [分离与命中检测] 原码 1427-1548 行 ====
function separateEntities(){
  for(let i=0;i<bots.length;i++){
    const a=bots[i]; if(!a.alive || a.ghostT>0) continue;
    for(let j=i+1;j<bots.length;j++){
      const b=bots[j]; if(!b.alive || b.ghostT>0) continue;
      const dx=a.pos.x-b.pos.x, dz=a.pos.z-b.pos.z;
      const d2=dx*dx+dz*dz;
      if(d2<0.8*0.8 && d2>0.0001){
        const d=Math.sqrt(d2), push=(0.8-d)/2;
        const ox=dx/d*push, oz=dz/d*push;
        a.pos.x+=ox; a.pos.z+=oz; b.pos.x-=ox; b.pos.z-=oz;
      }
    }
    // 与玩家分离（玩家存活时）
    const p=player;
    if(p.alive){
      const dx=a.pos.x-p.pos.x, dz=a.pos.z-p.pos.z;
      const d2=dx*dx+dz*dz;
      if(d2<0.9*0.9 && d2>0.0001){
        const d=Math.sqrt(d2), push=(0.9-d);
        a.pos.x+=dx/d*push; a.pos.z+=dz/d*push;
      }
    }
  }
}

// ============================================================
//  命中检测
// ============================================================
const _ray = new THREE.Ray();
const _v = new THREE.Vector3();
function rayWorldHit(origin, dir, maxDist){
  let best=maxDist, hitBox=null;
  for(const c of colliders){
    _ray.set(origin, dir);
    if(_ray.intersectBox(c.box, _v)){
      const d = origin.distanceTo(_v);
      if(d<best){ best=d; hitBox=c; }
    }
  }
  return { dist:best, point:_v.clone(), box:hitBox };
}

// 向目标点做直线遮挡检测
function lineBlocked(from, to, ignoreBot){
  const dir = to.clone().sub(from).normalize();
  const d = from.distanceTo(to);
  const w = rayWorldHit(from, dir, d-0.1);
  if(w.box) return true;
  return false;
}

// 射线命中：world + 敌人实体；返回最近命中的信息
function castBullet(origin, dir, shooterTeam, shooter, maxDist){
  let best = maxDist, hit = null, hitType=null, hitEnt=null, isHead=false;
  // world
  const w = rayWorldHit(origin, dir, best);
  if(w.box){ best=w.dist; hit=w.point; hitType='world'; }
  // entities (enemies only)；幽灵隐身中移除碰撞箱（子弹直接穿过，不造成伤害）
  const testBots = bots.filter(b=>b.alive && b.team!==shooterTeam && b!==shooter && b.ghostT<=0);
  const testPlayer = (shooterTeam!=='blue') && player.alive && player.ghostT<=0;
  for(const b of testBots){
    for(const [isH, box] of [['body',b.hitbox.body],['head',b.hitbox.head]]){
      _ray.set(origin,dir);
      if(_ray.intersectBox(box, _v)){
        const d = origin.distanceTo(_v);
        if(d<best){ best=d; hit=_v.clone(); hitType='ent'; hitEnt=b; isHead=(isH==='head'); }
      }
    }
  }
  if(testPlayer && player.alive){
    for(const [isH, box] of [['body',playerHitbox.body],['head',playerHitbox.head]]){
      _ray.set(origin,dir);
      if(_ray.intersectBox(box, _v)){
        const d = origin.distanceTo(_v);
        if(d<best){ best=d; hit=_v.clone(); hitType='player'; isHead=(isH==='head'); }
      }
    }
  }
  // 玩家2（双人模式）
  if(dualMode && shooterTeam!==player2.team && player2.alive && player2.ghostT<=0){
    for(const [isH, box] of [['body',player2Hitbox.body],['head',player2Hitbox.head]]){
      _ray.set(origin,dir);
      if(_ray.intersectBox(box, _v)){
        const d = origin.distanceTo(_v);
        if(d<best){ best=d; hit=_v.clone(); hitType='player2'; isHead=(isH==='head'); }
      }
    }
  }
  // drones（仅敌队无人机，可被射击摧毁）
  for(const d of drones){
    if(!d.alive || d.team===shooterTeam) continue;
    _ray.set(origin,dir);
    if(_ray.intersectBox(d.hitbox.body, _v)){
      const dist = origin.distanceTo(_v);
      if(dist<best){ best=dist; hit=_v.clone(); hitType='drone'; hitEnt=d; isHead=false; }
    }
  }
  return { dist:best, point:hit, type:hitType, ent:hitEnt, isHead, hitSomething: hit!==null };
}

// ============================================================
//  特效：弹道线 / 粒子 / 枪口火焰
// ============================================================
const tracers=[], particles=[];
function spawnTracer(from, to, color){
  const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
  const mat = new THREE.LineBasicMaterial({ color:color||0xffd66b, transparent:true, opacity:0.9 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  tracers.push({ mesh:line, life:0.07 });
}
function spawnParticles(pos, color, n, spread){
  for(let i=0;i<(n||6);i++){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06,0.06,0.06),
      new THREE.MeshBasicMaterial({ color }));
    m.position.copy(pos);
    m.userData.vel = vec3(rand(-1,1),rand(0.5,2.2),rand(-1,1)).multiplyScalar(spread||2.5);
    m.userData.life = rand(0.25,0.5);
    scene.add(m); particles.push(m);
  }
}

  // ==== [伤害与开火] 原码 1598-1722 行 ====
function isInFrontOf(victimPos, victimYaw, attackerPos, isPlayer){
  const dx=attackerPos.x-victimPos.x, dz=attackerPos.z-victimPos.z;
  const len=Math.hypot(dx,dz)||1;
  let fx=Math.sin(victimYaw), fz=Math.cos(victimYaw);
  if(isPlayer){ fx=-fx; fz=-fz; }
  return (fx*(dx/len)+fz*(dz/len)) > 0.1;
}
function applyDamageBase(victimType, ent, dmg, isHead, shooter, weaponKey){
  if(victimType==='player'){
    if(!player.alive || player.spawnProtect>0) return false;
    // 幽灵隐身：碰撞箱已移除，子弹不会命中；此处无需无敌检查
    // 盾卫实体盾：正面伤害全部由盾牌承担，本体不掉血
    if(player.shieldActive && shooter && isInFrontOf(player.pos, player.yaw, shooter.pos, true)){
      player.lastHurt = now();
      player.shieldHP = Math.max(0, player.shieldHP - dmg);
      spawnParticles(player.pos.clone().add(vec3(-Math.sin(player.yaw)*0.7,1.1,-Math.cos(player.yaw)*0.7)), 0x4da6ff, 4, 1.6);
      if(player.shieldHP<=0){ player.shieldHP=0; player.shieldActive=false; } // 盾碎自动收起
      return true;
    }
    if(player.phoenixT>0){ player.health = Math.max(1, player.health - dmg); } // 不死鸟时刻：血量最低1，不致死
    else { player.health -= dmg; }
    player.lastHurt = now();
    if(player.healT>0){ player.healT=0; document.getElementById('healwrap').style.display='none'; } // 受伤中断打药
    if(player.repairT>0){ player.repairT=0; document.getElementById('healwrap').style.display='none'; } // 受伤中断修盾
    damageFlash = 1;
    if(player.health<=0){
      player.health=0; killPlayer(shooter, isHead);
    }
    return true;
  } else {
    if(!ent.alive || ent.spawnProtect>0) return false;
    // 幽灵人机：隐身时碰撞箱已移除，子弹不会命中；此处无需无敌检查
    ent.lastHurt = now();
    if(shooter){ ent._hitDir = {x:shooter.pos.x-ent.pos.x, z:shooter.pos.z-ent.pos.z}; } // 记录受击方向，用于背后被袭时转身
    // 盾卫人机实体盾：正面伤害由盾牌承担
    if(ent.shieldActive && shooter && isInFrontOf(ent.pos, ent.yaw, shooter.pos, false)){
      ent.shieldHP = Math.max(0, ent.shieldHP - dmg);
      if(ent.shieldHP<=0){ ent.shieldHP=0; ent.shieldActive=false; if(ent.shieldMesh) ent.shieldMesh.visible=false; }
      return true;
    }
    if(ent.phoenixT>0){ ent.health = Math.max(1, ent.health - dmg); } // 不死鸟时刻：血量最低1
    else { ent.health -= dmg; }
    if(ent.healT>0){ ent.healT=0; ent.healBar.visible=false; } // 受伤中断打药
    if(ent.repairT>0){ ent.repairT=0; ent.healBar.visible=false; } // 受伤中断修盾
    ent.bodyMesh.material = new THREE.MeshStandardMaterial({ color:0xffffff, emissive:0xff0000, emissiveIntensity:0.5 });
    clearTimeout(ent._flashT);
    ent._flashT = setTimeout(()=>{
      if(!ent.bodyMesh) return;
      if(ent.ghostT>0){ setGhostVisual(ent,true); return; } // 隐身中：重新应用隐身，避免受击变色恢复覆盖隐身材质
      ent.bodyMesh.material = ent._bodyMat || (ent.team==='blue'?botMaterials.blueBody:botMaterials.redBody);
    },120);
    if(ent.health<=0){
      ent.health=0; killEntity(ent, shooter, isHead);
    }
    return true;
  }
}

function fireShot(origin, dir, shooterTeam, shooter, weaponKey){
  const def = WEAPON_DEFS[weaponKey];
  const isPlayerShooter = (shooter===player || shooter===player2);

  // 霰弹枪：范围内随机发射 pellets 个弹丸，每个独立计算伤害
  if(def.pellets>1){
    let last = null;
    for(let i=0;i<def.pellets;i++){
      const d2 = dir.clone().add(vec3(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(def.spread*2.0)).normalize();
      const r2 = castBullet(origin, d2, shooterTeam, shooter, def.range);
      last = r2;
      if(r2.type==='ent'||r2.type==='player'||r2.type==='player2'){
        const dmg = def.dmg * (isPlayerShooter ? 1 : 0.85) * (cmdState[shooter.team].buffT>0 ? CMD_DMG_BONUS : 1);
        const headDmg = r2.isHead ? dmg*2 : dmg;
        if(r2.type==='player2'){ damageP2(headDmg, {type: isPlayerShooter?'player':'bot', ent: shooter}); }
        else applyDamage(r2.type, r2.ent, headDmg, r2.isHead, shooter, weaponKey);
        if(isPlayerShooter){
          showHitmarker(r2.isHead);
          SND.hit();
          if(r2.isHead) SND.headshot();
          spawnParticles(r2.point, r2.isHead?0xffe14d:0xff4040, r2.isHead?6:4, 2.0);
        }
      } else if(r2.type==='drone'){
        const dd = def.dmg * (isPlayerShooter ? 1 : 0.85) * (cmdState[shooter.team].buffT>0 ? CMD_DMG_BONUS : 1);
        r2.ent.hp -= dd;
        spawnParticles(r2.point, 0xff8c3a, 4, 1.8);
        if(isPlayerShooter) showHitmarker(false);
        if(r2.ent.hp<=0){ r2.ent.hp=0; r2.ent.alive=false; spawnParticles(r2.ent.pos, 0xff8c3a, 8, 2.0); }
      } else if(r2.type==='world'){
        spawnParticles(r2.point, 0xbfa06a, 3, 1.6);
        if(isPlayerShooter) spawnParticles(r2.point, 0xffd66b, 2, 1.0);
      }
    }
    const ep = last && last.point ? last.point : origin.clone().addScaledVector(dir, def.range);
    spawnTracer(origin, ep, isPlayerShooter?0xffe27a:0xff9a5a);
    return last;
  }

  // 单发武器（步枪/冲锋枪/狙击枪）
  const r = castBullet(origin, dir, shooterTeam, shooter, def.range);
  let endPoint = r.point ? r.point : origin.clone().addScaledVector(dir, def.range);
  let dmg = def.dmg * (isPlayerShooter ? 1 : 0.85) * (cmdState[shooter.team].buffT>0 ? CMD_DMG_BONUS : 1);
  if(r.type==='ent' || r.type==='player' || r.type==='player2'){
    if(r.isHead) dmg*=2;
    if(r.type==='player2'){ damageP2(dmg, {type: isPlayerShooter?'player':'bot', ent: shooter}); }
    else { const applied = applyDamage(r.type, r.ent, dmg, r.isHead, shooter, weaponKey); }
    if(isPlayerShooter){
      showHitmarker(r.isHead);
      SND.hit();
      if(r.isHead) SND.headshot();
      // 命中特效
      const col = r.isHead?0xffe14d:0xff4040;
      spawnParticles(r.point, col, r.isHead?8:5, 2.2);
    }
  } else if(r.type==='drone'){
    r.ent.hp -= dmg;
    spawnParticles(r.point, 0xff8c3a, 4, 1.8);
    if(isPlayerShooter){ showHitmarker(false); SND.hit(); }
    if(r.ent.hp<=0){ r.ent.hp=0; r.ent.alive=false; spawnParticles(r.ent.pos, 0xff8c3a, 8, 2.0); }
  }
  if(r.type==='world'){
    spawnParticles(r.point, 0xbfa06a, 5, 2.0);
    if(isPlayerShooter) spawnParticles(r.point, 0xffd66b, 3, 1.2);
  }
  spawnTracer(origin, endPoint, isPlayerShooter?0xffe27a:0xff9a5a);
  return r;
}

  // ==== [击杀/死亡/重生/计分] 原码 1727-1913 行 ====
const teamScore = { blue:0, red:0 };
let blueKills = 0, redKills = 0; // 双人模式用，与teamScore同步
let matchState = 'menu';
let spectateMode=false; // 观战模式：玩家由人机操控
let gameResult = null;
let paused = false; // Esc 暂停：冻结人机与玩家

function addKillFeed(killerName, kCol, weaponIcon, victimName, vCol){
  const feed = document.getElementById('killfeed');
  const div = document.createElement('div');
  div.className='kf';
  div.innerHTML = `<span class="${kCol}">${killerName}</span> <span class="w">[${weaponIcon}]</span> <span class="${vCol}">${victimName}</span>`;
  feed.appendChild(div);
  while(feed.children.length>5) feed.removeChild(feed.firstChild);
  setTimeout(()=>{ if(div.parentNode) div.parentNode.removeChild(div); }, 6000);
}

function entName(e){
  if(e===player) return '['+CLASS_DEFS[player.cls].name+'] 你';
  return '['+(e.clsName||CLASS_DEFS[e.cls].name)+'] '+(e.name||'');
}

function onKillBase(killer, victim, isHead){
  const isSuicide = !!killer && killer===victim; // 自杀（自己炸/雷炸死自己）
  const vName = entName(victim);
  // 指挥官标记目标被击败：弹提示（颜色按指挥官阵营）；若被对立阵营击杀则全队获得 8s 移速+伤害增益；仅玩家标记触发的增益才在玩家HUD显示
  for(const tm of ['blue','red']){
    const cm = cmdState[tm];
    const idx = cm.marks.findIndex(m=>m.target===victim);
    if(idx>=0){
      const mark = cm.marks[idx];
      const teamName = tm==='blue' ? '蓝方' : '红方';
      showCenter(teamName+'目标被击败！', tm==='blue' ? '#5aa8ff' : '#ff7a7a');
      setCmdMark(victim,false);
      cm.marks.splice(idx,1);
      cleanupCmdMarks(); // 目标被击杀后清除所有残留标记
      if(mark.owner && mark.owner!=='player' && mark.owner.alive) mark.owner.cmdReselectT = 10;
      if(killer && !isSuicide && killer.team!==victim.team){
        cm.buffT = CMD_BUFF_TIME;
        cm.buffByPlayer = (mark.owner===player); // 记录是否由玩家标记触发（决定HUD是否显示）
        for(const o of bots){ if(o.team===tm && o.alive) o.moraleT = CMD_BUFF_TIME; }
        if(tm==='blue' && player.alive) player.moraleT = CMD_BUFF_TIME;
        // 同屏模式：玩家2也获得全队增益（moraleT）
        if(typeof dualMode !== 'undefined' && dualMode && player2.alive && player2.team===tm) player2.moraleT = CMD_BUFF_TIME;
      }
    }
  }
  if(killer && !isSuicide){
    const kTeam = killer.team;
    teamScore[kTeam]++;
    // 同屏模式：同时更新blueKills/redKills（同屏HUD使用这两个变量）
    if(typeof dualMode !== 'undefined' && dualMode){
      if(kTeam==='blue') blueKills++; else redKills++;
    }
    // 不死鸟击杀：不死鸟时刻 +2s，回复 25 血
    if(killer.cls==='phoenix' && killer.phoenixT>0){
      killer.phoenixT += 2;
      const maxHp = killer.maxHealth || 150;
      killer.health = Math.min(maxHp, killer.health + 20);
      if(killer===player) showCenter('击杀！不死鸟时刻 +2s · 回 25 血');
    }
    updateScoreUI();
    // 击杀反馈
    if(killer===player){
      player.kills++; player.streak++; player.bestStreak=Math.max(player.bestStreak,player.streak);
      SND.kill();
      if(player.streak>=2) showStreak(player.streak);
    } else if(victim===player){
      SND.death();
    }
    const kName = entName(killer);
    addKillFeed(kName, kTeam==='blue'?'b':'r', WEAPON_DEFS[killer.weaponKey||'rifle'].icon, vName, victim.team==='blue'?'b':'r');

    // 获胜判定
    if(teamScore[kTeam] >= WIN_SCORE){
      endGame(kTeam);
    }
  } else if(isSuicide){
    // 自杀：不计队伍分、不记击杀，正常显示"某某 自尽"
    if(victim===player){ player.streak=0; SND.death(); }
    addKillFeed(vName, victim.team==='blue'?'b':'r', '☠', '自尽', 'w');
  } else {
    // 环境击杀（坠落）
    if(victim===player) SND.death();
    addKillFeed('坠落', 'w', '☠', vName, victim.team==='blue'?'b':'r');
  }
}

function killPlayer(killer, isHead){
  player.alive=false; player.deaths++; player.streak=0;
  player.deadT = 3.0;
  player.healT=0; player.repairT=0;
  player.shieldActive=false; // 死亡收起盾牌并隐藏盾牌mesh
  if(player._shieldMesh) player._shieldMesh.visible=false;
  cancelGrenadeHold(); // 死亡取消手雷按住
  player.rocketMode=false; player.rocketReload=false;
  document.getElementById('healwrap').style.display='none';
  document.exitPointerLock();
  document.getElementById('scope').style.display='none';
  showRespawn(3);
  damageFlash = 1;
  onKill(killer, player, isHead);
}

function killEntity(bot, killer, isHead){
  bot.alive=false; bot.respawnT = 8.0;
  bot.group.visible=false;
  onKill(killer, bot, isHead);
}

function respawnPlayer(){
  player.alive=true;
  player.health = player.cls==='phoenix' ? 150 : PLAYER_HP;
  player.maxHealth = player.cls==='phoenix' ? 150 : PLAYER_HP;
  player.healT=0;
  document.getElementById('healwrap').style.display='none';
  player.spawnProtect=1.6;
  player.pos.set(BLUE_SPAWNS[0][0]+rand(-1,1), 0, BLUE_SPAWNS[0][1]+rand(-1,1));
  player.vel.set(0,0,0); player._fallFrom=0;
  player.weaponIdx=0; player.weaponKey=WEAPON_ORDER[0];
  WEAPON_ORDER.forEach(k=>{ player.ammo[k]=WEAPON_DEFS[k].mag; player.mag[k]=WEAPON_DEFS[k].mag; });
  player.reloading=false;
  // 职业技能状态重置
  player.skillCd=0;
  player.skillCharges = player.cls==='medic' ? CLASS_DEFS.medic.maxCharges : 1;
  player.medicChargeT = 0; player.assaultT = 0; player.snipeT = 0; player.ghostT = 0; player.slowT = 0; player.moraleT = 0; player.empT = 0; player.phoenixT = 0;
  player.shieldActive=false; player.shieldHP=SHIELD_MAX; player.repairT=0;
  cancelGrenadeHold();
  player.rocketMode=false; player.rocketAmmo=ROCKET_MAG; player.rocketReload=false; player.rocketReloadT=0;
  player.adsT=1; camera.fov=75; camera.updateProjectionMatrix();
  document.getElementById('scope').style.display='none';
  rebuildGun();
  SND.respawn();
  hideRespawn();
}

function respawnBot(b){
  b.alive=true; b.health = b.cls==='phoenix' ? 150 : 100; b.maxHealth = b.cls==='phoenix' ? 150 : 100; b.spawnProtect=1.2;
  const spawns = b.team==='blue'?BLUE_SPAWNS:RED_SPAWNS;
  const sp = pick(spawns);
  b.pos.set(sp[0]+rand(-1,1),0,sp[1]+rand(-1,1));
  b.vel.set(0,0,0); b._fallFrom=0;
  b.yaw = rand(0,Math.PI*2);
  b.target=null; b.lastKnown=null; b.wanderGoal=null; b.stuckT=0; b.unstickT=0; b._unstuckDist=0; b._unstuckFail=0;
  b.roof=null; b.roofCool=rand(12,25);
  b.seekCover=null; b.repairSeek=false; // 复活重置找掩体/修盾目标（防止复活后直奔旧掩体）
  b.demoCharging=false; b.demoCharge=0; b.demoTgt=null; b.demoPower=0; // 复活重置手雷蓄力
  b.reloading=false; b.switchCd=0;
  WEAPON_ORDER.forEach(k=> b.ammo[k]=WEAPON_DEFS[k].mag);
  b.healT=0; b.healBar.visible=false;
  b.skillCd=rand(5,15); b.medicChargeT=0; b.assaultT=0; b.snipeT=0; b.ghostT=0; b.slowT=0; b.moraleT=0; b.empT=0; b.phoenixT=0;
  b.shieldActive=false; b.shieldHP=SHIELD_MAX; b.repairT=0; b.lastHurt=-99; b.repairSeek=false;
  b.rocketMode=false; b.rocketAmmo=ROCKET_MAG; b.rocketReload=false;
  // 非盾卫职业：移除盾牌mesh并释放资源，防止残留显示
  if(b.cls!=='shield' && b.shieldMesh){
    b.group.remove(b.shieldMesh);
    if(b.shieldMesh.geometry) b.shieldMesh.geometry.dispose();
    if(b.shieldMesh.material) b.shieldMesh.material.dispose();
    b.shieldMesh=null;
  } else if(b.shieldMesh){
    b.shieldMesh.visible=false;
  }
  setGhostVisual(b,false);
  b.group.visible=true;
  // 强制全量建模重置：确保复活时所有子物体可见、材质不透明（修复死亡后建模消失bug）
  b.group.traverse(m=>{
    if(m.isMesh){
      if(m===b.marker) return; // 排除天才少年全图透视标记：保持半透明
      if(m===b.shieldMesh){ // 盾牌保持半透明
        m.visible=false;
        if(m.material){ m.material.opacity=0.32; m.material.transparent=true; }
        return;
      }
      m.visible=true;
      if(m.material){
        const mats = Array.isArray(m.material)?m.material:[m.material];
        for(const mat of mats){
          mat.opacity=1; mat.transparent=false;
          if(mat._gop!==undefined){ mat._gop=undefined; mat._gtr=undefined; }
        }
      }
    } else if(m.isSprite){
      m.visible=true;
      if(m.material){ m.material.opacity=1; if(m.material._gop!==undefined) m.material._gop=undefined; }
    }
  });
}

  // ==== [投射物与手雷] 原码 1947-2173 行 ====
const projLights = [];
function makeProjMesh(color){
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22,8,8),
    new THREE.MeshBasicMaterial({ color }));
  scene.add(m); return m;
}
function nearestLowTeammate(ent, threshold=100){
  let best=null, bd=1e9;
  for(const o of bots){
    if(o.team===ent.team && o.alive && o!==ent && o.health<threshold){
      const d=ent.pos.distanceTo(o.pos);
      if(d<bd){ bd=d; best=o; }
    }
  }
  // 玩家也是同队队友
  if(ent.team==='blue' && player.alive && player!==ent && player.health<threshold){
    const d=ent.pos.distanceTo(player.pos);
    if(d<bd){ bd=d; best=player; }
  }
  return best;
}
// 范围伤害（含衰减）：只对敌人与自己造成伤害，队友不受伤害；directDmg 为直击(水平距离≤1.2)满额伤害，未传则与 dmg 相同
function areaDamage(origin, radius, dmg, team, shooter, sourceName, directDmg){
  const directR = 1.2;
  const _wk = sourceName==='手雷' ? 'grenade' : (sourceName==='火箭' ? 'rocket' : sourceName);
  if(shooter) shooter._killW = _wk;
  const affect = (ent)=>{
    const d = ent.pos.distanceTo(origin);
    if(d > radius+0.6) return;
    const horiz = Math.sqrt((origin.x-ent.pos.x)**2 + (origin.z-ent.pos.z)**2);
    const dr = directR || radius*0.35;
    if(directDmg && horiz<=dr){
      return directDmg; // 爆炸中心：固定满额伤害
    }
    // 外围溅射：按距离衰减，手雷最低25，其他最低1
    const minDmg = sourceName==='手雷' ? 25 : 1;
    return Math.max(minDmg, Math.round(dmg*(1 - Math.max(0,horiz-dr)/(radius-dr))));
  };
  for(const b of bots){
    if(!b.alive || b.team===team) continue; // 跳过队友
    const dd = affect(b);
    if(dd){ applyDamage('ent', b, dd, false, shooter, _wk);
      if(shooter===player){ showHitmarker(false); SND.hit(); } }
  }
  // 玩家：敌方可受伤；自己可被自己的手雷/炮弹自伤；队友（同为蓝队人机）不误伤
  if(player.alive && (team!=='blue' || shooter===player)){
    const dd = affect(player);
    if(dd) applyDamage('player', player, dd, false, shooter, _wk);
  }
  if(shooter) shooter._killW = null;   // 只标记这一次爆炸，别影响后面的枪械击杀播报
}
function explodeProjectileBase(pr){
  // 手雷：中心100（范围radius*0.35），溅射80；火箭：直击100（范围1.2），溅射60
  const isGren = pr.type==='grenade';
  areaDamage(pr.pos, pr.radius, pr.splashDmg || pr.dmg, pr.team, pr.shooter, isGren?'手雷':'火箭',
    isGren ? 100 : pr.dmg, isGren ? pr.radius*0.35 : 1.2);
  // 爆炸特效：火球 + 冲击波环 + 烟尘 + 火花
  spawnExplosion(pr.pos, pr.type==='rocket' ? 2.3 : 1.45);
  spawnParticles(pr.pos, 0xff9a3c, 14, 4.0);
  spawnParticles(pr.pos, 0xffd66b, 10, 2.6);
  SND.shotgun();
}
// 高级爆炸特效：扩张火球、地面冲击波环、上升烟尘
function spawnExplosion(pos, scale){
  const fire = new THREE.Mesh(new THREE.SphereGeometry(1,12,10),
    new THREE.MeshBasicMaterial({ color:0xffb347, transparent:true, opacity:0.92 }));
  fire.position.copy(pos); scene.add(fire);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8,1.0,32),
    new THREE.MeshBasicMaterial({ color:0xffe0a0, transparent:true, opacity:0.9, side:THREE.DoubleSide }));
  ring.position.copy(pos); ring.rotation.x=-Math.PI/2; scene.add(ring);
  const smoke=[];
  for(let i=0;i<Math.round(7*scale);i++){
    const m=new THREE.Mesh(new THREE.SphereGeometry(rand(0.25,0.55),6,5),
      new THREE.MeshBasicMaterial({ color:0x555555, transparent:true, opacity:0.55 }));
    m.position.copy(pos).add(vec3(rand(-0.6,0.6),rand(0,1.2),rand(-0.6,0.6)));
    m.userData.vel=vec3(rand(-0.7,0.7),rand(1.2,2.8),rand(-0.7,0.7));
    m.userData.life=rand(0.6,1.1);
    scene.add(m); smoke.push(m);
  }
  explosions.push({ fire, ring, smoke, life:0.5, t:0, scale });
  const pl = new THREE.PointLight(0xff7a2f, 2.6, 26);
  pl.position.copy(pos); scene.add(pl);
  projLights.push({ light:pl, life:0.35 });
}
function updateProjectiles(dt){
  for(let i=projLights.length-1;i>=0;i--){
    projLights[i].life-=dt; projLights[i].light.intensity = Math.max(0, projLights[i].life/0.28*1.5);
    if(projLights[i].life<=0){ scene.remove(projLights[i].light); projLights.splice(i,1); }
  }
  for(let i=projectiles.length-1;i>=0;i--){
    const pr=projectiles[i];
    if(pr.gravity!==false) pr.vel.y -= GRAVITY*dt;
    const _p0 = pr.pos.clone();
    pr.pos.addScaledVector(pr.vel, dt);
    pr.life -= dt;
    if(pr.mesh) pr.mesh.position.copy(pr.pos);
    // 本帧位移切成 ≤0.35m 小段（扫掠），避免高速投射物整帧跳过目标/墙体
    const _seg = Math.max(1, Math.ceil(_p0.distanceTo(pr.pos) / 0.35));
    const _q = { x:0, y:0, z:0 };
    const _at = (i) => { const k = i / _seg;
      _q.x = _p0.x + (pr.pos.x - _p0.x) * k;
      _q.y = _p0.y + (pr.pos.y - _p0.y) * k;
      _q.z = _p0.z + (pr.pos.z - _p0.z) * k;
      return _q; };
    let boom = pr.life<=0 || pr.pos.y<=0.03;
    if(!boom){
      for(let _i=1;_i<=_seg && !boom;_i++){
        const q = _at(_i);
        for(const c of colliders){
          if(q.x>=c.min.x-0.2 && q.x<=c.max.x+0.2 &&
             q.z>=c.min.z-0.2 && q.z<=c.max.z+0.2 &&
             q.y>=c.min.y-0.2 && q.y<=c.max.y+0.2){ boom=true; pr.pos.set(q.x,q.y,q.z); break; }
        }
      }
    }
    // 命中敌方目标 → 直接爆炸（火箭直击 / 手雷贴身）
    if(!boom){
      for(let _i=1;_i<=_seg && !boom;_i++){
        const q = _at(_i);
        for(const b of bots){
          if(!b.alive || b.team===pr.team) continue;
          const bdx=b.pos.x-q.x, bdz=b.pos.z-q.z;
          if(Math.sqrt(bdx*bdx+bdz*bdz)<=0.75 && q.y>=b.pos.y-0.3 && q.y<=b.pos.y+1.8){ boom=true; pr.pos.set(q.x,q.y,q.z); break; }
        }
        if(!boom && pr.team!=='blue' && player.alive){
          const pdx=player.pos.x-q.x, pdz=player.pos.z-q.z;
          if(Math.sqrt(pdx*pdx+pdz*pdz)<=0.75 && q.y>=player.pos.y-0.3 && q.y<=player.pos.y+1.8){ boom=true; pr.pos.set(q.x,q.y,q.z); }
        }
      }
    }
    if(boom){
      explodeProjectile(pr);
      if(pr.mesh){ scene.remove(pr.mesh); pr.mesh.geometry.dispose(); pr.mesh.material.dispose(); }
      projectiles.splice(i,1);
    }
  }
}

// —— 爆破手：按住 E 蓄力投掷（0.6s内为初始近距，0.6~5.0s蓄力增长至峰值，峰值可达3/4地图）——
const DEMO_CHARGE_BASE = 0.6, DEMO_CHARGE_FULL = 4.4; // 按住0.6s开始变长，再蓄力4.4s到峰值（共5s）
function demoChargePower(){ // 返回0~1蓄力进度
  const t = player.demoHoldT||0;
  if(t<=DEMO_CHARGE_BASE) return 0;
  return Math.min(1, (t-DEMO_CHARGE_BASE)/DEMO_CHARGE_FULL);
}
function grenadeThrowVel(power){
  power = power==null ? demoChargePower() : power;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  dir.y = 0; dir.normalize();
  const vh = 14 + (42-14)*power;  // 水平初速：初始近距→峰值远距(≈3/4地图)
  const vy = 5  + (30-5)*power;   // 垂直初速：抬升弹道
  return dir.multiplyScalar(vh).add(vec3(0,vy,0));
}
// 由蓄力力度推算手雷落点距离（用于人机计算蓄力时长）
function demoRangeForPower(power){
  const vh = 14 + (42-14)*power;
  const vy = 5 + (30-5)*power;
  const t = (vy + Math.sqrt(vy*vy + 2*GRAVITY*1.6))/GRAVITY;
  return vh*t;
}
// 人机：目标距离 → 所需蓄力力度（二分逼近）
function demoPowerForRange(d){
  let lo=0, hi=1;
  for(let i=0;i<16;i++){
    const mid=(lo+hi)/2;
    if(demoRangeForPower(mid) < d) lo=mid; else hi=mid;
  }
  return (lo+hi)/2;
}
// 人机投掷手雷的速度（按蓄力力度）
function botGrenadeVel(power, dir){
  const vh = 14 + (42-14)*power;
  const vy = 5 + (30-5)*power;
  return dir.clone().multiplyScalar(vh).add(vec3(0,vy,0));
}
function startHoldGrenade(){
  if(!player.alive || matchState!=='playing' || player.skillCd>0) return;
  player.reloading=false;
  player.demoHeld=true;
  player.demoHoldT=0;
  // 白色透明宽线（管状）轨迹
  if(!player.demoPreview){
    player.demoPreview = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([vec3(0,0,0),vec3(0,0,0.1)]), 2, 0.055, 6, false),
      new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.6, depthWrite:false })
    );
    scene.add(player.demoPreview);
  }
  // 落点爆炸范围提示圈（透明白）
  if(!player.demoCircle){
    player.demoCircle = new THREE.Group();
    const fill = new THREE.Mesh(new THREE.CircleGeometry(6.0, 44),
      new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.15, side:THREE.DoubleSide, depthWrite:false }));
    fill.rotation.x = -Math.PI/2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.0, 48),
      new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.6, side:THREE.DoubleSide, depthWrite:false }));
    ring.rotation.x = -Math.PI/2; ring.position.y = 0.01;
    player.demoCircle.add(fill); player.demoCircle.add(ring);
    player.demoCircle.position.y = 0.02;
    scene.add(player.demoCircle);
  }
  updateGrenadePreview();
}
function updateGrenadePreview(){
  if(!player.demoHeld || !player.demoPreview) return;
  const v = grenadeThrowVel();
  const pts = [];
  let p = camera.getWorldPosition(new THREE.Vector3());
  const step=0.09;
  for(let i=0;i<70;i++){
    p = p.clone().addScaledVector(v, step); v.y -= GRAVITY*step;
    pts.push(p.clone());
    if(p.y<=0.06) break;
  }
  if(pts.length>=2){
    if(player.demoPreview.geometry) player.demoPreview.geometry.dispose();
    player.demoPreview.geometry = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts), Math.max(2, pts.length-1), 0.055, 6, false);
    player.demoPreview.geometry.computeBoundingSphere();
  }
  // 落点范围圈跟随
  if(player.demoCircle){
    const land = pts[pts.length-1];
    player.demoCircle.position.x = land.x;
    player.demoCircle.position.z = land.z;
    player.demoCircle.visible = land.y <= 0.3;
  }
}
function cancelGrenadeHold(){
  player.demoHeld=false;
  if(player.demoPreview){ scene.remove(player.demoPreview); player.demoPreview.geometry.dispose(); player.demoPreview.material.dispose(); player.demoPreview=null; }
  if(player.demoCircle){ scene.remove(player.demoCircle); player.demoCircle=null; }
}
function throwGrenade(){
  if(!player.demoHeld) return;
  player.demoHeld=false;
  if(player.demoPreview){ scene.remove(player.demoPreview); player.demoPreview.geometry.dispose(); player.demoPreview.material.dispose(); player.demoPreview=null; }
  if(player.demoCircle){ scene.remove(player.demoCircle); player.demoCircle=null; }
  if(matchState!=='playing' || !player.alive) return;
  player.skillCd = CLASS_DEFS.demo.cd;
  const origin = camera.getWorldPosition(new THREE.Vector3()).clone();
  projectiles.push({ pos:origin, vel:grenadeThrowVel(), team:'blue', shooter:player,
    type:'grenade', dmg:100, radius: 10.0, life: 8, mesh:null });
  SND.switchW();
}

  // ==== [Tgh-2无人机] 原码 2263-2706 行 ====
let droneMsgT = 0; // Tgh-2 提示冷却（避免一次爆炸弹多条）

// ============================================================
//  Tgh-2 网格自动寻路（BFS，地图轴对齐矩形碰撞体适合网格化）
// ============================================================
const NAV_CELL = 2.0;                       // 网格单元边长
const NAV_DIM = Math.ceil(MAP_HALF*2/NAV_CELL);
const navWalk = new Uint8Array(NAV_DIM*NAV_DIM); // 1=可走 0=不可走

function buildNavGrid(){
  navWalk.fill(1);
  for(let j=0;j<NAV_DIM;j++){
    for(let i=0;i<NAV_DIM;i++){
      const cx=-MAP_HALF+i*NAV_CELL+NAV_CELL/2;
      const cz=-MAP_HALF+j*NAV_CELL+NAV_CELL/2;
      for(const c of colliders){
        if(c.max.y<0.35) continue;          // 过矮障碍忽略（无人机可从上方通过）
        if(collideCircle(c,cx,cz,0.55,0.02)){ navWalk[j*NAV_DIM+i]=0; break; } // 判定半径>碰撞半径0.5，留出贴墙安全余量
      }
    }
  }
}
function navIdx(x,z){
  const i=Math.max(0,Math.min(NAV_DIM-1,Math.floor((x+MAP_HALF)/NAV_CELL)));
  const j=Math.max(0,Math.min(NAV_DIM-1,Math.floor((z+MAP_HALF)/NAV_CELL)));
  return j*NAV_DIM+i;
}
function navCenter(idx){
  const i=idx%NAV_DIM, j=(idx-i)/NAV_DIM;
  return vec3(-MAP_HALF+i*NAV_CELL+NAV_CELL/2, 0, -MAP_HALF+j*NAV_CELL+NAV_CELL/2);
}
// BFS 寻路（8 方向），返回起点→终点的格子中心点序列（不含起点）；不可达返回 null
function findDronePath(sx,sz,tx,tz){
  const N=NAV_DIM, s=navIdx(sx,sz);
  let e=navIdx(tx,tz);
  if(!navWalk[e]){
    // 终点格被判定半径放大误标不可走（目标贴在墙/建筑边缘）：向四周找最近可走格作为替代终点
    const cameT=new Int32Array(N*N).fill(-2);
    const qT=new Int32Array(N*N);
    let h=0, t=0; cameT[e]=e; qT[t++]=e;
    let found2=false;
    const dirs2=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    while(h<t && !found2){
      const cur=qT[h++];
      const ci=cur%N, cj=(cur-ci)/N;
      for(let k=0;k<8;k++){
        const ni=ci+dirs2[k][0], nj=cj+dirs2[k][1];
        if(ni<0||nj<0||ni>=N||nj>=N) continue;
        const idx=nj*N+ni;
        if(cameT[idx]!==-2) continue;
        cameT[idx]=cur; qT[t++]=idx;
        if(navWalk[idx]){ e=idx; found2=true; break; }
      }
    }
    if(!found2) return null; // 终点被完全包围（目标在实心障碍内，不应发生）
  }
  if(s===e) return [];
  const came=new Int32Array(N*N).fill(-2);
  const q=new Int32Array(N*N);
  let head=0, tail=0;
  came[s]=s; q[tail++]=s;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let found=false;
  while(head<tail && !found){
    const cur=q[head++];
    const ci=cur%N, cj=(cur-ci)/N;
    for(let k=0;k<8;k++){
      const di=dirs[k][0], dj=dirs[k][1];
      const ni=ci+di, nj=cj+dj;
      if(ni<0||nj<0||ni>=N||nj>=N) continue;
      const idx=nj*N+ni;
      if(came[idx]!==-2 || !navWalk[idx]) continue;
      if(di!==0 && dj!==0){ // 对角移动要求两侧正交格也可走，避免斜穿墙角
        if(!navWalk[cj*N+ni] || !navWalk[nj*N+ci]) continue;
      }
      came[idx]=cur; q[tail++]=idx;
      if(idx===e){ found=true; break; }
    }
  }
  if(!found) return null;
  const path=[];
  let cur=e;
  while(cur!==s){ path.push(navCenter(cur)); cur=came[cur]; }
  path.reverse();
  return path;
}
function useMechanicSkill(){
  if(!player.alive || matchState!=='playing' || player.cls!=='mechanic') return;
  if(player.skillCd>0){ showCenter('技能冷却中'); return; }
  player.skillCd = CLASS_DEFS.mechanic.cd;
  // 收集所有敌人，尽量让两个Tgh-2锁定不同目标
  const enemies=[];
  bots.forEach(b=>{ if(b.team!==player.team && b.alive) enemies.push(b); });
  if(player2 && player2.alive && player2.team!==player.team) enemies.push(player2);
  enemies.sort((a,b)=>dist2(a.pos,player.pos)-dist2(b.pos,player.pos));
  const t1 = enemies[0] || null;
  const t2 = enemies[1] || enemies[0] || null;
  // 先放第一个Tgh-2
  spawnDrone(player.pos.clone(), player.team, t1, player);
  showCenter('Tgh-2 已放出！'); SND.switchW();
  // 1秒后放第二个Tgh-2（检查玩家状态）
  setTimeout(()=>{
    if(player.alive && matchState==='playing' && player.cls==='mechanic'){
      // 重新选择目标（原目标可能已阵亡）
      const enemies2=[];
      bots.forEach(b=>{ if(b.team!==player.team && b.alive) enemies2.push(b); });
      if(player2 && player2.alive && player2.team!==player.team) enemies2.push(player2);
      enemies2.sort((a,b)=>dist2(a.pos,player.pos)-dist2(b.pos,player.pos));
      const t2final = enemies2[1] || enemies2[0] || t2;
      spawnDrone(player.pos.clone(), player.team, t2final, player);
    }
  }, 1000);
}
function useCommanderSkill(){
  if(!player.alive || matchState!=='playing' || player.cls!=='commander') return;
  if(player.skillCd>0){ showCenter('技能冷却中'); return; }
  const opts = bots.filter(b=>b.team==='red' && b.alive && b.health>CMD_HP_THRESHOLD && !isTargetMarked(b));
  if(!opts.length){ showCenter('没有可标记的目标（需 >80 血且未被标记）'); return; }
  openCmdMenu(opts);
}
function openCmdMenu(opts){
  window.__cmdMenuOpen = true; // 标志：本次解锁不触发暂停
  document.getElementById('cmdmenu').style.display='block';
  if(document.pointerLockElement) document.exitPointerLock();
  // 实时刷新选人列表（目标血量/存活实时变化）
  if(window.__cmdRefresh) clearInterval(window.__cmdRefresh);
  window.__cmdRefresh = setInterval(refreshCmdList, 200);
  refreshCmdList();
}
function refreshCmdList(){
  if(document.getElementById('cmdmenu').style.display!=='block'){ if(window.__cmdRefresh){ clearInterval(window.__cmdRefresh); window.__cmdRefresh=null; } return; }
  const list=document.getElementById('cmdlist');
  list.innerHTML='';
  // 玩家死亡则自动关闭菜单
  if(!player.alive || matchState!=='playing'){ closeCmdMenu(); return; }
  const opts = bots.filter(b=>b.team==='red' && b.alive && b.health>CMD_HP_THRESHOLD && !isTargetMarked(b));
  if(!opts.length){
    const none=document.createElement('div');
    none.textContent='无可标记目标（需 >80 血且未被标记）';
    none.style.cssText='color:#8a93a5;font-size:14px;padding:8px;';
    list.appendChild(none);
  } else {
    opts.forEach(o=>{
      const btn=document.createElement('button');
      btn.textContent='['+CLASS_DEFS[o.cls].name+']'+o.name+'（'+Math.ceil(o.health)+' 血）';
      btn.style.cssText='padding:10px 14px; border:1px solid #4a5a74; border-radius:8px; background:#16202f; color:#e8f0ff; font-size:16px; font-weight:700; cursor:pointer;';
      btn.onmouseenter=()=>{ btn.style.background='#1f2f47'; };
      btn.onmouseleave=()=>{ btn.style.background='#16202f'; };
      btn.onclick=()=>{
        // 菜单打开期间目标可能被人机指挥官标记：此时点击则刷新菜单移除该目标，而非无反应
        if(isTargetMarked(o) || !o.alive){ refreshCmdList(); return; }
        closeCmdMenu(); selectCmdTarget(player, o);
      };
      list.appendChild(btn);
    });
  }
  const cancel=document.createElement('button');
  cancel.textContent='取消';
  cancel.style.cssText='padding:8px 14px; border:1px solid #5a3a3a; border-radius:8px; background:#22141a; color:#ff9a9a; font-size:14px; font-weight:700; cursor:pointer; margin-top:4px;';
  cancel.onclick=closeCmdMenu;
  list.appendChild(cancel);
}
function closeCmdMenu(){
  document.getElementById('cmdmenu').style.display='none';
  document.getElementById('cmdlist').innerHTML='';
  if(window.__cmdRefresh){ clearInterval(window.__cmdRefresh); window.__cmdRefresh=null; }
  window.__cmdMenuOpen = false;
  // 恢复指针锁定继续游戏（不暂停）
  if(matchState==='playing' && player.alive && !document.pointerLockElement) canvas.requestPointerLock();
}
// 检查目标是否已被任意指挥官标记（全局去重，多指挥官时不能选已有目标）
function isTargetMarked(target){
  return cmdState.blue.marks.some(m=>m.target===target) ||
         cmdState.red.marks.some(m=>m.target===target);
}
// 获取某队所有标记目标（用于集火优先攻击）
function getCmdMarks(team){ return cmdState[team].marks; }
// 选中标记目标（owner=玩家或人机指挥官）；弹提示颜色按指挥官阵营；多指挥官时每人可标记不同目标
function selectCmdTarget(owner, target){
  if(!target || !target.alive) return;
  // 多指挥官时：目标已被其他指挥官标记则不能再选
  if(isTargetMarked(target)) return;
  const team = owner===player ? 'blue' : owner.team;
  // 阵营校验：只能标记敌方，防止标记出现在队友头上
  const targetTeam = target===player ? 'blue' : target.team;
  if(targetTeam===team){ console.warn('指挥官试图标记队友，已阻止:', team, target.name||'你'); return; }
  const cm = cmdState[team];
  // 该指挥官已有标记则先清除旧标记
  const oldIdx = cm.marks.findIndex(m=>m.owner===owner);
  if(oldIdx>=0){ setCmdMark(cm.marks[oldIdx].target, false); cm.marks.splice(oldIdx, 1); }
  cm.marks.push({target, owner});
  cleanupCmdMarks(); // 选择新目标前先清除所有残留标记
  setCmdMark(target, true);
  if(owner===player) player.skillCd = 8; // 标记冷却
  const color = team==='blue' ? '#5aa8ff' : '#ff7a7a';
  showCenter('['+CLASS_DEFS[target.cls].name+']'+target.name+' 被选中了！', color);
  SND.healDone();
  spawnParticles(target.pos.clone().add(vec3(0,1.6,0)), 0xffd24d, 10, 2.2);
}
// 人机指挥官选择目标：敌方 >80 血人机优先（随机），无则选血量最高敌方人机；排除已被其他指挥官标记的目标
function pickCmdTarget(b){
  const enemyTeam = b.team==='blue' ? 'red' : 'blue';
  const cands = bots.filter(o=>o.team===enemyTeam && o.alive && !isTargetMarked(o));
  if(!cands.length) return null;
  const strong = cands.filter(o=>o.health>CMD_HP_THRESHOLD);
  const pool = strong.length ? strong : cands;
  return pick(pool);
}
// —— 黑客：按 E 放置黑客电脑（实体），9 秒后自动销毁；期间每 3 秒释放 EMP（共 3 次：3s、6s、销毁时第 3 次），放下瞬间不释放，半径 25，每次命中 2 秒武器干扰，CD 18s ——
const HACK_TOWER_LIFE = 9, HACK_TOWER_PERIOD = 3, HACK_EMP_RADIUS = 30, HACK_EMP_DUR = 2;
// hackTowers 由 header 声明
function spawnHackTower(pos, team){
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9,0.15,0.7), new THREE.MeshStandardMaterial({ color:0x22252b, roughness:0.8 }));
  base.position.y=0.08; base.castShadow=true; g.add(base);
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.7,0.5,0.06), new THREE.MeshStandardMaterial({ color:0x2fd4e0, emissive:0x0aa0b0, emissiveIntensity:0.7 }));
  scr.position.set(0,0.45,-0.3); g.add(scr);
  const kbd = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.04,0.3), new THREE.MeshStandardMaterial({ color:0x1a1d22 }));
  kbd.position.set(0,0.2,0.22); g.add(kbd);
  const ant = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.5,0.04), new THREE.MeshStandardMaterial({ color:0x6f7a86, metalness:0.5 }));
  ant.position.set(0.35,0.45,0.1); g.add(ant);
  const blink = new THREE.Mesh(new THREE.BoxGeometry(0.08,0.08,0.08), new THREE.MeshBasicMaterial({ color:0xff4040 }));
  blink.position.set(0.3,0.72,0); g.add(blink);
  // EMP 技能范围空心圆圈（蓝方=蓝色，红方=红色）——顶点已在 XZ 平面（平放地面），无需旋转
  const rPts=[];
  for(let i=0;i<=64;i++){ const a=i/64*Math.PI*2; rPts.push(new THREE.Vector3(Math.cos(a)*HACK_EMP_RADIUS, 0, Math.sin(a)*HACK_EMP_RADIUS)); }
  const rGeo=new THREE.BufferGeometry().setFromPoints(rPts);
  const rLine=new THREE.LineLoop(rGeo, new THREE.LineBasicMaterial({ color: team==='blue'?0x3a8bff:0xff4a4a, transparent:true, opacity:0.85 }));
  rLine.position.y=0.05; g.add(rLine);
  // 微弱填充，提示范围（RingGeometry 默认在XY平面，需旋转平放地面）
  const rFill=new THREE.Mesh(new THREE.RingGeometry(HACK_EMP_RADIUS-0.3, HACK_EMP_RADIUS, 64),
    new THREE.MeshBasicMaterial({ color: team==='blue'?0x3a8bff:0xff4a4a, transparent:true, opacity:0.12, side:THREE.DoubleSide, depthWrite:false }));
  rFill.rotation.x=-Math.PI/2; rFill.position.y=0.04; g.add(rFill);
  g.position.set(pos.x, 0, pos.z); // 关键：模型同步到放置点（否则显示在地图原点）
  scene.add(g);
  const tw = { pos: vec3(pos.x,0,pos.z), team, group:g, life:HACK_TOWER_LIFE, timer:0, empCount:0 };
  hackTowers.push(tw);
  return tw;
}
function updateHackTowers(dt){
  for(let i=hackTowers.length-1;i>=0;i--){
    const tw = hackTowers[i];
    tw.group.position.set(tw.pos.x, 0, tw.pos.z); // 模型跟随塔位置
    tw.timer += dt;
    const tick = Math.floor(tw.timer / HACK_TOWER_PERIOD);
    while(tw.empCount < tick){ tw.empCount++; empBlast(tw); } // 3s、6s、9s 共3次（放下瞬间不释放）
    if(tw.timer >= tw.life){
      scene.remove(tw.group); hackTowers.splice(i,1);
    }
  }
}
// EMP 冲击：半径25内所有敌人武器被干扰 2 秒
function empBlast(tw){ pushEvent({ t:'emp', x:+tw.pos.x.toFixed(2), y:0.12, z:+tw.pos.z.toFixed(2), r:HACK_EMP_RADIUS, tm:tw.team });
  spawnParticles(tw.pos.clone().add(vec3(0,0.5,0)), 0x2fd4e0, 22, 3.8);
  SND.shotgun();
  if(tw.team==='red' && player.alive && player.pos.distanceTo(tw.pos)<HACK_EMP_RADIUS) player.empT = HACK_EMP_DUR;
  for(const b of bots){
    if(!b.alive || b.team===tw.team) continue;
    if(b.pos.distanceTo(tw.pos)<HACK_EMP_RADIUS) b.empT = HACK_EMP_DUR;
  }
}
function useHackerSkill(){
  if(!player.alive || matchState!=='playing' || player.cls!=='hacker') return;
  if(player.skillCd>0){ showCenter('技能冷却中'); return; }
  player.skillCd = CLASS_DEFS.hacker.cd;
  spawnHackTower(player.pos.clone(), 'blue');
  showCenter('已放置黑客电脑！'); SND.switchW();
}
var __droneSeq = 0;
function spawnDrone(pos, team, target, owner){
  const g = new THREE.Group();
  // 外观：长宽与角色一致(0.8×0.5)，高约角色的1/4(0.5)，小履带机器人
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8,0.32,0.5), new THREE.MeshStandardMaterial({ color: team==='blue'?0x2f7bff:0xff5a5a, emissive:0x000000 }));
  body.position.y = 0.22; body.castShadow=true; g.add(body);
  const treadL = new THREE.Mesh(new THREE.BoxGeometry(0.84,0.1,0.14), new THREE.MeshStandardMaterial({ color:0x1a1d22 }));
  treadL.position.set(0,0.08,0.2); g.add(treadL);
  const treadR = treadL.clone(); treadR.position.z=-0.2; g.add(treadR);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24,0.14,0.1), new THREE.MeshBasicMaterial({ color:0xffe14d }));
  eye.position.set(0,0.4,0.28); g.add(eye);
  scene.add(g);
  const drone = {
    pos: vec3(pos.x, 0, pos.z), vel:vec3(), team, target:target||null, owner:owner||null,
    hp:DRONE_HP, life:DRONE_LIFE, group:g, mesh:body, alive:true, _id:(++__droneSeq),
    hitbox:{ body:new THREE.Box3() },
    path:null, pathGoal:null, pathT:0, _repath:false,
    _faceX:0, _faceZ:-1, _moveT:0, _movedAcc:0, _ghostT:0
  };
  updateDroneHitbox(drone);
  drones.push(drone);
  return drone;
}
function updateDroneHitbox(d){
  d.hitbox.body.min.set(d.pos.x-0.4, d.pos.y, d.pos.z-0.3);
  d.hitbox.body.max.set(d.pos.x+0.4, d.pos.y+0.5, d.pos.z+0.3);
}
// 目标被减速/无法打药
function applyDroneHit(d, ent){
  // Tgh-2 提示：仅玩家是机械师且该 Tgh-2 为玩家释放时可见
  if(player.cls==='mechanic' && d.owner===player && droneMsgT<=0){
    droneMsgT = 1.2;
    showCenter('Tgh-2命中目标！', ent===player ? '#5aa8ff' : (ent.team==='blue' ? '#5aa8ff' : '#ff6a6a'));
    SND.hit();
  }
  if(ent===player){
    if(player.ghostT>0 || player.spawnProtect>0) return;
    applyDamage('player', null, DRONE_DMG, false, null, 'drone');
    droneBlack = 1; // Tgh-2 命中：屏幕大幅泛黑
  } else {
    if(!ent.alive || ent.spawnProtect>0) return;
    if(ent.ghostT>0) return;
    applyDamage('ent', ent, DRONE_DMG, false, null, 'drone');
  }
  ent.slowT = DRONE_SLOW_T;               // 减速 50% 持续 5 秒
  ent.healT = 0;                          // 期间无法打药：中断正在进行的打药
  if(ent===player){ document.getElementById('healwrap').style.display='none'; }
  else if(ent.healBar) ent.healBar.visible=false;
}
// Tgh-2 爆炸：小范围 AoE debuff（对范围内所有敌方造成伤害+减速+无法打药）
function droneExplodeAoE(d){
  spawnExplosion(d.pos, 1.0);
  spawnParticles(d.pos, 0xff9a3c, 12, 3.0);
  SND.shotgun();
  if(d.team==='red' && player.alive && player.spawnProtect<=0 && player.ghostT<=0 && player.pos.distanceTo(d.pos)<DRONE_BLAST_R){
    applyDroneHit(d, player);
  }
  for(const b of bots){
    if(!b.alive || b.team===d.team || b.spawnProtect>0 || b.ghostT>0) continue;
    if(b.pos.distanceTo(d.pos)<DRONE_BLAST_R) applyDroneHit(d, b);
  }
}
function updateDrones(dt){
  for(let i=drones.length-1;i>=0;i--){
    const d = drones[i];
    // 被击毁（fireShot 标记 alive=false/hp<=0）：立即爆炸（小范围 debuff）并移除建模
    if(!d.alive || d.hp<=0){
      onDroneDestroyed(d);
      if(player.cls==='mechanic' && d.owner===player && droneMsgT<=0){ droneMsgT=1.2; showCenter('Tgh-2被击毁！', d.team==='blue' ? '#5aa8ff' : '#ff6a6a'); SND.switchW(); }
      droneExplodeAoE(d);
      scene.remove(d.group); drones.splice(i,1); continue;
    }
    d.life -= dt;
    droneMsgT = Math.max(0, droneMsgT-dt);
    // 超时自毁（无伤害，仅小爆炸特效）
    if(d.life<=0){
      spawnExplosion(d.pos, 0.5);
      scene.remove(d.group); drones.splice(i,1); continue;
    }
    // 目标有效性：原目标存活则继续追，阵亡/隐身/无敌/同队则自动更换
    if(d.target){
      const ok = d.target===player
        ? (d.team==='red' && player.alive && player.spawnProtect<=0 && player.ghostT<=0)
        : (d.target.alive && d.target.team!==d.team && d.target.spawnProtect<=0 && d.target.ghostT<=0);
      if(!ok) d.target=null;
    }
    if(!d.target){
      // 无目标：选择最近的可用敌方目标（玩家或人机）
      let best=null, bd=1e9;
      if(d.team==='red' && player.alive && player.spawnProtect<=0 && player.ghostT<=0){
        const dist=player.pos.distanceTo(d.pos);
        if(dist<bd){ bd=dist; best=player; }
      }
      for(const b of bots){
        if(!b.alive || b.team===d.team) continue;
        if(b.ghostT>0) continue; // 幽灵隐身不被追踪
        const dist=b.pos.distanceTo(d.pos);
        if(dist<bd){ bd=dist; best=b; }
      }
      d.target = best;
    }
    if(d.target){
      const best = d.target;
      const dx = best.pos.x-d.pos.x, dz = best.pos.z-d.pos.z;
      const dist = Math.hypot(dx,dz)||1;
      // —— 网格自动寻路移动（BFS）；无路径/路径失效时直行兜底；卡死3秒自动暴力穿墙0.8秒 ——
      const sp=DRONE_SPEED;
      let amx=0, amz=0; // 本帧实际位移（用于面朝移动方向）
      if(d._ghostT>0){
        // 暴力穿墙：无视除玩家/人机外的碰撞，直接朝目标直线移动（接触自爆仍按距离触发）
        d._ghostT-=dt;
        d.pos.x += dx/dist*sp*dt;
        d.pos.z += dz/dist*sp*dt;
        d.pos.x = clamp(d.pos.x,-MAP_HALF+0.5,MAP_HALF-0.5);
        d.pos.z = clamp(d.pos.z,-MAP_HALF+0.5,MAP_HALF-0.5);
        amx=dx/dist*sp*dt; amz=dz/dist*sp*dt;
      } else {
        const needRepath = !d.path || !d.pathGoal || d._repath
          || Math.hypot(d.pathGoal.x-best.pos.x, d.pathGoal.z-best.pos.z) > 2.5
          || d.pathT<=0;
        if(needRepath){
          d.path = findDronePath(d.pos.x, d.pos.z, best.pos.x, best.pos.z);
          d.pathGoal = vec3(best.pos.x, 0, best.pos.z);
          d.pathT = 0.6;   // 定时刷新路径，跟随目标移动
          d._repath = false;
        }
        let moved=false;
        if(d.path && d.path.length){
          while(d.path.length && Math.hypot(d.path[0].x-d.pos.x, d.path[0].z-d.pos.z) < 0.7) d.path.shift();
          if(d.path.length){
            const wp=d.path[0];
            const pdx=wp.x-d.pos.x, pdz=wp.z-d.pos.z;
            const pd=Math.hypot(pdx,pdz)||1;
            const ox=d.pos.x, oz=d.pos.z;
            moveEntity(d, pdx/pd*sp*dt, pdz/pd*sp*dt, dt);
            moved = Math.abs(d.pos.x-ox)+Math.abs(d.pos.z-oz) > 0.004;
            if(!moved) d._repath=true; // 路径点被挡（路径失效）→ 下帧重寻
            amx=d.pos.x-ox; amz=d.pos.z-oz;
          }
        }
        if(!moved){
          const ox=d.pos.x, oz=d.pos.z;
          moveEntity(d, dx/dist*sp*dt, dz/dist*sp*dt, dt); // 直行兜底
          amx=d.pos.x-ox; amz=d.pos.z-oz;
        }
      }
      // 卡死检测：3秒内累计位移过小 → 暴力穿墙 0.8 秒，防止永久卡死
      d._moveT=(d._moveT||0)+dt;
      d._movedAcc=(d._movedAcc||0)+(Math.abs(amx)+Math.abs(amz));
      if(d._moveT>=3){
        if(d._movedAcc<1.5) d._ghostT=0.8;
        d._moveT=0; d._movedAcc=0;
      }
      // 面朝移动方向（本帧有位移则更新朝向向量，否则保持上次朝向）
      if(Math.abs(amx)+Math.abs(amz)>0.0001){ d._faceX=amx; d._faceZ=amz; }
      d.group.rotation.y = lerpAngle(d.group.rotation.y, Math.atan2(d._faceX||0, d._faceZ||0), 12*dt);
    }
    d.group.position.set(d.pos.x, d.pos.y, d.pos.z);
    // 路径上碰到任意敌方单位（非本队，含非锁定目标）→ 立即爆炸（小范围 debuff）
    if(d.target){
      let contact=null;
      if(player.alive && d.team==='red' && player.spawnProtect<=0 && player.ghostT<=0 && player.pos.distanceTo(d.pos)<DRONE_RADIUS) contact=player;
      if(!contact){
        for(const b of bots){
          if(!b.alive || b.team===d.team || b.spawnProtect>0 || b.ghostT>0) continue;
          if(b.pos.distanceTo(d.pos)<DRONE_RADIUS){ contact=b; break; }
        }
      }
      if(contact){
        // Tgh-2命中目标提示（仅玩家机械师释放的Tgh-2可见）
        if(player.cls==='mechanic' && d.owner===player && droneMsgT<=0){ droneMsgT=1.2; showCenter('Tgh-2命中目标！', d.team==='blue' ? '#5aa8ff' : '#ff6a6a'); SND.switchW(); }
        droneExplodeAoE(d);
        scene.remove(d.group); drones.splice(i,1); continue;
      }
    }
    updateDroneHitbox(d);
  }
}

  // ==== [人机技能] 原码 2815-2908 行 ====
function botUseSkill(b){
  if(b.skillCd>0 || !b.alive) return;
  // 医疗兵：不依赖目标，自己血量<75优先自疗，否则治疗血量<70的最近队友（含玩家）
  if(b.cls==='medic'){
    const lowTeammate = nearestLowTeammate(b, 70);
    const selfLow = b.health<75;
    if(b.skillCharges>0 && (selfLow || lowTeammate)){
      b.skillCharges--;
      if(selfLow){
        const heal = Math.min((b.maxHealth||100)-b.health, 40*healMulFor(b)); b.health+=heal; b.statHeal=(b.statHeal||0)+heal;
        spawnParticles(b.pos.clone().add(vec3(0,1.3,0)),0x3ddc84,10,1.8);
      } else if(lowTeammate){
        const heal = Math.min((lowTeammate.maxHealth||100)-lowTeammate.health, 30*healMulFor(lowTeammate)); lowTeammate.health+=heal; b.statHeal=(b.statHeal||0)+heal;
        spawnParticles(lowTeammate.pos.clone().add(vec3(0,1.3,0)),0x3ddc84,10,1.8);
        if(lowTeammate===player) healFlash = Math.max(healFlash,0.6); // 治疗玩家时屏幕泛绿
      }
    }
    return;
  }
  // 不死鸟：不依赖目标，血量低于30自动开启不死鸟时刻（保命反打）；技能期间增大追击概率
  if(b.cls==='phoenix'){
    if(b.health < 30 && b.phoenixT<=0){
      b.phoenixT = CLASS_DEFS.phoenix.dur;
      b.skillCd = CLASS_DEFS.phoenix.cd;
      spawnParticles(b.pos.clone().add(vec3(0,1,0)), 0x1a1a1a, 20, 3.0);
    }
    return;
  }
  // 其余职业需要目标
  const tPos = b.target==='player' ? player.pos : (b.target?b.target.pos:null);
  if(!tPos) return;
  const d = b.pos.distanceTo(tPos);
  if(b.cls==='samurai'){
    if(d < 12 && (b.frenzyT||0)<=0) samuraiCast(b);
    return;
  }
  if(b.cls==='demo'){
    // 蓄力相应时间后投掷：距离越远蓄力越久（0.6s起步，最多5.0s到峰值）
    if(d>4 && d<120){
      b.skillCd = CLASS_DEFS.demo.cd;
      b.demoPower = demoPowerForRange(Math.min(d,108));
      b.demoCharge = DEMO_CHARGE_BASE + b.demoPower*DEMO_CHARGE_FULL;
      b.demoTgt = tPos.clone(); // 快照目标位置，蓄力期间目标移动/被遮挡仍朝该处投掷
      b.demoCharging = true;
    }
  } else if(b.cls==='rocket'){
    if(d>5 && d<120){
      b.skillCd = 5; // 更频繁开炮：CD从9秒降至5秒
      const dir = tPos.clone().sub(b.pos).normalize();
      const vel = dir.clone().multiplyScalar(65); // 炮弹速度提升，更快到达目标
      projectiles.push({ pos:vec3(b.pos.x, b.pos.y+1.3, b.pos.z), vel, team:b.team, shooter:b,
        type:'rocket', dmg:100, splashDmg:60, radius: 9.5, life: 6, gravity:false, mesh:makeProjMesh(0x9aa0a8) });
    }
  } else if(b.cls==='assault'){
    // 目标较远时开启极速追击
    if(d>8 && d<80){
      b.assaultT = CLASS_DEFS.assault.dur;
      b.skillCd = CLASS_DEFS.assault.cd;
      spawnParticles(b.pos.clone().add(vec3(0,0.8,0)), 0x66ccff, 14, 2.4); // 开启爆发特效
    }
  } else if(b.cls==='sniper'){
    // 远距离且能看到目标时才开启手感模式（隔着掩体打不到不开技能）
    const see = b.target==='player' ? (player.alive && canSeeBot(b,'player')) : (b.target.alive && canSeeBot(b,b.target));
    if(d>20 && see){
      b.snipeT = CLASS_DEFS.sniper.dur;
      b.skillCd = CLASS_DEFS.sniper.cd;
    }
  } else if(b.cls==='ghost'){
    // 距离足够绕后时开启隐身（8~45：既有绕后空间，又能在6秒内绕到目标背后），不再依赖血量低
    if(d>8 && d<45){
      b.ghostT = CLASS_DEFS.ghost.dur;
      b.skillCd = CLASS_DEFS.ghost.cd;
      setGhostVisual(b,true);
    }
  } else if(b.cls==='mechanic'){
    // 有目标且技能CD好：立即释放2个追踪机器人 Tgh-2，尽量锁定不同目标
    b.skillCd = CLASS_DEFS.mechanic.cd;
    // 收集所有敌人，尽量让两个Tgh-2锁定不同目标
    const enemies=[];
    bots.forEach(o=>{ if(o.team!==b.team && o.alive && o!==b) enemies.push(o); });
    if(player.alive && player.team!==b.team) enemies.push(player);
    if(player2 && player2.alive && player2.team!==b.team) enemies.push(player2);
    enemies.sort((a,c)=>a.pos.distanceToSquared(b.pos)-c.pos.distanceToSquared(b.pos));
    const t1 = enemies[0] || (b.target==='player' ? player : (b.target||null));
    const t2 = enemies[1] || enemies[0] || (b.target==='player' ? player : (b.target||null));
    spawnDrone(b.pos.clone(), b.team, t1, b);
    spawnDrone(b.pos.clone(), b.team, t2, b);
  } else if(b.cls==='hacker'){
    // 目标在 32 范围内且 CD 好时放置黑客电脑（自主定时释放 EMP 干扰敌人武器；无需看见目标）
    if(d<32){
      b.skillCd = CLASS_DEFS.hacker.cd;
      spawnHackTower(b.pos.clone(), b.team);
    }
  }
}


const HEAL_TIME = 4, HEAL_AMOUNT = 50;

  // ==== [人机感知与AI] 原码 2969-3815 行 ====
function botEye(b){ return vec3(b.pos.x, b.pos.y+1.55, b.pos.z); }
function botChest(b){ return vec3(b.pos.x, b.pos.y+0.95, b.pos.z); }
function botFacing(b){ return vec3(Math.sin(b.yaw),0,Math.cos(b.yaw)); }
function playerChest(){ return vec3(player.pos.x, player.pos.y+0.95, player.pos.z); }

function canSeeBot(b, target){
  // 隐形目标不可见（幽灵职业）
  if(target==='player'||target===player){ if(player.ghostT>0) return false; }
  else if(target==='player2'||target===player2){ if(player2.ghostT>0) return false; }
  else if(target && target.ghostT>0) return false;
  let chest, eye;
  if(target==='player' || target===player){ chest=playerChest(); }
  else if(target==='player2' || target===player2){ chest=vec3(player2.pos.x,player2.pos.y+0.95,player2.pos.z); }
  else chest=botChest(target);
  eye = botEye(b);
  const d = eye.distanceTo(chest);
  if(d>105) return false;
  // 视野角度
  const fwd = botFacing(b);
  const toDir = chest.clone().sub(eye).normalize();
  const ang = Math.acos(clamp(fwd.dot(toDir),-1,1));
  if(ang > 1.75) return false;
  // 视线遮挡
  if(lineBlocked(eye, chest, b)) return false;
  return true;
}

function botUpdateTarget(b){
  // 狙击手人机：全图透视感知，不因看不见而丢失目标（保留原全图锁定机制）
  if(b.cls==='sniper'){
    if(b.target){
      const alive = b.target==='player' ? player.alive : b.target.alive;
      if(!alive){ b.target=null; b.lastKnown=null; }
      else {
        // 目标进入隐身状态：即使狙击手也立即丢失目标（幽灵隐身不可被锁定）
        const targetGhost = b.target==='player' ? player.ghostT>0 : b.target.ghostT>0;
        if(targetGhost){ b.target=null; b.lastKnown=null; }
        else { b.lastKnown = (b.target==='player' ? player.pos : b.target.pos).clone(); }
      }
    } else {
      // 狙击手：全图最近敌人都能成为目标（透视）；但隐身幽灵不能被锁定
      const cand=[];
      if(b.team!==player.team && player.alive && player.ghostT<=0) cand.push({t:'player', d:b.pos.distanceTo(player.pos)});
      if(dualMode && b.team!==player2.team && player2.alive && player2.ghostT<=0) cand.push({t:'player2', d:b.pos.distanceTo(player2.pos)});
      for(const o of bots){ if(o.team!==b.team && o.alive && o.ghostT<=0) cand.push({t:o, d:b.pos.distanceTo(o.pos)}); }
      let best=null, bestD=1e9;
      for(const c of cand){ if(c.d<bestD){ bestD=c.d; best=c; } }
      if(best){ b.target=best.t; b.lastKnown=(best.t==='player'?player.pos:(best.t==='player2'?player2.pos:best.t.pos)).clone(); }
    }
    return;
  }
  // 普通职业：目标已死亡则清除；目标进入隐身立即丢失；看不到目标超过2秒则丢失目标
  if(b.target){
    const alive = b.target==='player' ? player.alive : (b.target==='player2' ? player2.alive : b.target.alive);
    if(!alive){ b.target=null; b.lastKnown=null; b.targetLostT=0; return; }
    // 目标进入隐身状态：立即丢失目标（幽灵隐身不可被锁定）
    const targetGhost = b.target==='player' ? player.ghostT>0 : (b.target==='player2' ? player2.ghostT>0 : b.target.ghostT>0);
    if(targetGhost){ b.target=null; b.lastKnown=null; b.targetLostT=0; return; }
    if(b.targetLostT > 2){ b.target=null; b.lastKnown=null; b.targetLostT=0; return; }
    const canSeeNow = b.target==='player' ? (player.alive && canSeeBot(b,'player')) : (b.target==='player2' ? (player2.alive && canSeeBot(b,'player2')) : (b.target.alive && canSeeBot(b,b.target)));
    if(canSeeNow){ b.lastKnown = (b.target==='player' ? player.pos : (b.target==='player2' ? player2.pos : b.target.pos)).clone(); }
    return;
  }
  // 指挥官集火目标：若本队任意指挥官已选中敌方目标且能看见，优先攻击（多目标取最近可见）
  const marks = cmdState[b.team].marks;
  let bestMark=null, bestMarkD=1e9;
  for(const mk of marks){
    if(mk.target.alive && canSeeBot(b, mk.target)){
      const d = b.pos.distanceTo(mk.target.pos);
      if(d<bestMarkD){ bestMarkD=d; bestMark=mk; }
    }
  }
  if(bestMark){
    b.target = bestMark.target; b.targetLostT=0; b.lastKnown = bestMark.target.pos.clone(); return;
  }
  // 寻找新目标：可见敌人优先，其次全图最近敌人（所有人都能成为目标）；隐身幽灵不可被锁定
  const cand=[];
  if(b.team!==player.team && player.alive && player.ghostT<=0){
    cand.push({ t:'player', d:b.pos.distanceTo(player.pos), see:canSeeBot(b,'player') });
  }
  if(dualMode && b.team!==player2.team && player2.alive && player2.ghostT<=0){
    cand.push({ t:'player2', d:b.pos.distanceTo(player2.pos), see:canSeeBot(b,'player2') });
  }
  for(const o of bots){
    if(o.team===b.team || !o.alive || o.ghostT>0) continue;
    cand.push({ t:o, d:b.pos.distanceTo(o.pos), see:canSeeBot(b,o) });
  }
  let best=null;
  // 可见敌人优先，但考虑被同队队友锁定数（分散作战，避免多人追同一目标）
  let seeBest=null, seeScore=1e9;
  for(const c of cand){
    if(!c.see) continue;
    let locks=0;
    for(const o of bots){ if(o.team===b.team && o.alive && o.target===c.t) locks++; }
    const thp = (c.t==='player' ? player.health : c.t.health) || 100;
    let score = c.d * (1 + locks*0.6) * (1 + thp/100*0.3); // 分散作战+低血敌人优先
    if(locks>=2) score *= 1.4; // 被2人以上锁定显著降权
    // 同队支援：该目标正在攻击同队队友（队友最近被击且target是该目标）→ 优先攻击
    for(const o of bots){
      if(o.team===b.team && o.alive && o!==b && o.target===c.t && now()-o.lastHurt<2.5){ score *= 0.65; break; }
    }
    if(score<seeScore){ seeScore=score; seeBest=c; }
  }
  if(seeBest) best=seeBest;
  else {
    // 无可见目标：仅在40距离内感知最近敌人（模拟近距离脚步声/动静），超过40不锁定，避免全图穿墙锁敌
    let anyBest=null, anyD=1e9;
    for(const c of cand){ if(c.d<40 && c.d<anyD){ anyD=c.d; anyBest=c; } }
    best=anyBest;
  }
  if(best){
    b.target=best.t; b.targetLostT=0;
    b.lastKnown = (best.t==='player' ? player.pos : best.t.pos).clone();
  }
}

// 人机按距离切换武器：超远=狙，中=步枪，中近=冲锋枪，近=霰弹枪
function botSwitchWeapon(b, key){
  if(b.weaponKey===key) return;
  b.weaponKey = key;
  b.reloading = false;
  b.fireCd = 0.6;      // 切枪硬直，避免切枪抖动
  b.switchCd = 1.0;
  // 更新枪模外观
  const len = key==='sniper'?0.95 : key==='shotgun'?0.75 : key==='smg'?0.5 : 0.6;
  if(b.gun){
    b.gun.scale.z = len/0.55;
    b.gun.position.z = 0.45 + (len-0.55)/2;
  }
}

function botOnRoof(b){
  // 必须同时满足：高度达标 + 位置落在屋顶平台范围内（否则爬楼梯到第2级(y=2.5)就被误判上顶而卡在半楼梯）
  if(b.pos.y < 2.5) return false;
  const h = b.roof ? b.roof.house : null;
  if(!h) return false;
  return Math.abs(b.pos.x-h.x) <= h.W/2 && Math.abs(b.pos.z-h.z) <= h.D/2;
}
// 人机能否"看到"无人机（视线无遮挡才可攻击）
function canSeeDrone(b, d){
  const eye = botEye(b);
  const aim = d.pos.clone(); aim.y += 0.25; // 瞄准低矮机身中心
  const dir = aim.clone().sub(eye);
  const dist = dir.length();
  dir.normalize();
  const w = rayWorldHit(eye, dir, dist-0.1);
  return !w.box;
}
// 附近最近的可见敌队无人机（Tgh-2），用于"看到才优先摧毁"
function nearestEnemyDrone(b, range){
  let best=null, bd=range;
  for(const d of drones){
    if(!d.alive || d.team===b.team) continue;
    const dd=d.pos.distanceTo(b.pos);
    if(dd<bd && canSeeDrone(b, d)){ bd=dd; best=d; }
  }
  return best;
}
// 血量低时找最近掩体后的安全站位（站在掩体相对威胁的反方向面，避免楔在箱角）
function nearestCoverPoint(b){
  let best=null, bd=1e9;
  for(const c of COVER_DEFS){
    const dx=b.pos.x-c.x, dz=b.pos.z-c.z, d=dx*dx+dz*dz;
    if(d<bd){ bd=d; best=c; }
  }
  if(!best) return null;
  const r = Math.max(best.w,best.d)/2;
  const threat = b.target==='player' ? player.pos : (b.target?b.target.pos:null);
  let sx=best.x, sz=best.z;
  if(threat){
    const tx=threat.x-best.x, tz=threat.z-best.z;
    if(Math.abs(tx)>Math.abs(tz)) sx = best.x + Math.sign(tx)*(r+1.3);
    else sz = best.z + Math.sign(tz)*(r+1.3);
  } else {
    const dx=b.pos.x-best.x, dz=b.pos.z-best.z;
    if(Math.abs(dx)>Math.abs(dz)) sx = best.x + Math.sign(dx)*(r+1.3);
    else sz = best.z + Math.sign(dz)*(r+1.3);
  }
  return { x:sx, z:sz, cx:best.x, cz:best.z, r };
}
function nearestHouse(b){
  let best=null, bd=1e9;
  for(const h of HOUSES){
    const dx=h.x-b.pos.x, dz=h.z-b.pos.z, d=dx*dx+dz*dz;
    if(d<bd){ bd=d; best=h; }
  }
  return best;
}
// 判断点是否在任一建筑 footprint 范围内（用于室内作战模式，避免侧移撞墙卡住）
function pointInBuilding(p){
  for(const h of HOUSE_FOOTPRINTS){
    if(Math.abs(p.x-h.x) < h.w/2 && Math.abs(p.z-h.z) < h.d/2) return true;
  }
  return false;
}
// 返回点所在的建筑（用于门洞引导）
function buildingAt(p){
  for(const h of HOUSE_FOOTPRINTS){
    if(Math.abs(p.x-h.x) < h.w/2 && Math.abs(p.z-h.z) < h.d/2) return h;
  }
  return null;
}
// 返回建筑 h 离参考点 pos 最近的门洞位置（南北各一门，x 居中）
function nearestDoor(h, pos){
  const south = {x:h.x, z:h.z - h.d/2};
  const north = {x:h.x, z:h.z + h.d/2};
  const ds = (pos.x-south.x)**2 + (pos.z-south.z)**2;
  const dn = (pos.x-north.x)**2 + (pos.z-north.z)**2;
  return ds<dn ? south : north;
}
// 下楼：切回普通枪械并沿楼梯下到地面
function botRoofDown(b){
  if(!b.roof) return;
  b.roof.stage='toGround';
  botSwitchWeapon(b,'rifle');
}
// 放弃上楼（还没上去就出现目标/受伤）
function botRoofCancel(b){
  b.roof=null; b.roofCool=rand(10,20);
  botSwitchWeapon(b,'rifle');
}

function botUpdate(b, dt){
  b.switchCd = Math.max(0, b.switchCd-dt);
  if(b.skillCd>0) b.skillCd-=dt;
  if(b.assaultT>0) b.assaultT-=dt;
  if(b.frenzyT>0){ b.frenzyT=Math.max(0,b.frenzyT-dt); if(b.frenzyT===0){ b.frenzyExtra=0; b.samuraiFirst=0; if(b.weaponKey==='katana') botSwitchWeapon(b,'rifle'); } }
  if(b.snipeT>0) b.snipeT-=dt;
  if(b.moraleT>0) b.moraleT-=dt;
  if(b.empT>0) b.empT-=dt;
  // 指挥官人机：管理自己的标记目标（开局 2s 首次选中，目标淘汰后 3s 重选；多指挥官每人独立标记）
  if(b.cls==='commander'){
    const cm = cmdState[b.team];
    // 清理所有死亡目标的残留标记（防止标记残留导致多个标记）
    for(let ci=cm.marks.length-1;ci>=0;ci--){
      const mk = cm.marks[ci];
      if(!mk.target || !mk.target.alive){ setCmdMark(mk.target,false); cm.marks.splice(ci,1); }
    }
    const myMark = cm.marks.find(m=>m.owner===b);
    if(!myMark){
      if(b.cmdReselectT>0) b.cmdReselectT-=dt;
      else selectCmdTarget(b, pickCmdTarget(b));
    }
  }
  // 盾卫人机：盾牌在无受击一段时间后收起；盾碎强制收起
  if(b.shieldActive && (b.shieldHP<=0 || now()-b.lastHurt > 3)){
    b.shieldActive=false; if(b.shieldMesh) b.shieldMesh.visible=false;
  }
  if(b.ghostT>0){ b.ghostT-=dt; if(b.ghostT<=0){ b.ghostT=0; setGhostVisual(b,false); } }
  if(b.slowT>0) b.slowT-=dt;
  if(b.phoenixT>0){
    b.phoenixT-=dt;
    b._phoenixFxT = (b._phoenixFxT||0)-dt;
    if(b._phoenixFxT<=0){
      b._phoenixFxT = 0.08;
      spawnParticles(b.pos.clone().add(vec3(rand(-0.3,0.3),1.6,rand(-0.3,0.3))), 0x1a1a1a, 2, 0.8);
    }
  }
  // 医疗兵人机：8 秒自动充能（无 CD）
  if(b.cls==='medic'){
    if(b.skillCharges<CLASS_DEFS.medic.maxCharges){
      b.medicChargeT += dt;
      if(b.medicChargeT >= CLASS_DEFS.medic.cd){ b.medicChargeT = 0; b.skillCharges++; }
    } else b.medicChargeT = 0;
  }
  if(!b.alive){
    b.respawnT-=dt;
    if(isNaN(b.respawnT) || b.respawnT < -2 || b.respawnT > 15) b.respawnT = 2.0; // 计时器异常则快速复活
    if(b.respawnT<=0) respawnBot(b);
    return;
  }
  if(b.spawnProtect>0) b.spawnProtect-=dt;
  // 防御：存活但建模异常（visible=false/parent丢失/scale异常/位置在地下/子物体材质透明），强制修复
  if(!b.group.visible){ b.group.visible=true; }
  if(b.group && !b.group.parent){ scene.add(b.group); }
  if(b.group.scale.x<=0 || b.group.scale.y<=0 || b.group.scale.z<=0){ b.group.scale.set(1,1,1); }
  if(b.pos.y < -3){ b.pos.y = 0; b.vel.y=0; } // 掉到地下则复位
  // 防御：子物体（身体/头/帽子/枪/职业配件）可见性或材质透明度异常则重置（幽灵隐身材质未恢复导致建模消失）
  if(b.ghostT<=0){
    b.group.traverse(m=>{
      if(m.isMesh && m.material){
        const mats = Array.isArray(m.material)?m.material:[m.material];
        for(const mat of mats){
          if(mat.opacity < 0.1 && mat.transparent){ mat.opacity = 1; mat.transparent = false; }
          if(mat._gop!==undefined){ mat.opacity=mat._gop; mat.transparent=mat._gtr; mat._gop=undefined; }
        }
        if(m.visible===false && m!==b.shieldMesh && m!==b.healBar){ m.visible=true; }
    // 非盾卫人机：确保任何盾牌mesh不可见（防止残留）
    if(b.cls!=='shield' && m.geometry && m.geometry.type==='PlaneGeometry' && m.material && m.material.color && m.material.color.getHex()===0x4da6ff){ m.visible=false; }
      }
    });
  }

  // 打药：血量<50 自动找掩体打药（受伤由 applyDamage 中断读条）
  if(b.healT>0){
    b.healT-=dt;
    const hf = clamp((HEAL_TIME-b.healT)/HEAL_TIME,0,1);
    b.healFg.scale.x = hf;
    b.healFg.position.x = -0.55+0.55*hf;
    b.healBar.lookAt(camera.position);
    if(b.healT<=0){
      b.healT=0; b.healBar.visible=false;
      const _hb = b.health; b.health = Math.min(b.maxHealth||100, b.health + HEAL_AMOUNT*healMulFor(b)); b.statHeal=(b.statHeal||0)+(b.health-_hb);
      b.seekCover=null;
    }
  } else if(!b.seekCover && b.health<50 && !b.roof && b.slowT<=0){
    // 血量低：找最近掩体，过去打药；找不到掩体则原地打药（减速期间无法打药）
    const cv = nearestCoverPoint(b);
    if(cv){ b.seekCover=cv; }
    else { b.healT = HEAL_TIME * healTimeMulFor(b); b.healBar.visible=true; }
  }

  // 盾卫人机：受击（无论能否看到目标，含被偷袭）且盾血>50 → 立即开盾，并面向受击方向（防止背身开盾被穿）
  if(b.cls==='shield' && !b.shieldActive && b.shieldHP>50 && b.repairT<=0 && now()-b.lastHurt < 1.2){
    b.shieldActive = true;
    botShieldMesh(b).visible = true;
    // 开盾瞬间面向受击方向（正面判定依赖yaw朝向）
    if(b._hitDir){
      b.yaw = Math.atan2(b._hitDir.x, b._hitDir.z);
    } else if(b.target){
      const tx=b.target.pos.x-b.pos.x, tz=b.target.pos.z-b.pos.z;
      b.yaw = Math.atan2(tx, tz);
    }
  }
  // 盾卫人机：修盾（盾血<=50 且无目标找掩体修盾；盾血=0 立即找掩体修盾）
  if(b.cls==='shield' && b.repairT<=0){
    if(b.shieldHP<=0 && !b.roof){
      // 盾血0：立即找掩体修盾（无论是否有目标）
      if(b.shieldActive){ b.shieldActive=false; if(b.shieldMesh) b.shieldMesh.visible=false; } // 去修盾先收盾
      const cv = nearestCoverPoint(b);
      if(cv){ b.seekCover=cv; b.repairSeek=true; }
      else { b.repairT = SHIELD_REPAIR_TIME; b.healBar.visible=true; }
    } else if(!b.seekCover && !b.target && b.shieldHP<=50 && !b.roof){
      // 盾血低且无目标：找掩体修盾
      if(b.shieldActive){ b.shieldActive=false; if(b.shieldMesh) b.shieldMesh.visible=false; } // 去修盾先收盾
      const cv = nearestCoverPoint(b);
      if(cv){ b.seekCover=cv; b.repairSeek=true; }
      else { b.repairT = SHIELD_REPAIR_TIME; b.healBar.visible=true; }
    }
  }
  // 修盾读条
  if(b.repairT>0){
    b.repairT-=dt;
    const hf2 = clamp((SHIELD_REPAIR_TIME-b.repairT)/SHIELD_REPAIR_TIME,0,1);
    b.healFg.scale.x = hf2; b.healFg.position.x = -0.55+0.55*hf2;
    b.healBar.lookAt(camera.position);
    if(b.repairT<=0){
      b.repairT=0; b.healBar.visible=false;
      b.shieldHP = Math.min(SHIELD_MAX, b.shieldHP + SHIELD_REPAIR_AMOUNT);
      b.seekCover=null;
    }
  }

  // ---- 爆破手蓄力：蓄力期间可移动，并动态跟踪目标位置，时间到后朝最新位置投掷 ----
  if(b.demoCharging){
    b.demoCharge -= dt;
    if(b.demoTgt && b.target){
      const cur = b.target==='player' ? player.pos : b.target.pos;
      b.demoTgt.copy(cur); // 动态跟踪：蓄力期间目标移动则投掷点跟随
    }
    if(b.demoCharge<=0){
      b.demoCharging=false;
      const tp = b.demoTgt;
      if(tp){
        const dir = tp.clone().sub(b.pos).normalize();
        const vel = botGrenadeVel(b.demoPower, dir);
        projectiles.push({ pos:vec3(b.pos.x, b.pos.y+1.3, b.pos.z), vel, team:b.team, shooter:b,
          type:'grenade', dmg:100, radius: 10.0, life: 8, mesh:null });
      }
    }
  }

  // ---- 屋顶狙击状态机：空闲满血上楼拿狙；受伤/近距离目标/屋顶久无目标 → 下楼 ----
  if(b.roofCool>0) b.roofCool-=dt;
  if(b.roof && !b.roof.house){ b.roof=null; b.roofCool=rand(10,20); } // 防御：房屋缺失则取消上楼，冷却更久
  if(b.roof){
    const onR = botOnRoof(b);
    const tR = b.target ? (b.target==='player'?player.pos:b.target.pos) : null;
    const tDistR = tR ? b.pos.distanceTo(tR) : 1e9;
    // 还没上屋顶就有目标：若还在低处则放弃上楼正常交战；高处继续爬完（避免跳下）
    if(!onR && b.target && b.pos.y < 1.5){ botRoofCancel(b); }
    // 受伤较重（<70）：楼顶则下楼；低处放弃；高处已爬一半则走楼梯下来，不跳
    else if(b.health<70){
      if(onR){ botRoofDown(b); }
      else if(b.pos.y < 1.5){ botRoofCancel(b); }
      else if(b.roof.stage!=='toGround'){ b.roof.stage='toGround'; b.roof.descended=false; } // 仅首次转入下楼时重置，避免每帧重置导致楼梯中途僵持
    }
    // 屋顶近距离目标 → 下楼
    else if(onR && tDistR<=15){ botRoofDown(b); }
  } else {
    // 安全计算目标距离（避免target.pos为undefined导致游戏卡死）
    let _tDist = 999;
    if(b.target){
      const _tp = b.target.pos || (b.target.ent && b.target.ent.pos) || (b.target==='player'?player.pos:null);
      if(_tp) _tDist = b.pos.distanceTo(_tp);
    }
    if((!b.target || _tDist>35) && b.health>=95 && b.healT<=0 && b.roofCool<=0){
    // 空闲（或目标在35外）且血量健康：低概率上楼当狙击手（减少进房子频率）
    if(Math.random() < dt*0.4*b.roofTend){
      b.roof = { house: nearestHouse(b), stage:'toStairs' };
      botSwitchWeapon(b,'sniper');
    }
      }
}

  b.thinkT-=dt;
  if(b.thinkT<=0){ b.thinkT=rand(0.12,0.25); botUpdateTarget(b); }

  const def = WEAPON_DEFS[b.weaponKey];
  const idealRange = b.weaponKey==='katana'?rand(1,3) : b.weaponKey==='sniper'?rand(35,60) : b.weaponKey==='shotgun'?rand(7,16) : b.weaponKey==='smg'?rand(12,26) : rand(20,38);

  let moveX=0, moveZ=0, faceTarget=false, wantShoot=false, shootDir=null, eye=null;

  if(b.roof && (b.roof.stage!=='onRoof' || !b.roof.arrived)){
    // 爬楼/下楼途中：移动优先（不追目标，避免从楼梯/屋顶跳下）
    const h = b.roof.house;
    let goal = null;
    if(b.roof.stage==='toStairs'){
      goal = h.stairBase;
      if(b.pos.distanceTo(goal)<2.2){
        b.roof.stage='toRoof';
        goal = h.roofStairEdge.clone().setY(0); // 直上楼梯到屋顶边缘
      }
    } else if(b.roof.stage==='toRoof'){
      goal = h.roofStairEdge.clone().setY(0);
      if(botOnRoof(b)){ b.roof.stage='onRoof'; b.roof.holdT=rand(10,16); b.roof.arrived=false; goal=null; }
    } else if(b.roof.stage==='toGround'){
      // 先走到楼梯口平台边缘，再下楼梯（单向：一旦开始下楼不再回弹上楼）
      if(!b.roof.descended){
        goal = h.roofStairEdge;
        const gdx=b.pos.x-goal.x, gdz=b.pos.z-goal.z;
        if(gdx*gdx+gdz*gdz < 1.8*1.8){ b.roof.descended=true; goal = h.stairBase; }
      } else {
        goal = h.stairBase;
      }
      if(b.pos.y<1.2){ b.roof=null; b.roofCool=rand(10,20); }
    }
    if(goal){
      const gx=goal.x-b.pos.x, gz=goal.z-b.pos.z;
      const gd=Math.sqrt(gx*gx+gz*gz)||1;
      moveX+=gx/gd; moveZ+=gz/gd;
      b.yaw = lerpAngle(b.yaw, Math.atan2(gx,gz), 4*dt);
    }
  } else if((b.seekCover || b.health<35) && b.healT<=0 && b.repairT<=0 && !b.roof && b.slowT<=0){
    // 找掩体打药：seekCover 已存在，或残血(health<35)积极撤退（无论是否有目标，优先保命）
    if(!b.seekCover){
      const cv = nearestCoverPoint(b);
      if(cv){ b.seekCover=cv; }
      else { b.healT=HEAL_TIME * healTimeMulFor(b); b.healBar.visible=true; }
    }
    if(b.seekCover){
      const gx=b.seekCover.x-b.pos.x, gz=b.seekCover.z-b.pos.z;
      const gd=Math.sqrt(gx*gx+gz*gz)||1;
      const nearBox = Math.hypot(b.pos.x-b.seekCover.cx, b.pos.z-b.seekCover.cz) < b.seekCover.r+2.0;
      if(nearBox || gd<1.6){
        b.seekCover=null;
        if(b.repairSeek){ b.repairSeek=false; b.repairT=SHIELD_REPAIR_TIME; b.healBar.visible=true; }
        else if(b.health<50){ b.healT=HEAL_TIME * healTimeMulFor(b); b.healBar.visible=true; }
      }
      else {
        moveX+=gx/gd; moveZ+=gz/gd;
        b.yaw = lerpAngle(b.yaw, Math.atan2(gx,gz), 5*dt);
      }
    }
  } else if(b.target){
    const tPos = b.target==='player' ? player.pos.clone() : b.target.pos.clone();
    const dx = tPos.x-b.pos.x, dz = tPos.z-b.pos.z;
    const dist = Math.sqrt(dx*dx+dz*dz)||1;
    const nx = dx/dist, nz = dz/dist;
    const toMe = b.aggression>0.55 ? -1 : 1; // 部分机器人后退拉开

    // 低弹主动换弹（不等打空，ammo<=3即换；换弹期间朝掩体移动）
    if(b.ammo[b.weaponKey] <= 3 && !b.reloading && b.fireCd<=0){
      b.reloading=true;
      b.reloadT = def.reload * (b.assaultT>0?0.7:1) * (b.moraleT>0?0.7:1) * (b.empT>0?1.5:1) * (b.shieldActive?1.5:1);
    }

    const canSee = b.target==='player' ? (player.alive && canSeeBot(b,'player')) : (b.target.alive && canSeeBot(b,b.target));
    // 反应时间：发现目标0.8秒后才能开火（模拟人的反应）；目标消失1秒内重新出现不重新触发
    if(!canSee && b._lastCanSee) b.lostSightT = now();
    if(canSee && !b._lastCanSee){
      if(!b.lostSightT || (now() - b.lostSightT) >= 1.0) b.reactionT = 0.8;
    }
    if(b.reactionT>0) b.reactionT -= dt;
    b._lastCanSee = canSee;
    if(canSee){
      b.targetLostT=0;
      if(!b.isHuman && b.skillCd<=0) botUseSkill(b); // 职业技能（手雷/急救/火箭）
    } else {
      b.targetLostT+=dt;
      // 医疗兵：即使看不到目标也能治疗低血队友；幽灵：低血时隐身撤退；机械师：Tgh-2 自主追踪无需看见目标；黑客：EMP 范围技能无需看见目标
      if(!b.isHuman && (b.cls==='medic'||b.cls==='ghost'||b.cls==='mechanic'||b.cls==='hacker') && b.skillCd<=0) botUseSkill(b);
      // 被背后攻击且看不到目标时，迅速转向受击方向（提升反应）
      if(now()-b.lastHurt < 0.8 && b._hitDir){
        const hy = Math.atan2(b._hitDir.x, b._hitDir.z);
        b.yaw = lerpAngle(b.yaw, hy, 8*dt);
      }
      // 人机不因看不见而丢失目标（目标死亡才清除，见 botUpdateTarget）
    }

    if(b.target){
      // 按距离切枪（超远=狙，中=步枪，中近=冲锋枪，近=霰弹枪）；屋顶模式保持狙击枪；换弹中不切枪
      if(!b.roof && b.switchCd<=0 && !b.reloading && !(b.cls==='samurai' && (b.frenzyT||0)>0)){
        const wantKey = dist>60 ? 'sniper' : dist>28 ? 'rifle' : dist>11 ? 'smg' : 'shotgun';
        if(wantKey!==b.weaponKey) botSwitchWeapon(b, wantKey);
      }
      // 附近敌队无人机 → 优先摧毁（幽灵隐身中不参与，避免开火现形）
      const nd = (b.cls==='ghost' && b.ghostT>0) ? null : nearestEnemyDrone(b, 12);
      if(nd){
        const ndx=nd.pos.x-b.pos.x, ndz=nd.pos.z-b.pos.z;
        const ndist=Math.hypot(ndx,ndz)||1;
        if(ndist>9){ moveX+=ndx/ndist; moveZ+=ndz/ndist; } // 太远贴近
        else if(ndist<4.5){ moveX-=ndx/ndist; moveZ-=ndz/ndist; } // 太近后退保持距离
        b.yaw = lerpAngle(b.yaw, Math.atan2(ndx,ndz), 8*dt);
        faceTarget=true;
        if(ndist < 40 && b.reactionT<=0){ // 进入射程开火（需反应时间）
          wantShoot=true; eye=botEye(b);
          const aim = nd.pos.clone(); aim.y += 0.25; // 瞄准低矮机身
          const err = (1-b.accuracy)*0.04;
          const tdir = aim.clone().sub(eye).normalize();
          shootDir = tdir.clone().add(vec3(rand(-1,1)*0.7,rand(-1,1),rand(-1,1)*0.7).multiplyScalar(err)).normalize();
        }
      } else if(b.cls==='ghost' && b.ghostT>0){
        // 幽灵隐身：绕到目标背后再开火；技能快结束时优先找掩体
        if(b.ghostT < 2.5){
          // 隐身即将结束：优先寻找附近掩体躲藏（已在掩体旁则原地等待，避免反复找掩体）
          if(!b.seekCover){
            const cv = nearestCoverPoint(b);
            if(cv){
              const cvd = Math.hypot(cv.x-b.pos.x, cv.z-b.pos.z);
              if(cvd>2.5) b.seekCover=cv;
            }
          }
          b.yaw = lerpAngle(b.yaw, Math.atan2(dx,dz), 6*dt);
          faceTarget=true;
        } else {
          // 绕到目标背后（目标视线方向的反向延伸点）再开火；
          // 到背后点仍看不到目标 → 逼近目标换角度，避免站在背后点发呆
          const tYaw = b.target==='player' ? player.yaw : b.target.yaw;
          const behind = vec3(tPos.x - Math.sin(tYaw)*4.5, 0, tPos.z - Math.cos(tYaw)*4.5);
          const bdx=behind.x-b.pos.x, bdz=behind.z-b.pos.z;
          const bdd=Math.hypot(bdx,bdz)||1;
          // 看不到目标且还没到背后点：继续绕后；否则直接压向目标寻找射击角度
          if(!canSee && bdd>4){
            moveX += bdx/bdd; moveZ += bdz/bdd;
          } else {
            moveX += nx; moveZ += nz;
          }
          b.yaw = lerpAngle(b.yaw, Math.atan2(dx,dz), 6*dt);
          faceTarget=true;
          // 已绕到背后附近且能看到目标 → 开火
          if(bdd<6 && canSee && b.reactionT<=0){
            wantShoot=true; eye=botEye(b);
            const aim = (b.target==='player'?playerChest():botChest(b.target));
            aim.y -= 0.2;
            const err=(1-b.accuracy)*0.04*(b.snipeT>0?0.35:1);
            const tdir=aim.clone().sub(eye).normalize();
            shootDir = tdir.clone().add(vec3(rand(-1,1)*0.7,rand(-1,1),rand(-1,1)*0.7).multiplyScalar(err)).normalize();
          }
        }
      } else {
        // 常规交战
        // 朝向目标
        b.yaw = lerpAngle(b.yaw, Math.atan2(dx,dz), 6*dt);
        faceTarget=true;

        // 移动：室内/目标在室内 → 门洞引导（避免朝目标直走撞墙）；室外 → 保持理想距离 + 侧移
        const inB = pointInBuilding(b.pos);
        const tgtBuilding = buildingAt(tPos);
        const tgtInB = !!tgtBuilding;
        if(inB && tgtInB){
          // 都在建筑内：内部空心无墙，直接朝目标
          if(dist>2.5){ moveX += nx; moveZ += nz; }
        } else if(inB && !tgtInB){
          // 人机在内、目标在外：朝离目标最近的门洞出门
          const myB = buildingAt(b.pos) || tgtBuilding;
          const door = nearestDoor(myB, tPos);
          const ddx=door.x-b.pos.x, ddz=door.z-b.pos.z, dd=Math.sqrt(ddx*ddx+ddz*ddz);
          if(dd>1.5){ moveX+=ddx/dd; moveZ+=ddz/dd; }
          else if(dist>2.5){ moveX+=nx; moveZ+=nz; }
        } else if(!inB && tgtInB){
          // 人机在外、目标在内：朝离人机最近的门洞进门（避免撞墙）
          const door = nearestDoor(tgtBuilding, b.pos);
          const ddx=door.x-b.pos.x, ddz=door.z-b.pos.z, dd=Math.sqrt(ddx*ddx+ddz*ddz);
          if(dd>1.5){ moveX+=ddx/dd; moveZ+=ddz/dd; }
          else if(dist>2.5){ moveX+=nx; moveZ+=nz; }
        } else {
          // 室外：保持理想距离 + 侧移
          // 不死鸟技能期间：增大追击概率，更积极冲向目标
          const phoenixAggro = (b.cls==='phoenix' && b.phoenixT>0);
          const push = phoenixAggro ? 1 : ((dist>idealRange*1.15) ? 1 : (dist<idealRange*0.75 ? toMe : 0));
          b.strafeT-=dt;
          if(b.strafeT<=0){ b.strafeT=rand(1.5,3.5); b.strafeDir=rand(-1,1)>=0?1:-1; } // 侧移持续更久，形成绕侧翼
          if(push!==0){ moveX += nx*push; moveZ += nz*push; }
          // 侧移（与目标垂直）；不死鸟技能期间侧移大幅减少，更直接冲向目标
          const strafeMul = phoenixAggro ? 0.25 : 0.9;
          moveX += -nz*b.strafeDir*strafeMul;
          moveZ +=  nx*b.strafeDir*strafeMul;
          // 交火掩体利用：中低血(health<60)或换弹中，朝附近掩体移动（保持射击的同时利用掩体）
          if(b.health<60 || b.reloading){
            const cv = nearestCoverPoint(b);
            if(cv){
              const cdx=cv.cx-b.pos.x, cdz=cv.cz-b.pos.z, cd=Math.sqrt(cdx*cdx+cdz*cdz)||1;
              if(cd>2.5 && cd<14){ moveX += cdx/cd*0.6; moveZ += cdz/cd*0.6; }
            }
          }
        }
        // 屋顶狙击时原地架枪，不位移（避免走出平台边缘）
        if(b.roof && botOnRoof(b)){ moveX=0; moveZ=0; }

        if(canSee && dist<idealRange*1.5 && b.reactionT<=0){
          wantShoot=true;
          eye = botEye(b);
          // 瞄准身体中部 + 明显散布（垂直偏差大于水平，少爆头）
          const aim = (b.target==='player' ? playerChest() : botChest(b.target));
          aim.y -= 0.25;
          const err = (1-b.accuracy) * (0.05 + dist*0.0011) * (b.snipeT>0?0.35:1); // 狙击手感模式：偏差降至35%
          const targetDir = aim.clone().sub(eye).normalize();
          shootDir = targetDir.clone().add(vec3(rand(-1,1)*0.7, rand(-1,1), rand(-1,1)*0.7).multiplyScalar(err)).normalize();
          if(b.lastKnown) b.lastKnown.copy(tPos);
        } else if(b.lastKnown && b.target){
          // 持续追向目标当前位置（全图感知，不因看不见而丢失目标）
          const lx=b.lastKnown.x-b.pos.x, lz=b.lastKnown.z-b.pos.z;
          const ld=Math.sqrt(lx*lx+lz*lz);
          if(ld>1.5){ moveX+=lx/ld; moveZ+=lz/ld; }
        }
      }
    }
  } else if(b.roof){
    // 已在楼顶（onRoof）：先走到架枪点，再站桩扫视，久无目标则下楼
    const h = b.roof.house;
    let goal = null;
    if(b.roof.stage==='onRoof'){
      if(!b.roof.arrived){
        // 先走到平台中央架枪点（二维距离判定，忽略楼顶高度差）
        goal = h.platformSpot.clone().setY(0);
        const adx=b.pos.x-goal.x, adz=b.pos.z-goal.z;
        if(adx*adx+adz*adz < 2.0*2.0){ b.roof.arrived=true; goal=null; }
      } else {
        // 屋顶站桩扫视，久无目标则下楼
        b.roof.holdT-=dt;
        if(b.roof.holdT<=0){ botRoofDown(b); goal=h.stairBase; }
        else { b.yaw += dt*0.4; }
      }
    }
    if(goal){
      const gx=goal.x-b.pos.x, gz=goal.z-b.pos.z;
      const gd=Math.sqrt(gx*gx+gz*gz)||1;
      moveX+=gx/gd; moveZ+=gz/gd;
      if(b.roof && (b.roof.stage!=='onRoof' || !b.roof.arrived)) b.yaw = lerpAngle(b.yaw, Math.atan2(gx,gz), 4*dt);
    }
  } else {
    // 附近有敌队无人机 → 优先摧毁（无需目标；幽灵隐身中不参与，避免开火现形）
    const nd = (b.cls==='ghost' && b.ghostT>0) ? null : nearestEnemyDrone(b, 15);
    if(nd){
      const ndx=nd.pos.x-b.pos.x, ndz=nd.pos.z-b.pos.z;
      const ndist=Math.hypot(ndx,ndz)||1;
      moveX+=ndx/ndist; moveZ+=ndz/ndist;
      if(ndist<5){ moveX-=ndx/ndist; moveZ-=ndz/ndist; } // 太近后退保持距离
      b.yaw = lerpAngle(b.yaw, Math.atan2(ndx,ndz), 6*dt);
      faceTarget=true;
      if(b.reactionT<=0){ wantShoot=true; eye=botEye(b); }
      const aim = nd.pos.clone(); aim.y += 0.25;
      shootDir = aim.sub(eye || botEye(b)).normalize();
    } else {
      // 游荡
      b.wanderT-=dt;
      if(!b.wanderGoal || b.wanderT<=0 || b.pos.distanceTo(b.wanderGoal)<2){
        b.wanderT=rand(3,6);
        if(Math.random()<0.5 && HOUSES.length>0){
          // 50%概率倾向建筑附近（占据有利位置，利用建筑作战）
          const h = HOUSES[Math.floor(Math.random()*HOUSES.length)];
          const ang = Math.random()*Math.PI*2;
          const r = rand(h.w/2+4, h.w/2+12);
          b.wanderGoal = vec3(clamp(h.x+Math.cos(ang)*r,-MAP_HALF+10,MAP_HALF-10), 0, clamp(h.z+Math.sin(ang)*r,-MAP_HALF+10,MAP_HALF-10));
        } else {
          b.wanderGoal = vec3(rand(-MAP_HALF+15, MAP_HALF-15), 0, rand(-MAP_HALF+15, MAP_HALF-15));
        }
      }
      // 巡逻状态门洞引导：在房子里时先找门洞出去，避免朝目标直走撞墙卡墙角
      const wInB = pointInBuilding(b.pos);
      const wGoalBuilding = buildingAt(b.wanderGoal);
      const wGoalInB = !!wGoalBuilding;
      let wMoveX=0, wMoveZ=0;
      if(wInB && wGoalInB && wGoalBuilding===buildingAt(b.pos)){
        // 都在同一栋建筑内：内部空心无墙，直接朝目标
        const gx=b.wanderGoal.x-b.pos.x, gz=b.wanderGoal.z-b.pos.z;
        const gd=Math.sqrt(gx*gx+gz*gz)||1;
        wMoveX=gx/gd; wMoveZ=gz/gd;
      } else if(wInB && !wGoalInB){
        // 人机在内、目标在外：朝离目标最近的门洞出门
        const myB = buildingAt(b.pos);
        const door = nearestDoor(myB, b.wanderGoal);
        const ddx=door.x-b.pos.x, ddz=door.z-b.pos.z, dd=Math.sqrt(ddx*ddx+ddz*ddz);
        if(dd>1.5){ wMoveX=ddx/dd; wMoveZ=ddz/dd; }
        else { const gx=b.wanderGoal.x-b.pos.x, gz=b.wanderGoal.z-b.pos.z; const gd=Math.sqrt(gx*gx+gz*gz)||1; wMoveX=gx/gd; wMoveZ=gz/gd; }
      } else if(!wInB && wGoalInB){
        // 人机在外、目标在内：朝离人机最近的门洞进门
        const door = nearestDoor(wGoalBuilding, b.pos);
        const ddx=door.x-b.pos.x, ddz=door.z-b.pos.z, dd=Math.sqrt(ddx*ddx+ddz*ddz);
        if(dd>1.5){ wMoveX=ddx/dd; wMoveZ=ddz/dd; }
        else { const gx=b.wanderGoal.x-b.pos.x, gz=b.wanderGoal.z-b.pos.z; const gd=Math.sqrt(gx*gx+gz*gz)||1; wMoveX=gx/gd; wMoveZ=gz/gd; }
      } else {
        // 都在室外：直接朝目标
        const gx=b.wanderGoal.x-b.pos.x, gz=b.wanderGoal.z-b.pos.z;
        const gd=Math.sqrt(gx*gx+gz*gz)||1;
        wMoveX=gx/gd; wMoveZ=gz/gd;
      }
      moveX+=wMoveX; moveZ+=wMoveZ;
      // 游荡时左右扫描视野（提升发现目标能力）
      const gx=b.wanderGoal.x-b.pos.x, gz=b.wanderGoal.z-b.pos.z;
      const baseYaw = Math.atan2(gx,gz);
      b.yaw = lerpAngle(b.yaw, baseYaw + Math.sin(now()*0.7)*0.45, 3*dt);
    }
  }

  // 打药/修盾/手雷蓄力中：均可移动走位（不傻站挨打），但停止开火
  if(b.healT>0 || b.repairT>0 || b.demoCharging){ wantShoot=false; shootDir=null; }

  // 卡住检测与脱困（防止人机卡进掩体当靶子）
  // 脱困状态：优先强制推进，直到真正脱出（累计位移>4m）或超时，期间不被正常移动打断
  if(b.unstickT>0){
    b.unstickT-=dt;
    const ux=Math.sin(b.unstickYaw), uz=Math.cos(b.unstickYaw);
    const px=b.pos.x, pz=b.pos.z;
    moveEntity(b, ux*5.5*dt, uz*5.5*dt, dt);
    const step = Math.abs(b.pos.x-px)+Math.abs(b.pos.z-pz);
    b._unstuckDist = (b._unstuckDist||0) + step;
    if(step<0.001){
      b._unstuckFail = (b._unstuckFail||0)+1;
      b.unstickYaw += rand(0.9,1.7)*(Math.random()<0.5?1:-1); // 被挡换方向
      if(b._unstuckFail>=4) pushOutOfColliders(b); // 完全推不动（可能陷墙内）→ 强制挤出
    } else {
      b._unstuckFail = 0;
    }
    if(b.unstickT<=0 || b._unstuckDist>4){ b.unstickT=0; b.stuckT=0; b._unstuckDist=0; b._unstuckFail=0; } // 脱困完成
    moveX=0; moveZ=0; wantShoot=false; shootDir=null; // 脱困期间不移动、不开火
  } else if(b.healT<=0 && b.repairT<=0){
    const moved = Math.abs(b.pos.x-b.lastPos.x)+Math.abs(b.pos.z-b.lastPos.z);
    const inB = pointInBuilding(b.pos);
    const wanderTh = inB ? 0.35 : 0.8;   // 室内更快触发脱困（避免卡墙）
    const stuckTh  = inB ? 0.55 : 1.2;
    if(moved<0.005){
      b.stuckT+=dt;
      if(b.stuckT>wanderTh){ b.wanderGoal=null; b.yaw+=rand(-1.5,1.5); }
      if(b.stuckT>stuckTh){ b.unstickT=inB?2.0:1.6; b.unstickYaw=rand(0,Math.PI*2); b._unstuckDist=0; b._unstuckFail=0; }
    } else {
      b.stuckT=Math.max(0,b.stuckT-2*dt);
    }
  }
  b.lastPos.copy(b.pos);

  // 长时卡死兜底：2秒累计位移过小 → 暴力穿墙1.5秒（优化阈值，更灵敏防止卡墙角）
  b._wallCheckT = (b._wallCheckT||0)+dt;
  b._wallMovedAcc = (b._wallMovedAcc||0) + Math.abs(b.pos.x-(b._wallLastX||b.pos.x)) + Math.abs(b.pos.z-(b._wallLastZ||b.pos.z));
  b._wallLastX = b.pos.x; b._wallLastZ = b.pos.z;
  if(b._wallCheckT>=2){
    b._wallCheckT=0;
    if(b._wallMovedAcc<1.2 && b._wallhackT<=0 && b.alive){
      b._wallhackT=1.8; b.stuckT=0; b.unstickT=0; b._unstuckDist=0; b._unstuckFail=0;
      // 穿墙时强制随机方向，确保离开墙角（不再朝原来的方向穿）
      const randAng = rand(0, Math.PI*2);
      b._wallhackDir = {x: Math.sin(randAng), z: Math.cos(randAng)};
    }
    b._wallMovedAcc=0;
  }
  if(b._wallhackT>0) b._wallhackT-=dt;

  // 移动
  const mag = Math.sqrt(moveX*moveX+moveZ*moveZ);
  if(mag>0.001){
    moveX/=mag; moveZ/=mag;
    let sp = b.speed * (wantShoot?0.75:1);
    if(b.healT>0) sp *= 0.45; // 打药读条减速走位（与玩家打药减速一致）
    if(b.assaultT>0) sp *= 1.75;  // 突击手极速 +75%
    if(b.moraleT>0) sp *= 1.25;   // 指挥官鼓舞 +25%
    if(b.snipeT>0) sp *= 0.75;   // 狙击手手感 -25%
    if(b.shieldActive) sp *= 0.55; // 盾卫举盾 -45%
    if(b.slowT>0) sp *= DRONE_SLOW; // 机械师减速 50%
    if(b.ghostT>0) sp *= 1.25;   // 幽灵隐形 +25%
    if(b.cls==='phoenix' && b.phoenixT>0) sp *= 1.4;
    if(b.cls==='samurai' && b.frenzyT>0) sp *= 1.25;  // 武士狂暴移速 // 不死鸟技能期间 +40%移速，增大追击
    if(b._wallhackT>0){
      // 穿墙：使用随机方向强制离开墙角，速度提升50%
      const wd = b._wallhackDir || {x: moveX, z: moveZ};
      moveEntity(b, wd.x*sp*1.5*dt, wd.z*sp*1.5*dt, dt, true);
    } else {
      moveEntity(b, moveX*sp*dt, moveZ*sp*dt, dt);
    }
  }
  applyGravity(b, dt);

  // 开火
  if(wantShoot && shootDir && b.fireCd<=0 && !b.reloading){
    if(b.ghostT>0){ b.ghostT=0; setGhostVisual(b,false); } // 幽灵人机开火现形
    if(b.weaponKey==='katana'){ meleeSwing(b); }           // 武士刀：扇形挥砍
    else {
    b.fireCd = 60/def.rpm * (b.assaultT>0 ? 0.83 : 1) * (b.empT>0 ? 2 : 1); // 突击手极速射速+20%；EMP干扰射速-50%
    b.ammo[b.weaponKey]--;
    b.recoil=0.3;
    const frm=eye, dir=shootDir;
    fireShot(frm, dir, b.team, b, b.weaponKey);
    if(b.ammo[b.weaponKey]<=0){ b.reloading=true; b.reloadT=def.reload * (b.assaultT>0?0.7:1) * (b.moraleT>0?0.7:1) * (b.empT>0?1.5:1) * (b.shieldActive?1.5:1); }
    }
  } else {
    if(b.reloading){
      b.reloadT-=dt;
      if(b.reloadT<=0){ b.reloading=false; if(b.weaponKey!=='katana') b.ammo[b.weaponKey]=def.mag; }
    }
  }
  b.fireCd-=dt;

  // 同步外观
  if(isNaN(b.pos.x)||isNaN(b.pos.y)||isNaN(b.pos.z)||b.pos.y<-3||b.pos.y>50){
    b.pos.set(b.pos.x||0, 0, b.pos.z||0); b.vel.set(0,0,0);
  }
  if(isNaN(b.yaw)) b.yaw = 0;
  b.group.position.set(b.pos.x, b.pos.y, b.pos.z);
  b.group.rotation.y = b.yaw;
  // 突击手极速模式：蓝色拖尾粒子特效（玩家可见）
  if(b.assaultT>0 && b.alive){
    b._assaultFxT = (b._assaultFxT||0)-dt;
    if(b._assaultFxT<=0){
      b._assaultFxT = 0.07;
      spawnParticles(b.pos.clone().add(vec3(0,0.6,0)), 0x66ccff, 3, 1.2);
    }
  }
  // 狙击手全图透视标记：玩家为狙击手且存活时，敌方人机头顶显示红色三角（穿透墙体；幽灵隐身不暴露）
  if(b.marker){
    let showMarker=false;
    if(!dualMode){
      showMarker = player.cls==='sniper' && player.alive && b.alive && b.team!==player.team && b.ghostT<=0;
    } else {
      // 双人模式：玩家1或玩家2为天才少年时，显示对应敌方的标记
      const p1Sniper = player.cls==='sniper' && player.alive;
      const p2Sniper = player2.cls==='sniper' && player2.alive;
      if(p1Sniper && b.team!==player.team && b.alive && b.ghostT<=0) showMarker=true;
      if(p2Sniper && b.team!==player2.team && b.alive && b.ghostT<=0) showMarker=true;
    }
    b.marker.visible = showMarker;
  }
  const gun = b.group.children.find(c=>c.geometry && c.geometry.type==='BoxGeometry' && c.position.z>0.4);
  if(gun){ gun.rotation.x = b.recoil||0; b.recoil=Math.max(0,(b.recoil||0)-dt*2); }
  updateBotHitbox(b);

  // 血条
  const hpScale = clamp(b.health/(b.maxHealth||100),0,1);
  b.hpFg.scale.x = hpScale;
  b.hpFg.position.x = -0.55+0.55*hpScale;
  b.hpBar.lookAt(camera.position);
}


  // ==================================================================
  //  覆盖：把渲染副作用换成事件
  // ==================================================================
  const events = [];
  function pushEvent(e) { if (events.length < 500) events.push(e); }

  function spawnTracer(from, to, color, w) {
    if (events.length > 400) return;
    pushEvent({ t: 'tracer', from: [+from.x.toFixed(2), +from.y.toFixed(2), +from.z.toFixed(2)],
                to: [+to.x.toFixed(2), +to.y.toFixed(2), +to.z.toFixed(2)],
                w: w || null });
  }
  function spawnParticles() {}
  function makeProjMesh() { return null; }
  // 爆炸：原版伤害与特效照跑，额外抛一条事件让客户端画火球
  function explodeProjectile(pr) {
    explodeProjectileBase(pr);
    pushEvent({ t: 'boom', x: +pr.pos.x.toFixed(2), y: +pr.pos.y.toFixed(2), z: +pr.pos.z.toFixed(2),
                r: pr.radius || 3, ty: pr.type || 'rocket' });
  }
  // 投射物与手雷用原版实现（已抽取），渲染副作用由 spawnExplosion/spawnParticles 兜住

  // ==================================================================
  //  职业被动（11 职业，数值严格按需求表）
  // ==================================================================
  const PASSIVE = {
    demo:      { idle: 8, dmgUp: 1.2 },
    medic:     { healUp: 1.25, healTime: 0.75 },
    rocket:    { lock: 3, homingBullet: 0.10, homingRocket: 0.55 },
    assault:   { reload: 0.6 },
    sniper:    {},
    shield:    { taken: 0.8 },
    ghost:     { speed: 1.4 },
    mechanic:  { cdRefund: 5, hpBuff: 1.2 },
    commander: { blastRadius: 6, blastDmg: 50 },
    hacker:    { avoid: 0.15 },
    phoenix:   { hpPerKill: 5, hpCap: 40, killHeal: 10, killHealPhoenix: 20 }
  };
  const PHOENIX_CAP = 150 + PASSIVE.phoenix.hpCap;      // 原版不死鸟上限 150，被动最多再 +40
  const RESPAWN_TIME = 5;                                // 复活时间：真人与人机统一 5 秒

  // ==================================================================
  //  武士：十年磨一剑（狂暴）/ 霜刃未曾试（第 5 把武器 · 狂暴第一刀 200）
  // ==================================================================
  const FRENZY = {
    dur: 4,                  // 狂暴基础持续 4 秒
    speed: 1.25,             // 狂暴期间移速 +25%
    killExtra: 2,            // 每击杀一人额外 +2 秒
    extraCap: 8,             // 额外最多 +8 秒
    ultDmg: 90, ultArc: Math.PI * 2 / 3, ultRange: 6, ultCd: 1.0,    // 狂暴：120° / 6m / 90 / 间隔 1s
    baseDmg: 75, baseArc: Math.PI * 100 / 180, baseRange: 4, baseCd: 1.2, // 常态：100° / 4m / 75 / 间隔 1.2s
    firstDmg: 200,           // 狂暴第一刀 200
    dash: 4                  // 狂暴挥刀先向前瞬移 4 米（瞬移撞到的敌人先结算一次伤害）
  };

  // 狂暴挥刀的前冲瞬移：沿朝向逐轴推进（撞墙即停，不穿墙），
  // 再把这条线段扫掠过的敌人结算一次伤害（数值 = 本次挥砍伤害），返回已结算集合
  function frenzyDash(ent, dmg) {
    const hit = new Set();
    if (!ent || !ent.alive || !(ent.cls === 'samurai') || !(ent.frenzyT > 0)) return hit;
    const fx = Math.sin(ent.yaw), fz = Math.cos(ent.yaw);
    const x0 = ent.pos.x, y0 = ent.pos.y, z0 = ent.pos.z;
    const dist = FRENZY.dash;
    const steps = 10;
    for (let i = 0; i < steps; i++) moveEntity(ent, fx * dist / steps, fz * dist / steps, 0);
    // 落地自检：瞬移后若陷进墙里，沿最短方向推出（沿用原版卡墙推出）
    pushOutOfColliders(ent);
    const bx = ent.pos.x, bz = ent.pos.z;
    const vx = bx - x0, vz = bz - z0, L2 = vx * vx + vz * vz;
    for (const o of bots) {
      if (!o || !o.alive || o === ent || o.team === ent.team) continue;
      if (Math.abs(o.pos.y - y0) > 2) continue;                    // 上下层不算
      let t = 0;
      if (L2 > 1e-6) t = ((o.pos.x - x0) * vx + (o.pos.z - z0) * vz) / L2;
      t = Math.max(0, Math.min(1, t));
      const px = x0 + vx * t, pz = z0 + vz * t;
      if (Math.hypot(o.pos.x - px, o.pos.z - pz) > 0.45 + 0.40) continue;   // 身体半径宽容
      applyDamage('ent', o, dmg, false, ent, 'katana');
      pushEvent({ t: 'dmg', by: ent.id || ent.name, target: o.id || o.name,
                  dmg: Math.round(dmg), head: false, left: Math.max(0, Math.round(o.health)) });
      if (ent.isHuman) pushEvent({ t: 'hit', head: false, target: o.id || null, dmg: Math.round(dmg) });
      hit.add(o);
    }
    pushEvent({ t: 'dash', by: ent.id || null,
                x0: +x0.toFixed(2), y0: +y0.toFixed(2), z0: +z0.toFixed(2),
                x1: +ent.pos.x.toFixed(2), y1: +ent.pos.y.toFixed(2), z1: +ent.pos.z.toFixed(2),
                yaw: +ent.yaw.toFixed(3), r: dist, hits: hit.size });
    return hit;
  }

  // 武士刀挥砍（真人与人机共用）：对身前扇形内的所有敌人结算伤害
  // 狂暴：120°/6m/90/间隔 1s，第一刀 200；常态：100°/4m/75/间隔 1.2s
  function meleeSwing(ent) {
    if (!ent || !ent.alive) return 0;
    const frenzy = (ent.cls === 'samurai' && (ent.frenzyT || 0) > 0);
    const arc = frenzy ? FRENZY.ultArc : FRENZY.baseArc;
    const range = frenzy ? FRENZY.ultRange : FRENZY.baseRange;
    const cd = frenzy ? FRENZY.ultCd : FRENZY.baseCd;
    let dmg = frenzy ? FRENZY.ultDmg : FRENZY.baseDmg;
    // 霜刃未曾试：开启狂暴后的第一刀 200
    let ult = false;
    if (frenzy && ent.samuraiFirst) { dmg = FRENZY.firstDmg; ent.samuraiFirst = false; ult = true; }
    ent.fireCd = cd;
    if (ent.ghostT > 0) { ent.ghostT = 0; setGhostVisual(ent, false); }   // 挥刀现形（与开火同规则）
    if (ent.healT > 0) ent.healT = 0;                                    // 挥刀中断打药
    if (ent.repairT > 0) ent.repairT = 0;                                // 挥刀中断修盾
    // 狂暴挥刀：先向前瞬移 2.5 米，瞬移途中撞到的敌人先结算一次伤害（与刀气互斥，同一目标只吃一次）
    const dashed = frenzy ? frenzyDash(ent, dmg) : null;
    const fx = Math.sin(ent.yaw), fz = Math.cos(ent.yaw);
    const halfCos = Math.cos(arc / 2);
    let hitN = 0;
    for (const o of bots) {
      if (!o || !o.alive || o === ent || o.team === ent.team) continue;
      if (dashed && dashed.has(o)) continue;                // 瞬移已经结算过，不再吃刀气
      const dx = o.pos.x - ent.pos.x, dz = o.pos.z - ent.pos.z;
      const dh = Math.hypot(dx, dz);
      if (dh > range + 0.45) continue;                       // 0.45 = 身体半径宽容
      if (Math.abs(o.pos.y - ent.pos.y) > 2) continue;       // 上下层不算
      if (dh > 0.01 && (dx * fx + dz * fz) / dh < halfCos) continue;   // 扇形外
      if (!canSeeBot(ent, o)) continue;                      // 隔墙砍不到
      hitN++;
      applyDamage('ent', o, dmg, false, ent, 'katana');
      pushEvent({ t: 'dmg', by: ent.id || ent.name, target: o.id || o.name,
                  dmg: Math.round(dmg), head: false, left: Math.max(0, Math.round(o.health)) });
      if (ent.isHuman) pushEvent({ t: 'hit', head: false, target: o.id || null, dmg: Math.round(dmg) });
    }
    // 挥刀表现：客户端按方向/角度画扇形刀光
    pushEvent({ t: 'slash', by: ent.id || null, x: +ent.pos.x.toFixed(2), y: +ent.pos.y.toFixed(2),
                z: +ent.pos.z.toFixed(2), yaw: +ent.yaw.toFixed(3), arc: +arc.toFixed(3),
                r: range, fr: frenzy ? 1 : 0, ult: ult ? 1 : 0, hits: hitN });
    if (ent.isHuman) pushEvent({ t: 'shot', x: +ent.pos.x.toFixed(2), y: +(ent.pos.y + 1.4).toFixed(2),
                                 z: +ent.pos.z.toFixed(2), w: 'katana', by: ent.id });
    return cd;
  }

  // 武士开狂暴（真人与人机共用）：技能本身不改血量，只改武器/移速/挥砍参数
  function enterFrenzy(ent) {
    if (!ent || !ent.alive || matchState !== 'playing') return false;
    ent.skillCd = CLASS_DEFS.samurai.cd;
    ent.frenzyT = FRENZY.dur;
    ent.frenzyExtra = 0;
    ent.samuraiFirst = 1;                                  // 第一刀 200 就绪
    ent.preFrenzyWeapon = (ent.weaponKey && ent.weaponKey !== 'katana') ? ent.weaponKey : 'rifle';
    ent.weaponKey = 'katana';
    ent.weaponIdx = Math.max(0, WEAPON_ORDER.indexOf('katana'));
    ent.reloading = false; ent.reloadT = 0;
    ent.fireCd = Math.min(ent.fireCd || 0, 0.15);          // 开技能给一点点前摇，但不至于卡着挥不出
    pushEvent({ t: 'frenzy', id: ent.id || null, x: +ent.pos.x.toFixed(2),
                y: +ent.pos.y.toFixed(2), z: +ent.pos.z.toFixed(2), dur: FRENZY.dur });
    return true;
  }
  // 人机：12m 内有目标就开狂暴
  function samuraiCast(b) {
    if (!b || !b.alive || b.skillCd > 0) return false;
    return enterFrenzy(b);
  }

  function isBlastWeapon(w) { return w === '手雷' || w === '火箭' || w === '爆炸'; }

  // 免疫判定专用伪随机：不消耗全局 Math.random 序列（否则会扰动人机 AI / 出生随机）
  function avoidRoll(ent) {
    ent._avoidN = (ent._avoidN || 0) + 1;
    const v = Math.sin(ent._avoidN * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  // 医疗兵 · 医术高超（受治疗 +25% / 打药读条 -25%）
  function healMulFor(ent) { return (ent && ent.cls === 'medic') ? PASSIVE.medic.healUp : 1; }
  function healTimeMulFor(ent) { return (ent && ent.cls === 'medic') ? PASSIVE.medic.healTime : 1; }

  // 伤害包装：承载攻击侧（爆破手蓄势）与受击侧（黑客免疫 / 盾卫减伤）被动
  function applyDamage(victimType, ent, dmg, isHead, shooter, weaponKey) {
    if (ent && ent.alive !== false) {
      const blast = isBlastWeapon(weaponKey);
      // 爆破手 · 蓄势待发：8 秒未开火，本次伤害 +20%（同一次爆炸的后续目标一并享受）
      if (shooter && shooter.cls === 'demo') {
        const ready = (shooter.lastFireT === undefined) || (simTime - shooter.lastFireT >= PASSIVE.demo.idle);
        if (ready || shooter._demoBlastAt === simTime) {
          dmg *= PASSIVE.demo.dmgUp;
          if (ready && shooter.isHuman && victimType === 'ent') skillMsg(shooter, '蓄势待发：伤害 +20%', '#ffd479');
        }
        shooter.lastFireT = simTime;
        if (blast) shooter._demoBlastAt = simTime;
      }
      // 黑客 · 侵入式脑机：15% 概率完全免疫；致命伤害与爆炸伤害不可免疫
      if (ent.cls === 'hacker' && !blast) {
        const lethal = !(ent.phoenixT > 0) && (ent.health - dmg) <= 0;
        if (!lethal && avoidRoll(ent) < PASSIVE.hacker.avoid) {
          if (ent.isHuman) skillMsg(ent, '侵入式脑机：伤害免疫', '#7fffc4');
          return false;
        }
      }
      // 盾卫 · 重装上阵：本体受到的伤害 -20%（被护盾接下的部分不算）
      if (ent.cls === 'shield') {
        const shieldTakes = ent.shieldActive && ent.shieldHP > 0 && shooter
                            && isInFrontOf(ent.pos, ent.yaw, shooter.pos, false);
        if (!shieldTakes) dmg *= PASSIVE.shield.taken;
      }
    }
    const hit = applyDamageBase(victimType, ent, dmg, isHead, shooter, weaponKey);
    // —— 统计与受击反馈（计分板 / 结算表用）——
    if (hit) {
      if (shooter && shooter !== ent) shooter.statDmg = (shooter.statDmg || 0) + dmg;
      if (ent && ent.isHuman && shooter && shooter !== ent) {
        pushEvent({ t: 'hurtby', id: ent.id, by: shooter.id || null, dmg: Math.round(dmg),
                    sx: +shooter.pos.x.toFixed(2), sz: +shooter.pos.z.toFixed(2), head: !!isHead });
      }
    }
    return hit;
  }

  // 不死鸟 · 浴火重生：击杀永久 +5 上限（最多 +40），并回血（不死状态由原版技能回 20）
  function phoenixKillBonus(killer) {
    if (!killer || killer.cls !== 'phoenix') return;
    const cur = killer.maxHealth || 150;
    const next = Math.min(PHOENIX_CAP, cur + PASSIVE.phoenix.hpPerKill);
    killer.maxHealth = next;
    // 不死状态击杀的 20 点回血由原版技能逻辑负责（已按被动表把 25 改成 20），这里不叠加
    if (!(killer.phoenixT > 0)) killer.health = Math.min(next, killer.health + PASSIVE.phoenix.killHeal);
    if (killer.isHuman) skillMsg(killer, '浴火重生：血量上限 ' + Math.round(next), '#ffa8a8');
  }

  // 火箭兵 · 预瞄：准心（含视野）连续锁定同一目标 3 秒 → 子弹与火箭获得小幅追踪
  // 松紧度：进入锥 9°（原来 5.7°），已经在锁的目标用 14° 保持锥，避免准心轻微抖动就掉锁
  function updateAimLock(h, dt) {
    if (!h.alive || h.cls !== 'rocket') { h.aimLockId = null; h.lockT = 0; h.lockId = null; h.lockTarget = null; return; }
    const eye = new THREE.Vector3(h.pos.x, h.pos.y + EYE_H, h.pos.z);
    const fwd = aimDir(h.yaw, h.pitch);
    const ENTER = Math.cos(0.157);       // 进入锥 ≈ 9°
    const HOLD = Math.cos(0.245);        // 已锁目标的保持锥 ≈ 14°
    let best = null, bestDot = -1;
    for (const o of bots) {
      if (o === h || !o.alive || o.team === h.team) continue;
      const to = new THREE.Vector3(o.pos.x, o.pos.y + 1.0, o.pos.z).sub(eye);
      if (to.length() > 90) continue;
      const dot = to.normalize().dot(fwd);
      const need = (o === h.lockTarget && h.lockT > 0) ? HOLD : ENTER;
      if (dot < need) continue;
      if (dot > bestDot) { bestDot = dot; best = o; }
    }
    if (best && canSeeBot(h, best)) {
      const id = (best.id !== undefined ? best.id : best.name);
      if (h.lockId === id) h.lockT = (h.lockT || 0) + dt;
      else { h.lockId = id; h.lockT = 0; }
      h.lockTarget = best;
      h.aimLockId = (h.lockT >= PASSIVE.rocket.lock) ? id : null;   // 同一时间只能锁定一个目标
    } else {
      h.lockId = null; h.lockT = 0; h.lockTarget = null; h.aimLockId = null;   // 准心离开即消失
    }
  }
  // 已锁定时把子弹方向朝目标小幅掰一点
  function homingAim(h, dir) {
    if (!h || !h.aimLockId || !h.lockTarget || !h.lockTarget.alive) return dir;
    const tgt = new THREE.Vector3(h.lockTarget.pos.x, h.lockTarget.pos.y + 1.0, h.lockTarget.pos.z);
    const eye = new THREE.Vector3(h.pos.x, h.pos.y + EYE_H, h.pos.z);
    const to = tgt.sub(eye).normalize();
    return dir.clone().lerp(to, PASSIVE.rocket.homingBullet).normalize();
  }
  // 火箭弹追踪：飞行中逐帧把速度方向朝锁定目标微调
  function updateHomingRockets(dt) {
    for (const pr of projectiles) {
      if (!pr.homingId) continue;
      const tgt = bots.find(o => o.id === pr.homingId && o.alive);
      if (!tgt) { pr.homingId = null; continue; }
      const to = new THREE.Vector3(tgt.pos.x, tgt.pos.y + 1.0, tgt.pos.z).sub(pr.pos);
      if (to.lengthSq() < 0.04) { pr.homingId = null; continue; }
      const speed = pr.vel.length();
      const cur = pr.vel.clone().normalize();
      const want = to.normalize();
      const mixed = cur.lerp(want, Math.min(1, PASSIVE.rocket.homingRocket * dt * 6)).normalize();
      pr.vel.copy(mixed.multiplyScalar(speed));
    }
  }

  // 幽灵 · 保持神秘：没有敌人看着自己时移速 +40%（隐身时一直触发）
  function anyEnemySees(h) {
    if (!h || !h.alive) return true;
    if (h.ghostT > 0) return false;                       // 隐身：canSeeBot 恒为假，相当于没人看得见
    const nowT = simTime;
    if (h._seeAt !== undefined && nowT - h._seeAt < 0.2) return h._seen;
    h._seeAt = nowT;
    let seen = false;
    for (const o of bots) {
      if (o === h || !o.alive || o.team === h.team) continue;
      if (o.pos.distanceToSquared(h.pos) > 3600) continue;   // 60 米外不参与判定
      if (canSeeBot(o, h)) { seen = true; break; }
    }
    h._seen = seen;
    return seen;
  }

  // 机械师 · 资源回收：Tgh-2 被摧毁 → CD -5s，并为下一批 2 个 Tgh-2 加 20% 血量
  function onDroneDestroyed(d) {
    const ow = d && d.owner;
    if (!ow || ow.cls !== 'mechanic') return;
    ow.skillCd = Math.max(0, (ow.skillCd || 0) - PASSIVE.mechanic.cdRefund);
    ow.mechBuffLeft = 2;
    if (ow.isHuman) skillMsg(ow, '资源回收：CD -5s · 下批 Tgh-2 +20% 血量', '#7fffc4');
  }
  // 新出炉的 Tgh-2 若在"资源回收"窗口内，血量 +20%
  function applyDroneHpBuff() {
    for (const d of drones) {
      if (d._hpBuffed) continue;
      d._hpBuffed = true;
      const ow = d.owner;
      if (!ow || ow.cls !== 'mechanic' || !(ow.mechBuffLeft > 0)) continue;
      ow.mechBuffLeft--;
      d.hp = Math.round(d.hp * PASSIVE.mechanic.hpBuff);
      d.maxHp = d.hp;
    }
  }

  // ==================================================================
  //  霰弹枪：每颗弹丸的命中判定范围放大（射线与"膨胀后的命中盒"求交）
  //  原版 castBullet 是精确 AABB 求交，判定很严；这里给弹丸加一圈 pad 宽容度
  // ==================================================================
  const SHOTGUN_PAD = 0.15;
  const _rayP = new THREE.Ray();
  const _vP = new THREE.Vector3();
  const _boxP = new THREE.Box3();
  function castBulletPad(origin, dir, shooterTeam, shooter, maxDist, pad) {
    let best = maxDist, hit = null, hitType = null, hitEnt = null, isHead = false;
    const w = rayWorldHit(origin, dir, best);
    if (w.box) { best = w.dist; hit = w.point; hitType = 'world'; }
    const testOne = (box, ent, type, head) => {
      _boxP.copy(box);
      if (pad > 0) _boxP.expandByScalar(pad);
      _rayP.set(origin, dir);
      if (_rayP.intersectBox(_boxP, _vP)) {
        const d = origin.distanceTo(_vP);
        if (d < best) { best = d; hit = _vP.clone(); hitType = type; hitEnt = ent; isHead = head; }
      }
    };
    for (const b of bots) {
      if (!b.alive || b.team === shooterTeam || b === shooter || b.ghostT > 0) continue;
      testOne(b.hitbox.body, b, 'ent', false);
      testOne(b.hitbox.head, b, 'ent', true);
    }
    if (shooterTeam !== 'blue' && player.alive && player.ghostT <= 0) {
      testOne(playerHitbox.body, player, 'player', false);
      testOne(playerHitbox.head, player, 'player', true);
    }
    if (dualMode && shooterTeam !== player2.team && player2.alive && player2.ghostT <= 0) {
      testOne(player2Hitbox.body, player2, 'player2', false);
      testOne(player2Hitbox.head, player2, 'player2', true);
    }
    for (const d of drones) {
      if (!d.alive || d.team === shooterTeam) continue;
      testOne(d.hitbox.body, d, 'drone', false);
    }
    return { dist: best, point: hit, type: hitType, ent: hitEnt, isHead, hitSomething: hit !== null };
  }

  // 开火：人类射手满伤，并抛出弹道/命中事件
  function fireShot(origin, dir, shooterTeam, shooter, weaponKey, pad) {
    const def = WEAPON_DEFS[weaponKey];
    const isPlayerShooter = !!(shooter && shooter.isHuman);
    // 爆破手·蓄势待发：开火即在"伤害结算之后"刷新计时（否则本次加成会被自己吃掉）
    if (shooter && weaponKey) {
      // 火箭兵·预瞄：已锁定时子弹朝目标小幅追踪
      if (shooter.aimLockId && dir) dir = homingAim(shooter, dir);
    }
    const r = (pad > 0)
      ? castBulletPad(origin, dir, shooterTeam, shooter, def.range, pad)
      : castBullet(origin, dir, shooterTeam, shooter, def.range);
    // 弹道终点：只有真命中才用命中点；空枪（打空气/打天空）必须用"准心方向 × 射程"，
    // 否则会拿到 rayWorldHit 里残留的临时点，弹道线会朝莫名其妙的方向画
    const endPoint = (r.hitSomething && r.point) ? r.point.clone() : origin.clone().addScaledVector(dir, def.range);
    let dmg = def.dmg * (isPlayerShooter ? 1 : 0.85) * (cmdState[shooter.team].buffT > 0 ? CMD_DMG_BONUS : 1);
    if (r.type === 'ent') {
      if (r.isHead) dmg *= 2;
      applyDamage(r.type, r.ent, dmg, r.isHead, shooter, weaponKey);
      pushEvent({ t: 'dmg', by: shooter.id || shooter.name, target: r.ent.id || r.ent.name,
                  dmg: Math.round(dmg), head: !!r.isHead, left: Math.max(0, Math.round(r.ent.health)) });
      if (isPlayerShooter) pushEvent({ t: 'hit', head: !!r.isHead, target: r.ent.id || null, dmg: Math.round(dmg) });
    } else if (r.type === 'drone') {
      r.ent.hp -= dmg;
      if (r.ent.hp <= 0) { r.ent.hp = 0; r.ent.alive = false; }
    } else if (r.type === 'world' && isPlayerShooter) {
      pushEvent({ t: 'hitwall', p: [+r.point.x.toFixed(2), +r.point.y.toFixed(2), +r.point.z.toFixed(2)] });
    }
    spawnTracer(origin, endPoint, 0xffe27a, weaponKey);
    // 3D 枪声：给客户端"谁在哪儿开的什么枪"，用于方位音（自己开火客户端直接用本地音，不重复播）
    pushEvent({ t: 'shot', x: +origin.x.toFixed(2), y: +origin.y.toFixed(2), z: +origin.z.toFixed(2),
                w: weaponKey || 'rifle', by: (shooter && shooter.id) ? shooter.id : null });
    // 蓄势待发：开火计时放在伤害结算之后，保证"这一枪"仍能吃满 8 秒加成
    if (shooter && shooter.cls === 'demo') shooter.lastFireT = simTime;
    return r;
  }

  // 击杀：保留原计分与连续击杀逻辑，额外抛事件
  function onKill(killer, victim, isHead) {
    onKillBase(killer, victim, isHead);
    if (victim) victim.respawnT = RESPAWN_TIME;   // 复活时间统一 5 秒（真人与人机一样）
    phoenixKillBonus(killer);       // 不死鸟·浴火重生：击杀永久加血量上限并回血
    // 武士·十年磨一剑：狂暴期间击杀，狂暴额外 +2 秒（最多额外 +8 秒）
    if (killer && killer.cls === 'samurai' && (killer.frenzyT || 0) > 0) {
      const ex = killer.frenzyExtra || 0;
      if (ex < FRENZY.extraCap) {
        killer.frenzyExtra = Math.min(FRENZY.extraCap, ex + FRENZY.killExtra);
        killer.frenzyT += (killer.frenzyExtra - ex);
        if (killer.isHuman) skillMsg(killer, '狂暴延长 ' + killer.frenzyT.toFixed(1) + ' 秒', '#ff9a5a');
      }
    }
    // —— 战绩统计：K / D / 连杀（联机真人也在这里，原版只统计单机哑实体 player）——
    if (victim && victim !== player && victim !== player2) {
      victim.deaths = (victim.deaths || 0) + 1;
      victim.streak = 0;
    }
    if (killer && killer !== player && killer !== player2) {
      killer.kills = (killer.kills || 0) + 1;
      killer.streak = (killer.streak || 0) + 1;
      killer.bestStreak = Math.max(killer.bestStreak || 0, killer.streak);
      if (killer.streak >= 2) {
        pushEvent({ t: 'streak', id: killer.id || null, n: killer.streak,
                    nm: entName(killer), tm: killer.team });
      }
    }
    pushEvent({
      t: 'kill', head: !!isHead,
      killer: killer ? (killer.id || killer.name || null) : null,
      killerName: killer ? entName(killer) : '环境',
      victim: victim ? (victim.id || victim.name || null) : null,
      victimName: victim ? entName(victim) : '',
      weapon: killer && (killer._killW || killer.weaponKey) ? (killer._killW || killer.weaponKey) : 'rifle',
      team: killer ? killer.team : null
    });
  }

  // ==================================================================
  //  人类玩家：输入驱动
  // ==================================================================
  const inputs = new Map();
  function setInput(connId, inp) { inputs.set(connId, inp || {}); }

  function aimDir(yaw, pitch) {
    const cp = Math.cos(pitch || 0);
    return new THREE.Vector3(Math.sin(yaw) * cp, -Math.sin(pitch || 0), Math.cos(yaw) * cp).normalize();
  }

  // 换弹时长（原版公式）：极速/鼓舞 ×0.7 加速；EMP ×1.5；举盾 ×1.5 变慢；突击手被动再 -40%
  function reloadTimeFor(h, def) {
    return def.reload
      * (h.assaultT > 0 ? 0.7 : 1) * (h.moraleT > 0 ? 0.7 : 1)
      * (h.empT > 0 ? 1.5 : 1) * (h.shieldActive && h.shieldHP > 0 ? 1.5 : 1)
      * (h.cls === 'assault' ? PASSIVE.assault.reload : 1);
  }

  function startReloadHuman(h) {
    const k = h.weaponKey, def = WEAPON_DEFS[k];
    if (h.reloading) return;
    if (k === 'katana') return;                      // 武士刀没有弹药，不换弹
    // 火箭兵在火箭筒模式：按 R 也走火箭弹匣（4 秒），不能套用步枪弹匣的换弹时长
    if (h.cls === 'rocket' && h.rocketMode) {
      if ((h.rocketAmmo | 0) >= ROCKET_MAG) return;
      h.reloading = true;
      h.reloadT = ROCKET_RELOAD;
      return;
    }
    if ((h.ammo[k] | 0) >= def.mag) return;
    h.reloading = true;
    h.reloadT = reloadTimeFor(h, def);
  }

  // 盾卫（原版 shieldPressStart / shieldPressEnd）：长按 E 开盾不耗 CD，松开收盾；
  // 短按（<0.3s）且未在修盾/打药、盾未满 → 开始修盾读条 8 秒 +50
  function shieldPressOn(h) {
    if (!h || !h.alive || matchState !== 'playing') return false;
    h.shieldPressT = simTime;
    if (h.repairT <= 0 && h.shieldHP > 0 && !h.shieldActive) h.shieldActive = true;
    return true;
  }
  function shieldReleaseOn(h) {
    if (!h || !h.alive) return false;
    const held = simTime - (h.shieldPressT || simTime);
    h.shieldActive = false;
    if (held < 0.3 && h.repairT <= 0 && h.healT <= 0 && h.shieldHP < SHIELD_MAX) {
      h.repairT = SHIELD_REPAIR_TIME;
      skillMsg(h, '修盾中…', '#9fd0ff');
    }
    return true;
  }
  function shieldPressHuman(connId) { return shieldPressOn(findHuman(connId)); }
  function shieldReleaseHuman(connId) { return shieldReleaseOn(findHuman(connId)); }

  // 打药：Q 键（原版 HEAL_TIME=4s 读条 +HEAL_AMOUNT=50，读条时移速×0.45，受伤/开火中断）
  function healHuman(connId) {
    const h = findHuman(connId);
    if (!h || !h.alive || matchState !== 'playing' || h.healT > 0) return false;
    if (h.repairT > 0) return false;                                   // 修盾与打药互斥
    if (h.slowT > 0) { skillMsg(h, '减速中，无法打药！', '#ff9a9a'); return false; }
    if (h.health >= (h.maxHealth || PLAYER_HP)) return false;           // 满血无需打药（不死鸟 150）
    h.reloading = false; h.reloadT = 0;                                 // 打药取消换弹
    h.healT = HEAL_TIME * healTimeMulFor(h);                            // 医疗兵被动：读条 -25%
    return true;
  }

  // 切枪：1~4 / 滚轮（原版 switchWeapon：取消换弹、清扩散、开火 CD 至少 0.25s）
  function switchWeaponHuman(connId, idx) {
    const h = findHuman(connId);
    if (!h || !h.alive) return false;
    const k = WEAPON_ORDER[idx];
    if (!k) return false;
    // 武士刀是武士专属的第 5 把武器：其它职业切不过去
    if (k === 'katana' && h.cls !== 'samurai') {
      skillMsg(h, '只有武士能拔出武士刀', '#ff9a9a');
      return false;
    }
    if (h.rocketMode) { h.rocketMode = false; h.rocketAmmo = ROCKET_MAG; }
    // 狂暴期间武器固定为武士刀（技能描述：武器在技能期间固定为武士刀）
    if (h.frenzyT > 0 && k !== 'katana') {
      skillMsg(h, '狂暴期间武器固定为武士刀', '#ffb266');
      return false;
    }
    if (h.weaponKey === k) return false;
    h.weaponKey = k; h.weaponIdx = idx;
    h.reloading = false; h.reloadT = 0;
    h.spread = 0;
    h.fireCd = Math.max(h.fireCd, 0.25);
    return true;
  }

  function shootHuman(h) {
    const k = h.weaponKey || 'rifle', def = WEAPON_DEFS[k];
    if (!h.alive || h.reloading || h.fireCd > 0) return;
    if (k === 'katana') { meleeSwing(h); return; }   // 武士刀：左键挥砍，不进弹药/弹道逻辑
    // 火箭兵切到火箭筒：开炮走投射物，替换弹匣式换弹
    if (h.cls === 'rocket' && h.rocketMode) {
      if ((h.rocketAmmo | 0) <= 0) {
        if (!h.reloading) { h.reloading = true; h.reloadT = ROCKET_RELOAD; }   // 原版 ROCKET_RELOAD=4s
        return;
      }
      h.rocketAmmo--;
      h.fireCd = 0.9;
      const origin = new THREE.Vector3(h.pos.x, h.pos.y + EYE_H - 0.1, h.pos.z);
      const dir = aimDir(h.yaw, h.pitch);
      const pr = { pos: origin, vel: dir.clone().multiplyScalar(65), team: h.team, shooter: h,
        type: 'rocket', dmg: 100, splashDmg: 60, radius: 9.5, life: 6, gravity: false, mesh: null };
      // 火箭兵·预瞄：已锁定则火箭飞行中轻微转向目标
      if (h.aimLockId) pr.homingId = h.aimLockId;
      projectiles.push(pr);
      if (h.cls === 'demo' || h.cls === 'rocket') h.lastFireT = simTime;
      if ((h.rocketAmmo | 0) === 0) { h.reloading = true; h.reloadT = ROCKET_RELOAD; }
      return;
    }
    if ((h.ammo[k] | 0) <= 0) { startReloadHuman(h); return; }
    if (def.auto === false && !h.fireEdge) return;    // 半自动：必须重新点击，按住不连发
    if (h.ghostT > 0) h.ghostT = 0;
    if (h.healT > 0) h.healT = 0;                 // 开火中断打药
    if (h.repairT > 0) h.repairT = 0;             // 开火中断修盾（与打药同规则）
    h.ammo[k]--;
    h.fireCd = 60 / def.rpm * (h.assaultT > 0 ? 0.83 : 1) * (h.empT > 0 ? 2 : 1);
    h.spread = Math.min((h.spread || 0) + (k === 'sniper' ? 0.0006 : 0.004), 0.05);   // 连射扩散
    const origin = new THREE.Vector3(h.pos.x, h.pos.y + EYE_H, h.pos.z);
    const base = aimDir(h.yaw, h.pitch);
    // 狙击枪开镜：子弹完全按准心走，没有任何散布误差（连射扩散也不叠加）
    const adsZero = (k === 'sniper' && h.ads);
    const spread = adsZero ? 0 : def.spread + (h.spread || 0) * (h.ads ? 0.3 : 1);
    if (def.pellets > 1) {
      for (let i = 0; i < def.pellets; i++) {
        const d = spread > 0
          ? base.clone().add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(spread * 2)).normalize()
          : base.clone();
        fireShot(origin, d, h.team, h, k, SHOTGUN_PAD);   // 霰弹：每颗弹丸判定范围放大
      }
    } else {
      const d = spread > 0
        ? base.clone().add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(spread)).normalize()
        : base.clone();
      fireShot(origin, d, h.team, h, k);
    }
    if ((h.ammo[k] | 0) === 0) startReloadHuman(h);
  }

  // ==================================================================
  //  玩家职业技能（按 E）：数值严格按 CLASS_DEFS，效果复用原版 buff 字段
  // ==================================================================
  const skillQueue = new Set();
  function queueSkill(connId) { skillQueue.add(connId); }
  // ROCKET_MAG 来自原码常量块

  function throwGrenadeFrom(h, power) {
    const dir = vec3(Math.sin(h.yaw), 0, Math.cos(h.yaw));
    const vel = botGrenadeVel(power, dir);
    projectiles.push({ pos: vec3(h.pos.x, h.pos.y + 1.5, h.pos.z), vel, team: h.team, shooter: h,
      type: 'grenade', dmg: 100, radius: 10.0, life: 8, mesh: null });
  }

  // 人类爆破手：客户端按住 E 蓄力，松手把力度与朝向发上来（落点必须和客户端预览一致）
  function throwGrenadeHuman(connId, power, yaw) {
    const h = findHuman(connId);
    if (!h || !h.alive || h.cls !== 'demo') return false;
    if (h.skillCd > 0) return false;
    if (typeof yaw === 'number' && isFinite(yaw)) h.yaw = yaw;
    const p = Math.max(0, Math.min(1, +power || 0));
    h.skillCd = CLASS_DEFS.demo.cd;
    throwGrenadeFrom(h, p);
    skillMsg(h, '手雷已投出', '#ffd479');
    return true;
  }

  function skillMsg(h, m, c) { pushEvent({ t: 'msg', m, c: c || '#ffd479', id: h.id }); }

  // 机械师：一次两个 Tgh-2，第二个延迟 1 秒落位，避免两颗叠在一起
  const pendingDrones = [];
  function spawnTwoTgh2(h) {
    const enemies = bots.filter(o => o.team !== h.team && o.alive && o !== h);
    enemies.sort((a, c) => a.pos.distanceToSquared(h.pos) - c.pos.distanceToSquared(h.pos));
    const t1 = enemies[0] || null;
    const t2 = enemies[1] || enemies[0] || null;
    spawnDrone(h.pos.clone(), h.team, t1, h);          // 第 1 个立刻放出
    // 第 2 个 1 秒后再放（锁定第二个目标，避免两颗重合）
    pendingDrones.push({ at: simTime + 1.0, owner: h, team: h.team, target: t2, targetId: t2 ? t2.id : null });
    skillMsg(h, 'Tgh-2 已放出 1/2', '#8fe3ff');
    pushEvent({ t: 'ring', x: +h.pos.x.toFixed(2), y: +(h.pos.y + 1.5).toFixed(2), z: +h.pos.z.toFixed(2), c: '#7fe3ff' });
  }

  function castSkill(h) {
    if (!h || !h.alive || matchState !== 'playing') return false;
    const D = CLASS_DEFS;
    switch (h.cls) {
      case 'assault':
        if (h.skillCd > 0) return false;
        h.skillCd = D.assault.cd; h.assaultT = D.assault.dur;
        skillMsg(h, '极速模式：移速+75%', '#7fe3ff');
        return true;
      case 'sniper':
        if (h.skillCd > 0) return false;
        h.skillCd = D.sniper.cd; h.snipeT = D.sniper.dur;
        skillMsg(h, '手感模式：准心吸附', '#7fe3ff');
        return true;
      case 'ghost':
        if (h.skillCd > 0) return false;
        h.skillCd = D.ghost.cd; h.ghostT = D.ghost.dur; setGhostVisual(h, true);
        skillMsg(h, '隐形：开火现形', '#b58cff');
        return true;
      case 'phoenix':
        if (h.skillCd > 0) return false;
        h.skillCd = D.phoenix.cd; h.phoenixT = D.phoenix.dur;
        skillMsg(h, '不死鸟：锁血反打', '#ffb84d');
        return true;
      case 'shield':
        // 长按式举盾：按下开盾（原版不消耗 CD），松开在 shieldReleaseHuman 里收盾/短按修盾
        return shieldPressOn(h);
      case 'medic': {
        if (h.skillCharges <= 0) { skillMsg(h, '治疗充能未满', '#ff9a9a'); return false; }
        const mate = nearestLowTeammate(h, 100);
        let healed = 0, who = h;
        if (h.health < h.maxHealth) {
          const amt = 40 * healMulFor(h);                        // 目标是医疗兵 → +25%
          const before = h.health;
          h.health = Math.min(h.maxHealth, h.health + amt);
          healed = Math.round(h.health - before);
        } else if (mate) {
          const amt = 30 * healMulFor(mate);                     // 目标是医疗兵 → +25%
          const before = mate.health;
          mate.health = Math.min(mate.maxHealth, mate.health + amt);
          healed = Math.round(mate.health - before);
          who = mate;
        } else { skillMsg(h, '没有需要治疗的队友', '#ff9a9a'); return false; }
        h.skillCharges--;
        h.statHeal = (h.statHeal || 0) + healed;      // 计分板：治疗量
        pushEvent({ t: 'heal', id: who.id, amt: Math.round(healed), x: +who.pos.x.toFixed(2), y: +who.pos.y.toFixed(2), z: +who.pos.z.toFixed(2) });
        return true;
      }
      case 'demo':
        if (h.skillCd > 0) return false;
        h.skillCd = D.demo.cd;
        throwGrenadeFrom(h, 1);                          // 满蓄力投出（与人机投掷同一套弹道）
        skillMsg(h, '手雷出手', '#ffd479');
        return true;
      case 'mechanic':
        if (h.skillCd > 0) return false;
        h.skillCd = D.mechanic.cd;
        spawnTwoTgh2(h);
        return true;
      case 'hacker':
        if (h.skillCd > 0) return false;
        h.skillCd = D.hacker.cd;
        spawnHackTower(h.pos.clone(), h.team);
        skillMsg(h, '黑客电脑已放置', '#7fffc4');
        return true;
      case 'commander':
        if (h.skillCd > 0) return false;
        {
          // 走原版标记系统：写进 cmdState，人机会优先集火被标记者
          const cands = bots.filter(o => o.team !== h.team && o.alive && !isTargetMarked(o));
          cands.sort((a, c) => a.pos.distanceToSquared(h.pos) - c.pos.distanceToSquared(h.pos));
          if (!cands.length) { skillMsg(h, '没有可标记的目标', '#ff9a9a'); return false; }
          const strong = cands.filter(o => o.health > CMD_HP_THRESHOLD);
          const target = (strong.length ? strong : cands)[0];
          h.skillCd = D.commander.cd;
          selectCmdTarget(h, target);
          skillMsg(h, '已标记目标：' + target.name, '#ffd479');
          // 指挥官·重整旗鼓：复活后第一次技能在标记处引爆
          if (h.cmdFirst) {
            h.cmdFirst = false;
            const cp = target.pos.clone();
            areaDamage(cp, PASSIVE.commander.blastRadius, PASSIVE.commander.blastDmg,
                       h.team, h, '火箭', PASSIVE.commander.blastDmg);
            pushEvent({ t: 'boom', x: +cp.x.toFixed(2), y: +(cp.y + 0.9).toFixed(2), z: +cp.z.toFixed(2),
                        r: PASSIVE.commander.blastRadius, ty: 'rocket' });
            skillMsg(h, '重整旗鼓：标记处爆炸', '#ffc078');
          }
        }
        return true;
      case 'rocket':
        h.rocketMode = !h.rocketMode;
        if (h.rocketMode) h.rocketAmmo = ROCKET_MAG;
        skillMsg(h, h.rocketMode ? '火箭筒就绪：左键开炮' : '切回步枪', '#ffb84d');
        return true;
      case 'samurai':
        if (h.skillCd > 0) return false;
        if (!enterFrenzy(h)) return false;
        skillMsg(h, '十年磨一剑：狂暴 4 秒 · 左键挥刀', '#ffd479');
        return true;
    }
    return false;
  }

  function applyHumanInput(h, dt) {
    const inp = inputs.get(h.connId) || {};
    if (typeof inp.yaw === 'number') h.yaw = inp.yaw;
    h.pitch = typeof inp.pitch === 'number' ? inp.pitch : 0;
    h.ads = !!inp.ads;                                 // 右键瞄准：缩小扩散
 
    // 打药读条（原版：4 秒完成后 +50 血，受伤时由 applyDamage 清零中断）
    if (h.healT > 0) {
      h.healT = Math.max(0, h.healT - dt);
      if (h.healT === 0 && h.alive) {
        const mh = h.maxHealth || PLAYER_HP;
        const before = h.health;
        h.health = Math.min(mh, h.health + HEAL_AMOUNT * healMulFor(h));   // 医疗兵被动：受治疗 +25%
        const amt = Math.round(h.health - before);      // 四舍五入，避免 29.9999 之类
        if (amt > 0) { h.statHeal = (h.statHeal || 0) + amt;
          pushEvent({ t: 'heal', id: h.id, amt, x: +h.pos.x.toFixed(2),
                                 y: +h.pos.y.toFixed(2), z: +h.pos.z.toFixed(2) }); }
      }
    }
    // 扩散衰减（原版 dt*3）
    if (h.spread > 0) h.spread = Math.max(0, h.spread - dt * 3);

    h.spawnProtect = Math.max(0, h.spawnProtect - dt);
    if (h.skillCd > 0) h.skillCd -= dt;
    if (h.assaultT > 0) h.assaultT -= dt;
    if (h.snipeT > 0) h.snipeT -= dt;
    if (h.ghostT > 0) { h.ghostT -= dt; if (h.ghostT <= 0) { h.ghostT = 0; setGhostVisual(h, false); } }
    if (h.slowT > 0) h.slowT -= dt;
    if (h.moraleT > 0) h.moraleT -= dt;
    if (h.empT > 0) h.empT -= dt;
    if (h.phoenixT > 0) h.phoenixT -= dt;
    // 武士·十年磨一剑：狂暴倒计时，结束时把武器换回狂暴前那把
    if (h.frenzyT > 0) {
      h.frenzyT = Math.max(0, h.frenzyT - dt);
      if (h.frenzyT === 0) {
        h.frenzyExtra = 0; h.samuraiFirst = 0;
        if (h.cls === 'samurai' && h.weaponKey === 'katana') {
          const back = (h.preFrenzyWeapon && WEAPON_DEFS[h.preFrenzyWeapon] && h.preFrenzyWeapon !== 'katana') ? h.preFrenzyWeapon : 'rifle';
          h.weaponKey = back;
          h.weaponIdx = Math.max(0, WEAPON_ORDER.indexOf(back));
          h.reloading = false; h.reloadT = 0;
        }
        skillMsg(h, '狂暴结束', '#9fd0ff');
      }
    }
    // 盾卫：按住式举盾，只有盾被打碎才自动收起（原版长按开盾、松开收盾）
    if (h.shieldActive && h.shieldHP <= 0) { h.shieldActive = false; h.shieldT = 0; }
    // 医疗兵充能：每 8 秒 +1，上限 3（与人机同规则）
    if (h.cls === 'medic' && h.skillCharges < 3) {
      h.medicChargeT = (h.medicChargeT || 0) + dt;
      if (h.medicChargeT >= CLASS_DEFS.medic.cd) { h.medicChargeT = 0; h.skillCharges++; }
    }
    if (h.repairT > 0) {
      h.repairT -= dt;
      if (h.repairT <= 0) { h.repairT = 0; h.shieldHP = Math.min(SHIELD_MAX, h.shieldHP + SHIELD_REPAIR_AMOUNT); }
    }
    if (h.reloading) {
      h.reloadT -= dt;
      if (h.reloadT <= 0) {
        h.reloading = false;
        h.ammo[h.weaponKey] = WEAPON_DEFS[h.weaponKey].mag;
        if (h.cls === 'rocket') h.rocketAmmo = ROCKET_MAG;
      }
    }
    if (h.fireCd > 0) h.fireCd -= dt;

    // 火箭兵·预瞄：按准心持续锁定时间决定是否获得追踪
    updateAimLock(h, dt);

    if (!h.alive) return;

    let speed = inp.sprint ? 7.6 : 5.4;
    if (h.healT > 0) speed *= 0.45;
    if (h.repairT > 0) speed *= 0.45;
    if (h.assaultT > 0) speed *= 1.75;
    if (h.frenzyT > 0) speed *= FRENZY.speed;         // 武士狂暴：移速 +25%
    if (h.moraleT > 0) speed *= 1.25;
    if (h.snipeT > 0) speed *= 0.75;
    if (h.shieldActive && h.shieldHP > 0) speed *= 0.55;
    if (h.slowT > 0) speed *= DRONE_SLOW;
    if (h.ghostT > 0) speed *= 1.25;
    // 幽灵·保持神秘：没有敌人看着自己时 +40%（隐身时一直触发）
    if (h.cls === 'ghost' && !anyEnemySees(h)) speed *= PASSIVE.ghost.speed;

    let ix = inp.mx || 0, iz = inp.mz || 0;
    const im = Math.hypot(ix, iz);
    if (im > 1) { ix /= im; iz /= im; }
    if (im > 0.001) {
      const sy = Math.sin(h.yaw), cy = Math.cos(h.yaw);
      // 前向 F=(sin yaw,0,cos yaw)，右向 R=F×up=(-cos yaw,0,sin yaw)
      const moveX = (iz * sy - ix * cy) * speed;
      const moveZ = (iz * cy + ix * sy) * speed;
      if (matchState === 'playing') moveEntity(h, moveX * dt, moveZ * dt, dt);
    }
    if (inp.jump && h.onGround) { h.vel.y = 5.4; h.onGround = false; }
    applyGravity(h, dt);

    if (inp.reload) startReloadHuman(h);
    // 半自动武器（霰弹/狙击）需重新点击：只认 fire 的上升沿，按住不放不连发（原版 if(!def.auto) mouseDownL=false）
    h.fireEdge = !!inp.fire && !h.prevFire;
    h.prevFire = !!inp.fire;
    if (inp.fire) shootHuman(h);

    // 人类实体的命中箱必须跟着位置走，否则敌人的子弹永远打不中（打不死的根因）
    updateBotHitbox(h);
  }

  // ==================================================================
  //  实体管理
  // ==================================================================
  // 玩家加入：顶替本队一个人机（人机被移除，玩家站到它原来的位置），
  // 并把人机的名字/职业/坐标记在 h.replaced 上，玩家退出或回菜单时原样放回去。
  function addHuman(connId, name, team, cls) {
    const sameTeam = bots.filter(b => b.team === team && !b.isHuman);
    const victim = sameTeam.find(b => b.alive) || sameTeam[0] || null;   // 优先顶替活着的人机
    let mem = null, victimIdx = -1;
    if (victim) {
      mem = {
        name: victim.name, cls: victim.cls, clsName: victim.clsName,
        x: victim.pos.x, y: victim.pos.y, z: victim.pos.z, yaw: victim.yaw,
        weaponKey: victim.weaponKey
      };
      victimIdx = bots.indexOf(victim);
      if (victimIdx >= 0) {
        bots.splice(victimIdx, 1);
        if (victim.group && victim.group.parent) victim.group.parent.remove(victim.group);
      }
    }
    const spawns = team === 'blue' ? BLUE_SPAWNS : RED_SPAWNS;
    const used = bots.filter(b => b.team === team).length;
    const h = makeBot(team, name, spawns[used % spawns.length]);
    // 顶替人机：真人以全新状态从本方出生点进场，不接着人机当时的位置/朝向继续打
    h.pos.set(spawns[used % spawns.length][0], 0, spawns[used % spawns.length][1]);
    h.vel.set(0, 0, 0);
    h.yaw = Math.atan2(-h.pos.x, -h.pos.z);
    h.isHuman = true;
    h.connId = connId;
    h.id = connId;
    h.spawnProtect = 1.2;             // 顶替进场给 1.2 秒出生保护（与人机复活一致）
    h.cls = cls;
    h.clsName = CLASS_DEFS[cls].name;
    h.maxHealth = h.health = (cls === 'phoenix' ? 150 : 100);
    h.cmdFirst = (cls === 'commander');       // 指挥官·重整旗鼓：出生即视为"复活后第一次"
    h.skillCd = 0;
    h.skillCharges = (cls === 'medic' ? CLASS_DEFS.medic.maxCharges : 1);
    h.weaponKey = 'rifle';
    h.weaponIdx = 0;
    h.rocketMode = false;
    h.rocketAmmo = ROCKET_MAG;
    h.pitch = 0;
    h.ads = false;
    h.spread = 0;
    h.accuracy = 1;
    h.speed = 5.4;
    h.replaced = mem;                 // 退出/回菜单时靠它把人机放回原位
    WEAPON_ORDER.forEach(k => { h.ammo[k] = WEAPON_DEFS[k].mag; });
    return h;
  }

  let _botSeq = 0;
  function addBot(team, cls) {
    const spawns = team === 'blue' ? BLUE_SPAWNS : RED_SPAWNS;
    const names = team === 'blue' ? BOT_NAMES_BLUE : BOT_NAMES_RED;
    const used = bots.filter(b => b.team === team).length;
    const b = makeBot(team, names[used % names.length], spawns[used % spawns.length]);
    b.id = 'b' + (++_botSeq);   // 每个实体必须唯一 id，客户端按 id 管理渲染对象
    if (cls && CLASS_DEFS[cls]) {          // 联机补位时允许指定职业
      b.cls = cls;
      b.clsName = CLASS_DEFS[cls].name;
      const hp = cls === 'phoenix' ? 150 : 100;
      b.maxHealth = b.health = hp;
      b.skillCharges = (cls === 'medic' ? CLASS_DEFS.medic.maxCharges : 1);
    }
    return b;
  }

  // 玩家离开（关闭页面 / 死亡倒计时里按 Enter 回菜单）：删掉玩家，把被他顶掉的人机原样放回原位
  function removeByConn(connId) {
    const i = bots.findIndex(b => b.isHuman && b.connId === connId);
    if (i < 0) return null;
    const b = bots.splice(i, 1)[0];
    inputs.delete(connId);
    if (b.group && b.group.parent) b.group.parent.remove(b.group);
    const mem = b.replaced;
    if (mem) {
      const back = makeBot(b.team, mem.name, [mem.x, mem.z]);
      back.id = 'b' + (++_botSeq);
      back.cls = mem.cls;
      back.clsName = mem.clsName || CLASS_DEFS[mem.cls].name;
      const hp = mem.cls === 'phoenix' ? 150 : 100;
      back.maxHealth = back.health = hp;
      back.skillCharges = (mem.cls === 'medic' ? CLASS_DEFS.medic.maxCharges : 1);
      back.pos.set(mem.x, mem.y, mem.z);
      back.yaw = mem.yaw || 0;
      if (mem.weaponKey && WEAPON_DEFS[mem.weaponKey]) {
        back.weaponKey = mem.weaponKey;
        back.weaponIdx = Math.max(0, WEAPON_ORDER.indexOf(mem.weaponKey));
      }
      back.alive = true; back.respawnT = 0; back.spawnProtect = 1.2;
    }
    return b;
  }

  // 该队已经有多少真人（server 判断"队伍满员"用）
  function humansOnTeam(team) { return bots.filter(b => b.isHuman && b.team === team).length; }
  // 该队现在有多少实体（真+人机）
  function teamSize(team) { return bots.filter(b => b.team === team).length; }

  function findHuman(connId) { return bots.find(b => b.isHuman && b.connId === connId); }
  function humanCount() { return bots.filter(b => b.isHuman).length; }

  // ==================================================================
  //  卡墙推出：实体中心陷进掩体建模里时，推到最近的、真正能站的空位
  //  （人机原版只在 _unstuckFail>=4 才挤一次；真人完全没有这条，被挤进墙里就成靶子）
  // ==================================================================
  const UNSTICK_MAX_R = 4;
  function unstickFree(x, z, feet) {
    if (Math.abs(x) > MAP_HALF - 1.2 || Math.abs(z) > MAP_HALF - 1.2) return false;   // 别推出地图
    const r = BODY_R + 0.05;
    for (const c of colliders) {
      // 只算与身体竖直重叠的块（二楼悬空墙下方走人是正常的）
      if (!(feet < c.max.y - 0.05 && feet + 1.85 > c.min.y + 0.05)) continue;
      // 台阶：脚能一脚踏上去的才算"可站"，否则（陷进高台阶体内）不算空位
      if (c.steppable && c.max.y - feet <= 0.65) continue;
      if (x > c.min.x - r && x < c.max.x + r && z > c.min.z - r && z < c.max.z + r) return false;
    }
    return true;
  }
  function unstickEntity(b) {
    if (!b || !b.alive) return false;
    const feet = b.pos.y;
    let hit = null;
    for (const c of colliders) {
      // 竖直不重叠的块（二楼悬空墙/楼板）不算陷墙
      if (!(feet < c.max.y - 0.05 && feet + 1.85 > c.min.y + 0.05)) continue;
      // 台阶：能一脚踏上去就正常上下楼，不算卡；陷进高台阶体内（差 > 0.65m）要推出去
      if (c.steppable && c.max.y - feet <= 0.65) continue;
      // 中心判定：普通掩体要求真站进体内；踏步块多给 12cm 容差
      // （落点正好压在两级台阶的接缝线上时，严格不等判定两边都不算埋入，会永久卡死）
      const edge = c.steppable ? 0.12 : 0;
      if (b.pos.x > c.min.x - edge && b.pos.x < c.max.x + edge &&
          b.pos.z > c.min.z - edge && b.pos.z < c.max.z + edge) { hit = c; break; }
    }
    if (!hit) return false;
    // 先试最近的那个面（四个方向各推一次）
    const pad = BODY_R + 0.08;
    const cands = [
      { x: hit.min.x - pad, z: b.pos.z },
      { x: hit.max.x + pad, z: b.pos.z },
      { x: b.pos.x, z: hit.min.z - pad },
      { x: b.pos.x, z: hit.max.z + pad }
    ];
    cands.sort((a, c) => Math.hypot(a.x - b.pos.x, a.z - b.pos.z) - Math.hypot(c.x - b.pos.x, c.z - b.pos.z));
    for (const cd of cands) {
      if (unstickFree(cd.x, cd.z, feet)) { b.pos.x = cd.x; b.pos.z = cd.z; return true; }
    }
    // 四个面都被别的掩体挡着：一圈圈往外找（最多 4m）
    for (let rr = 0.6; rr <= UNSTICK_MAX_R; rr += 0.6) {
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const x = b.pos.x + Math.cos(a) * rr, z = b.pos.z + Math.sin(a) * rr;
        if (unstickFree(x, z, feet)) { b.pos.x = x; b.pos.z = z; return true; }
      }
    }
    // 四面堵死：抬到掩体顶上，让重力把人放回地面
    b.pos.y = hit.max.y + 0.1;
    return true;
  }
  function unstickAll() {
    let n = 0;
    for (const b of bots) if (unstickEntity(b)) n++;
    return n;
  }

  // ==================================================================
  //  主循环
  // ==================================================================
  let simTime = 0;
  function tick(dt) {
    if (!(dt > 0)) return;
    if (dt > 0.1) dt = 0.1;
    simTime += dt;
    if (matchState === 'playing') {
      // 指挥官标记：目标死亡后从标记表里摘掉（服务端不做客户端那套 sprite 清理）
      for (const tm of ['blue', 'red']) {
        const ms = cmdState[tm].marks;
        for (let i = ms.length - 1; i >= 0; i--) if (!ms[i].target || !ms[i].target.alive) ms.splice(i, 1);
      }
      // 先消费玩家按 E 的技能请求
      if (skillQueue.size) {
        for (const cid of skillQueue) { const h = findHuman(cid); if (h) castSkill(h); }
        skillQueue.clear();
      }
      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (b.isHuman) applyHumanInput(b, dt);
        else botUpdate(b, dt);
      }
      separateEntities();
      unstickAll();          // 被挤进掩体建模里的（人机/真人）推到最近的可站位置
      // 人类命中箱在分离推挤之后再同步一次，保证子弹判定跟真实位置一致
      for (let i = 0; i < bots.length; i++) if (bots[i].isHuman) updateBotHitbox(bots[i]);
      updateProjectiles(dt);
      updateHomingRockets(dt);        // 火箭兵·预瞄：火箭飞行中追踪
      updateDrones(dt);
      applyDroneHpBuff();             // 机械师·资源回收：新 Tgh-2 补 20% 血量
      if (typeof updateHackTowers === 'function') updateHackTowers(dt);
      // 机械师第二个 Tgh-2 延时落位
      for (let i = pendingDrones.length - 1; i >= 0; i--) {
        const pd = pendingDrones[i];
        if (simTime < pd.at) continue;
        pendingDrones.splice(i, 1);
        if (!pd.owner || !pd.owner.alive) continue;
        let tgt = pd.target && pd.target.alive ? pd.target : null;
        if (!tgt && pd.targetId) tgt = bots.find(o => o.id === pd.targetId && o.alive) || null;
        spawnDrone(pd.owner.pos.clone(), pd.team, tgt, pd.owner);
        skillMsg(pd.owner, 'Tgh-2 已放出 2/2', '#8fe3ff');
        pushEvent({ t: 'ring', x: +pd.owner.pos.x.toFixed(2), y: +(pd.owner.pos.y + 1.5).toFixed(2),
                    z: +pd.owner.pos.z.toFixed(2), c: '#7fe3ff' });
      }
      for (const b of bots) {
        if (!b.alive) {
          b.respawnT -= dt;
          if (b.respawnT <= 0) {
            respawnBot(b);
            if (b.cls === 'commander') b.cmdFirst = true;         // 指挥官·重整旗鼓：复活后首次技能带爆炸
            if (b.isHuman) { b.rocketMode = false; b.rocketAmmo = ROCKET_MAG; b.shieldActive = false; b.shieldT = 0; }
          }
        }
      }
    }
  }

  // ==================================================================
  //  快照
  // ==================================================================
  function snapshot() {
    const ents = new Array(bots.length);
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      ents[i] = {
        id: b.id || null, n: b.name, tm: b.team, cls: b.cls, h: b.isHuman ? 1 : 0,
        x: +b.pos.x.toFixed(2), y: +b.pos.y.toFixed(2), z: +b.pos.z.toFixed(2),
        yaw: +b.yaw.toFixed(2), hp: Math.max(0, Math.round(b.health)), al: b.alive ? 1 : 0,
        mh: Math.round(b.maxHealth || PLAYER_HP),      // 血量上限（不死鸟 150~190，血条按它算比例）
        w: b.weaponKey, sk: b.skillCd > 0 ? +b.skillCd.toFixed(1) : 0,
        st: b.shieldActive ? 1 : 0, gh: b.ghostT > 0 ? 1 : 0,
        rl: b.reloading ? 1 : 0, rlt: b.reloading ? +b.reloadT.toFixed(2) : 0,   // rlt=换弹剩余秒数，客户端按它做进度动画
        rt: b.respawnT > 0 ? +b.respawnT.toFixed(1) : 0,
        // 技能状态（客户端 HUD / 视觉用）
        ch: b.skillCharges || 0, shp: Math.max(0, Math.round(b.shieldHP || 0)),
        sdt: b.shieldT > 0 ? +b.shieldT.toFixed(1) : 0,
        as: b.assaultT > 0 ? 1 : 0, sn: b.snipeT > 0 ? 1 : 0,
        ph: b.phoenixT > 0 ? 1 : 0, sl: b.slowT > 0 ? 1 : 0,
        mo: b.moraleT > 0 ? 1 : 0, cm: isTargetMarked(b) ? 1 : 0, rm: b.rocketMode ? 1 : 0,
        ra: b.rocketMode ? (b.rocketAmmo | 0) : -1,
        // 打药读条剩余 / 当前弹匣 / 弹匣容量 / 连射扩散 / 瞄准（客户端 HUD 与枪模用）
        hl: b.healT > 0 ? +b.healT.toFixed(2) : 0,
        am: (b.isHuman && !b.rocketMode) ? (b.ammo[b.weaponKey] | 0) : -1,
        mg: b.isHuman ? (WEAPON_DEFS[b.weaponKey] || { mag: 0 }).mag : -1,
        sp: +((b.spread || 0)).toFixed(4), ad: b.ads ? 1 : 0,
        snt: b.snipeT > 0 ? +b.snipeT.toFixed(1) : 0,     // 天才少年手感模式剩余秒数（HUD 显示）
        spr: b.spawnProtect > 0 ? 1 : 0,                   // 出生保护中（准心吸附要跳过）
        ep: b.empT > 0 ? +b.empT.toFixed(1) : 0,           // 黑客 EMP 干扰剩余秒（屏幕模糊特效）
        // 被动就绪提示（客户端准心变金色）：爆破手蓄势待发就绪 / 火箭兵预瞄已锁定
        rdy: (b.cls === 'demo' && ((b.lastFireT === undefined) || (simTime - b.lastFireT >= PASSIVE.demo.idle))) ? 1 : 0,
        lk: (b.cls === 'rocket' && b.aimLockId && (b.lockT || 0) >= PASSIVE.rocket.lock) ? 1 : 0,
        // 武士：狂暴剩余秒（客户端红光/血条旁提示）与"下一刀是 200"
        fr: b.frenzyT > 0 ? +b.frenzyT.toFixed(1) : 0,
        sf: (b.cls === 'samurai' && b.samuraiFirst && b.frenzyT > 0) ? 1 : 0,
        // 计分板 / 结算表：击杀 / 死亡 / 造成伤害 / 治疗量 / 连杀
        k: b.kills | 0, dd: b.deaths | 0, dg: Math.round(b.statDmg || 0),
        he: Math.round(b.statHeal || 0), strk: b.streak | 0
      };
    }
    return {
      t: +simTime.toFixed(2), st: matchState,
      sc: { b: teamScore.blue, r: teamScore.red },
      ents, ev: events.splice(0, events.length),
      dr: drones.filter(d => d.alive).map(d => ({
        k: d._id, x: +d.pos.x.toFixed(2), y: +d.pos.y.toFixed(2), z: +d.pos.z.toFixed(2),
        tm: d.team, hp: Math.max(0, Math.round(d.hp)), mx: DRONE_HP
      })),
      ht: hackTowers.map(tw => ({
        x: +tw.pos.x.toFixed(2), z: +tw.pos.z.toFixed(2), tm: tw.team,
        lf: Math.max(0, +(tw.life - tw.timer).toFixed(1))
      })),
      pr: projectiles.map(p => ({ x: +p.pos.x.toFixed(2), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(2), ty: p.type,
        vx: +p.vel.x.toFixed(2), vy: +p.vel.y.toFixed(2), vz: +p.vel.z.toFixed(2) }))
    };
  }

  function start() { matchState = 'playing'; }

  return {
    bots, colliders, PLATFORMS, HOUSES, MAP_HALF, teamScore, events,
    get matchState() { return matchState; },
    get simTime() { return simTime; },
    get gameResult() { return gameResult; },
    setInput, addHuman, addBot, removeByConn, tick, snapshot, start,
    humanCount, findHuman, pushEvent, queueSkill, castSkill, throwGrenadeHuman, drones, projectiles,
    healHuman, switchWeaponHuman, shieldPressHuman, shieldReleaseHuman,
    humansOnTeam, teamSize, unstickAll, unstickEntity,
    _debug: { canSeeBot, aimDir, applyDamage: (t, e, d, hd, s, w) => applyDamage(t, e, d, hd, s, w),
              updateBotHitbox, meleeSwing, castBullet, castBulletPad, SHOTGUN_PAD },
    _defs: { CLASS_DEFS, WEAPON_DEFS, CLASS_KEYS, WEAPON_ORDER, BLUE_SPAWNS, RED_SPAWNS }
  };
}

module.exports = createSim;
