/**
 * 3D 竞技场 · 服务端权威联机
 * - HTTP：托管客户端页面与静态资源
 * - WS：接收输入、20Hz 广播快照
 * - 战斗判定全部在服务端完成（sim.js），客户端只负责显示
 * 启动：node net/server.js [端口]
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { aiReply, aiIdle } = require('./ai_chat.js');
const { WebSocketServer } = require('ws');
const createSim = require('./sim.js');

const PORT = Number(process.argv[2] || process.env.PORT || 8787);
const TEAM_SIZE = 5;          // 每队 5 人（真人不到 5 个就用人机顶上）
const TICK_MS = 1000 / 30;    // 逻辑 30Hz
const SNAP_MS = 1000 / 20;    // 快照 20Hz

const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };

// ---------------- HTTP ----------------
const server = http.createServer((req, res) => {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/' || url === '') url = '/client.html';
  if (url === '/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, players: humans.size, humans: humans.size, bots: sim ? sim.bots.length : 0, uptime: Math.round(process.uptime()) }));
    return;
  }
  if (url === '/stats') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(statsSummary()));
    return;
  }
  // 静态文件：限制在 net/ 与项目根目录（three.min.js）
  const rel = url.replace(/^\/+/, '');
  let file = path.join(ROOT, rel);
  if (!fs.existsSync(file) && rel === 'three.min.js') file = path.join(ROOT, '..', 'three.min.js');
  const normRoot = path.resolve(ROOT), normParent = path.resolve(ROOT, '..');
  const normFile = path.resolve(file);
  if (!normFile.startsWith(normRoot) && !normFile.startsWith(normParent)) {
    res.writeHead(403); res.end('forbidden'); return;
  }
  if (!fs.existsSync(file)) { res.writeHead(404); res.end('not found: ' + rel); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
});

// ---------------- 战绩持久化（每局一条 JSON，追加写） ----------------
const STATS_DIR = path.join(__dirname, '..', 'logs');
const STATS_FILE = path.join(STATS_DIR, 'matches.jsonl');

/** 一局结束时落盘：比分 + 每个真人的职业/K/D/伤害/治疗/胜负（职业胜率埋点） */
function saveMatch(result) {
  try {
    fs.mkdirSync(STATS_DIR, { recursive: true });
    const snap = sim.snapshot();
    const players = snap.ents.filter(e => e.h === 1).map(e => ({
      id: e.id, name: e.n, cls: e.cls, team: e.tm,
      k: e.k | 0, d: e.dd | 0, dmg: e.dg | 0, heal: e.he | 0,
      win: e.tm === result.winner ? 1 : 0
    }));
    const rec = { at: new Date().toISOString(), winner: result.winner, score: snap.sc, players };
    fs.appendFileSync(STATS_FILE, JSON.stringify(rec) + '\n', 'utf8');
    console.log(`[战绩] 已写入 ${players.length} 名真人，${result.winner === 'blue' ? '蓝' : '红'}胜`);
  } catch (e) {
    console.error('[战绩] 写入失败：' + e.message);
  }
}

/** 职业胜率 / 场均数据聚合（读最近 300 局） */
function statsSummary() {
  if (!fs.existsSync(STATS_FILE)) return { matches: 0, classes: {} };
  const lines = fs.readFileSync(STATS_FILE, 'utf8').trim().split('\n').filter(Boolean).slice(-300);
  const cls = {};
  let matches = 0;
  for (const ln of lines) {
    let rec; try { rec = JSON.parse(ln); } catch (e) { continue; }
    matches++;
    for (const p of (rec.players || [])) {
      const c = cls[p.cls] || (cls[p.cls] = { games: 0, wins: 0, kills: 0, deaths: 0, dmg: 0, heal: 0 });
      c.games++; c.wins += p.win ? 1 : 0;
      c.kills += p.k | 0; c.deaths += p.d | 0; c.dmg += p.dmg | 0; c.heal += p.heal | 0;
    }
  }
  for (const k in cls) {
    const c = cls[k], g = c.games || 1;
    cls[k] = { games: c.games, winRate: +(c.wins / g * 100).toFixed(1),
               avgK: +(c.kills / g).toFixed(2), avgD: +(c.deaths / g).toFixed(2),
               avgDmg: Math.round(c.dmg / g), avgHeal: Math.round(c.heal / g) };
  }
  return { matches, classes: cls };
}

// ---------------- 房间状态 ----------------
const humans = new Map();     // connId -> { ws, name, cls, team }
let sim = null;
let seq = 0;
let lastTick = Date.now();
let lastSnap = 0;
let snapSeq = 0;                       // 快照递增序号（客户端用它算丢包率）

/** 起一局：10 个人机先打起来，之后有真人进来就顶替对应队伍的人机 */
function bootSim(reason) {
  sim = createSim();
  for (const team of ['blue', 'red']) {
    while (sim.teamSize(team) < TEAM_SIZE) sim.addBot(team);
  }
  sim.start();
  lastTick = Date.now();
  console.log(`[房间] ${reason || '开局'}：人机 ${sim.bots.length}（蓝 ${sim.teamSize('blue')} / 红 ${sim.teamSize('red')}），真人 ${humans.size}`);
  return sim;
}

function rosterMsg() {
  const list = [...humans.entries()].map(([cid, h]) => ({ id: cid, name: h.name, cls: h.cls, team: h.team }));
  return {
    t: 'roster', list,
    teams: {
      blue: { humans: list.filter(x => x.team === 'blue').length, max: TEAM_SIZE },
      red: { humans: list.filter(x => x.team === 'red').length, max: TEAM_SIZE }
    }
  };
}

// 广播带背压保护：cpolar 隧道带宽有限，某个客户端的发送队列一旦积压（上行跟不上），
// 继续往队列里塞只会让延迟越滚越大（实测能涨到 35 秒）。这里对积压严重的客户端丢帧，
// 让它用"掉几帧"换"延迟不爆炸"，丢的帧客户端会按快照序号计入丢包显示。
const MAX_BUFFERED = 128 * 1024;
let droppedFrames = 0;
let lastScore = null;              // 最近一次快照里的比分（@豆包 用）
let lastAIAt = 0;                  // AI 回复上次发言时间（全局降频）
let lastChatAt = Date.now();       // 最后一次有人说话的时间（用于"没人说话时 AI 主动搭话"）
let lastIdleAt = 0;
const COMPRESS_MIN = 256;          // 大消息（快照）压缩后再发
function broadcast(obj) {
  const json = JSON.stringify(obj);
  let payload = json, binary = false;
  if (json.length >= COMPRESS_MIN) {
    // cpolar 代理会吃掉 WebSocket 的 permessage-deflate 协商（浏览器端 ext=none），
    // 所以压缩放在应用层自己做：deflateRaw + 二进制帧，实测 51KB/s → 2.4KB/s
    payload = zlib.deflateRawSync(Buffer.from(json, 'utf8'), { level: 4 });
    binary = true;
  }
  for (const h of humans.values()) {
    const ws = h.ws;
    if (ws.readyState !== 1) continue;
    if ((ws.bufferedAmount || 0) > MAX_BUFFERED) { droppedFrames++; continue; }
    // 只有明确说自己会解压（join 带 zip:1）的客户端才发二进制帧，老/旧浏览器拿明文，不会黑屏
    const useBin = binary && h.zip;
    // 明文客户端（没刷新的旧页面）快照降一半频率，别把整条隧道带宽吃光拖累别人
    if (!useBin && obj.t === 'snap' && (snapSeq & 1)) continue;
    try { ws.send(useBin ? payload : json, useBin ? { binary: true } : undefined); } catch (e) { /* 忽略单点发送失败 */ }
  }
}
// 队列监控：每秒看一眼谁在积压（排查联机卡顿用）
setInterval(() => {
  const parts = [];
  for (const [id, h] of humans) {
    const b = Math.round((h.ws.bufferedAmount || 0) / 1024);
    if (b >= 16) parts.push((h.name || id) + ' ' + b + 'KB');
  }
  if (parts.length) console.log('[积压]', parts.join(' / '), '累计丢帧', droppedFrames);
}, 1000);

// ---------------- WebSocket ----------------
const wss = new WebSocketServer({
  server, path: '/ws',
  // 快照是大量重复的 JSON，开压缩后体积能小好几倍（cpolar 免费隧道带宽只有 1Mbps 量级）
  perMessageDeflate: { threshold: 256, clientNoContextTakeover: false, serverNoContextTakeover: false }
});
// 职业白名单直接从 sim 的 CLASS_KEYS 取，避免新增职业时这里忘改导致静默回退成 demo
function clsAllowed(k) {
  const d = sim && sim._defs;
  return !!(d && Array.isArray(d.CLASS_KEYS) && d.CLASS_KEYS.indexOf(k) >= 0);
}

wss.on('connection', (ws, req) => {
  const id = 'p' + (++seq);
  let joined = false;

  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw.toString()); } catch (e) { return; }
    if (m.t === 'ping') {                        // 心跳：原样回时间戳，客户端算延迟
      try { ws.send(JSON.stringify({ t: 'pong', ts: m.ts })); } catch (e) {}
      return;
    }
    if (m.t === 'join') {
      if (joined) return;
      const team = (m.team === 'blue' || m.team === 'red') ? m.team : null;
      if (!team) { ws.send(JSON.stringify({ t: 'err', msg: '请先选择蓝队或红队' })); return; }
      if (!sim) bootSim('开局');
      // 该队 5 个位置都已经是真人 → 人满，进不来
      if (sim.humansOnTeam(team) >= TEAM_SIZE) {
        ws.send(JSON.stringify({ t: 'err', msg: (team === 'blue' ? '蓝队' : '红队') + '已经 5 个真人，人满无法加入' }));
        return;
      }
      const name = String(m.name || '玩家').slice(0, 12) || '玩家';
      const cls = clsAllowed(m.cls) ? m.cls : 'demo';
      sim.addHuman(id, name, team, cls);          // 顶替该队一个人机，并站到它的位置
      humans.set(id, { ws, name, cls, team, zip: !!m.zip });   // zip: 客户端声明自己会解压 deflate-raw
      joined = true;
      console.log(`[加入] ${name}(${cls}) -> ${team}，当前真人 ${humans.size}（蓝 ${sim.humansOnTeam('blue')} / 红 ${sim.humansOnTeam('red')}）`);
      ws.send(JSON.stringify({ t: 'welcome', id, name, cls, team, tick: 1000 / TICK_MS }));
      broadcast(rosterMsg());
      return;
    }
    if (m.t === 'quit') {
      // 死亡倒计时里按 Enter 回菜单：删掉玩家，把他顶掉的人机放回原位，可用同一连接重新加入
      if (!joined) return;
      const h = humans.get(id);
      humans.delete(id);
      joined = false;
      if (sim) sim.removeByConn(id);
      console.log(`[回菜单] ${h ? h.name : id}，剩余真人 ${humans.size}`);
      broadcast(rosterMsg());
      return;
    }
    if (!joined) return;
    if (m.t === 'chat') {
      // 聊天：队伍/职业/名字一律用服务端记录，客户端只说内容，防伪造
      const h = humans.get(id);
      if (!h) return;
      const now = Date.now();
      if (now - (h.lastChat || 0) < 400) return;          // 简单防洪：0.4 秒一条
      const text = String(m.text || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 96);
      if (!text) return;
      h.lastChat = now;
      lastChatAt = now;
      broadcast({ t: 'chat', team: h.team, cls: h.cls, nm: h.name, text });
      // @豆包：本地小引擎接话（模拟打字延迟，单人 4 秒 / 全局 1.2 秒降频，防刷屏）
      if (text.indexOf('@豆包') >= 0 && now - (h.lastAIAt || 0) > 4000 && now - lastAIAt > 1200) {
        h.lastAIAt = now;
        lastAIAt = now;
        h.aiMem = h.aiMem || { rounds: [] };
        const reply = aiReply(text, {
          name: h.name, team: h.team, cls: h.cls,
          score: lastScore, humans: humans.size, mem: h.aiMem, now
        });
        if (reply) {
          setTimeout(() => {
            lastChatAt = Date.now();
            broadcast({ t: 'chat', team: 'none', cls: 'ai', nm: '豆包', text: reply });
          }, 600 + Math.floor(Math.random() * 900));
        }
      }
      return;
    }
    if (m.t === 'input') {
      const h = humans.get(id);
      if (!h) return;
      sim.setInput(id, {
        mx: clampNum(m.mx, -1, 1), mz: clampNum(m.mz, -1, 1),
        yaw: Number(m.yaw) || 0, pitch: clampNum(m.pitch, -1.45, 1.45),
        fire: !!m.fire, jump: !!m.jump, sprint: !!m.sprint, reload: !!m.reload
      });
    }
    if (m.t === 'skill') {
      if (humans.has(id)) sim.queueSkill(id);   // 按 E 放技能，由模拟循环按帧消费
    }
    if (m.t === 'grenade') {
      // 爆破手蓄力投掷：力度 + 出手瞬间朝向，落点与客户端预览一致
      if (humans.has(id)) sim.throwGrenadeHuman(id, m.power, m.yaw);
    }
    if (m.t === 'heal') {
      if (humans.has(id)) sim.healHuman(id);          // Q 打药（4 秒读条 +50）
    }
    if (m.t === 'weapon') {
      if (humans.has(id)) sim.switchWeaponHuman(id, m.idx | 0);   // 1~4 / 滚轮切枪
    }
    if (m.t === 'shield') {
      // 盾卫长按式举盾：on=1 按下开盾，on=0 松开收盾（短按自动转修盾）
      if (humans.has(id)) {
        if (m.on) sim.shieldPressHuman(id); else sim.shieldReleaseHuman(id);
      }
    }
  });

  ws.on('close', () => {
    if (!humans.has(id)) return;
    const h = humans.get(id);
    humans.delete(id);
    console.log(`[离开] ${h.name}，剩余真人 ${humans.size}`);
    if (sim) sim.removeByConn(id);          // 恢复成被顶掉的那个人机（原位）
    broadcast(rosterMsg());
  });

  ws.on('error', () => {});
});

function clampNum(v, a, b) {
  v = Number(v);
  if (!isFinite(v)) return 0;
  return v < a ? a : (v > b ? b : v);
}

// ---------------- 主循环 ----------------
const OVER_RESTART_MS = 6000;     // 一局打满 30 分后停 6 秒（结算），再自动开新局
let overAt = 0;

/** 换新一局，但把在线真人按原队/原职业放回去（不踢人、不用重连） */
function restartWithHumans(reason) {
  const keep = [...humans.entries()].map(([id, h]) => ({ id, ...h }));
  bootSim(reason || '上一局结束，开新局');
  for (const k of keep) {
    if (k.ws.readyState === 1) sim.addHuman(k.id, k.name, k.team, k.cls);
    else humans.delete(k.id);
  }
  broadcast(rosterMsg());
}

// 一个人玩、好一阵没人说话时，豆包主动搭一句（同一局 5 分钟最多一次，不刷屏）
setInterval(() => {
  const now = Date.now();
  if (humans.size !== 1) return;
  if (now - lastChatAt < 120000) return;
  if (now - lastIdleAt < 300000) return;
  lastIdleAt = now;
  const one = humans.values().next().value;
  const text = aiIdle({ name: one ? one.name : '', score: lastScore, humans: humans.size, now });
  if (text) {
    lastChatAt = now;
    broadcast({ t: 'chat', team: 'none', cls: 'ai', nm: '豆包', text });
  }
}, 5000);

setInterval(() => {
  if (!sim) return;
  const now = Date.now();
  let dt = (now - lastTick) / 1000;
  lastTick = now;
  if (dt > 0.25) dt = 1 / 30; // 长卡顿后不要一次性跳太远
  try {
    sim.tick(dt);
  } catch (e) {
    console.error('[模拟异常]', e.message);
    console.error(e.stack.split('\n').slice(1, 4).join('\n'));
    return;
  }
  // 打满 30 分：sim 会停在 'over'（所有实体冻结），这里负责结算 + 自动开新局，避免战场永久定格
  if (sim.gameResult) {
    if (!overAt) {
      overAt = now;
      saveMatch(sim.gameResult);
      console.log(`[结算] ${sim.gameResult.winner === 'blue' ? '蓝队' : '红队'}获胜 ${sim.snapshot().sc.b}:${sim.snapshot().sc.r}，${OVER_RESTART_MS / 1000} 秒后开新局`);
    } else if (now - overAt >= OVER_RESTART_MS) {
      overAt = 0;
      restartWithHumans('上一局结束，开新局');
    }
  } else {
    overAt = 0;
  }
  if (now - lastSnap >= SNAP_MS) {
    lastSnap = now;
    const snap = sim.snapshot();
    lastScore = snap.sc;                        // @豆包 回话时引用真实比分
    // 注意：不能用 {...snap} 展开，snap.t 会覆盖消息类型 t
    snapSeq++;                                  // 快照序号：客户端据此统计丢包
    const msg = { t: 'snap', q: snapSeq, simTime: snap.t, state: snap.st, sc: snap.sc,
                  ents: snap.ents, ev: snap.ev, players: humans.size,
                  dr: snap.dr, pr: snap.pr, ht: snap.ht };
    broadcast(msg);
  }
}, TICK_MS);

server.listen(PORT, () => {
  bootSim('开机');        // 无人时 10 个人机先对打
  console.log('');
  console.log('  3D 竞技场 · 服务端权威联机');
  console.log('  ─────────────────────────────');
  console.log('  本机地址 : http://localhost:' + PORT);
  console.log('  状态查询 : http://localhost:' + PORT + '/status');
  console.log('  逻辑频率 : 30Hz   快照 : 20Hz');
  console.log('  每队人数 : ' + TEAM_SIZE + '（空位由人机占，真人进来顶替人机）');
  console.log('');
  console.log('  公网分享：保持本窗口运行，另开一个窗口跑 start-tunnel.bat');
  console.log('');
});
