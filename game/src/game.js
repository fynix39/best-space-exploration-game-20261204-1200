// game.js — the Helios Drift simulation: ship physics with drift, fuel and
// hull as real decisions, scanning, contracts, stations and the autopilot
// that plays the game on its own (used for testing and for screenshots).
import { generateSector, allTargets, SECTOR_W, SECTOR_H } from './sector.js';
import { CONTRACTS, DISCOVERIES, contractForSite } from './contracts.js';
import { CrewLog } from './crewlog.js';
import { SHIPS, UPGRADES, shipStats } from './ships.js';
import { sfx } from './audio.js';
import { VIEW_W, VIEW_H, drawWorld, drawHUD, drawTitle, drawEnd, drawMapOverlay, drawUpgradeOverlay, drawPaused } from './render.js';

const TAU = Math.PI * 2;

export class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed || 'helios-drift-7';
    this.sector = generateSector(this.seed);
    this.targets = allTargets(this.sector);
    this.log = new CrewLog();
    this.mode = 'title';
    this.selectedShip = 0;
    this.upgrades = { engine: 0, plating: 0, scanner: 0, tanks: 0 };
    this.resetRun();
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false };
    this.particles = [];
    this.messages = [];
    this.time = 0;
    this.elapsed = 0;
    this.autopilot = false;
    this.autoSpeed = 1;
    this.mapOpen = false;
    this.upgradeOpen = false;
    this.nearStation = null;
    this.scan = null;
    this.navTarget = null;
    this.shotMode = null;
    this.cam = { x: this.ship.x, y: this.ship.y, trauma: 0 };
  }

  resetRun() {
    const st = shipStats(SHIPS[this.selectedShip].id, this.upgrades);
    this.stats = st;
    this.ship = { x: 420, y: 1500, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
    this.fuel = st.fuel;
    this.hull = st.hull;
    this.he3 = 0;
    this.he3Total = 0;
    this.artefacts = 0;
    this.credits = 40;
    this.creditsEarned = 0;
    this.scanned = new Set();
    this.contractsDone = new Set();
    this.currentContractIndex = 0;
    this.scan = null;
    this.navTarget = null;
    this.messages = [];
    this.particles = [];
    this.elapsed = 0;
    this.log = new CrewLog();
    this.log.add('control', 'Helios Control to survey vessel: sector 7-Gamma is yours. Ten contracts, twenty sites. Come home with the chart.');
    this.log.add('voss', 'This is Captain Voss. Crew of four, one ship, one unmapped sector. Let\u2019s see what the Drift has been hiding.');
  }

  targetById(id) { return this.targets.find((t) => t.id === id); }

  elapsedText() {
    const m = Math.floor(this.elapsed / 60), s = Math.floor(this.elapsed % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  say(text, color) {
    this.messages.push({ text, color: color || '#ffd27a', until: this.time + 5 });
    if (this.messages.length > 6) this.messages.shift();
  }

  // ---- contracts & scanning ----
  startScan(target) {
    if (this.scanned.has(target.id) || this.scan) return;
    this.scan = { target, progress: 0 };
    this.say(`Scanning ${target.name}… hold position.`, '#6ee7ff');
  }

  finishScan(target) {
    this.scanned.add(target.id);
    const d = DISCOVERIES[target.id];
    const cargo = this.stats.cargo;
    const gained = Math.round(d.he3 * cargo);
    this.he3 += gained;
    this.he3Total += gained;
    if (d.artefact) this.artefacts++;
    this.log.add('reyes', d.text);
    if (d.artefact) this.log.add('oracle', `Artefact secured at ${target.name}. It is warm to the touch, which should be impossible. Logged and stowed.`);
    this.say(`✓ ${target.name} charted — +${gained} He-3${d.artefact ? ' · ◆ Artefact recovered' : ''}`, '#8ff0c8');
    sfx.scanDone();
    this.burst(target.x, target.y, '#6ee7ff', 18);
    const c = contractForSite(target.id);
    if (c && c.sites.every((id) => this.scanned.has(id)) && !this.contractsDone.has(c.id)) {
      this.completeContract(c);
    }
  }

  completeContract(c) {
    this.contractsDone.add(c.id);
    this.credits += c.reward.credits;
    this.creditsEarned += c.reward.credits;
    // The completion line carries its speaker ("Sorren: ...") — log it
    // under the crew member who actually said it.
    const m = c.done.match(/^(Voss|Sorren|Reyes|ORACLE): "(.*)"$/);
    if (m) this.log.add(m[1].toLowerCase(), m[2]);
    else this.log.add('voss', c.done);
    this.say(`★ CONTRACT COMPLETE: ${c.title} — +¤${c.reward.credits}`, '#8ff0c8');
    sfx.contract();
    while (this.currentContractIndex < CONTRACTS.length && this.contractsDone.has(CONTRACTS[this.currentContractIndex].id)) {
      this.currentContractIndex++;
    }
    if (this.contractsDone.size >= CONTRACTS.length) {
      this.mode = 'end';
      this.won = true;
      this.log.add('voss', 'Final entry: the chart is complete. Twenty sites, ten contracts, one crew. Helios Control, the Drift is yours.');
      sfx.contract();
    }
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = 20 + Math.random() * 90;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 1.5 + Math.random() * 2.5, life: 0.7, max: 0.7, color });
    }
  }

  // ---- stations ----
  dockedStation() {
    for (const st of this.sector.stations) {
      if (Math.hypot(this.ship.x - st.x, this.ship.y - st.y) < 90) return st;
    }
    return null;
  }

  refuel() {
    if (!this.nearStation) return;
    const need = Math.ceil(this.stats.fuel - this.fuel);
    if (need <= 0) { this.say('Tanks already full.', '#9fb2c8'); return; }
    const cost = Math.ceil(need / 5);
    if (this.credits < cost) { this.say('Not enough credits to refuel.', '#ff5d73'); return; }
    this.credits -= cost; this.fuel = this.stats.fuel;
    this.say(`Refuelled — ¤${cost}. Tanks full.`, '#8ff0c8'); sfx.dock();
  }

  repair() {
    if (!this.nearStation) return;
    const need = Math.ceil(this.stats.hull - this.hull);
    if (need <= 0) { this.say('Hull already at full integrity.', '#9fb2c8'); return; }
    const cost = Math.ceil(need / 4);
    if (this.credits < cost) { this.say('Not enough credits for repairs.', '#ff5d73'); return; }
    this.credits -= cost; this.hull = this.stats.hull;
    this.say(`Hull repaired — ¤${cost}.`, '#8ff0c8'); sfx.dock();
  }

  sellHe3() {
    if (!this.nearStation) return;
    if (this.he3 <= 0) { this.say('No helium-3 to sell.', '#9fb2c8'); return; }
    const gain = this.he3 * 3;
    this.credits += gain; this.creditsEarned += gain;
    this.say(`Sold ${this.he3} He-3 for ¤${gain}.`, '#8ff0c8');
    this.he3 = 0; sfx.pickup();
  }

  buyUpgrade(i) {
    const u = UPGRADES[i];
    if (!u) return;
    const lv = this.upgrades[u.id] || 0;
    if (lv >= 3) return;
    const cost = u.costs[lv];
    if (this.credits < cost) { this.say(`Need ¤${cost} for ${u.name} Lv${lv + 1}.`, '#ff5d73'); return; }
    this.credits -= cost;
    this.upgrades[u.id] = lv + 1;
    this.stats = shipStats(SHIPS[this.selectedShip].id, this.upgrades);
    this.say(`${u.name} upgraded to Lv${lv + 1}.`, '#8ff0c8');
    sfx.pickup();
  }

  // ---- input ----
  onKey(code, down) {
    this.keys[code] = down;
    if (!down) return;
    if (this.mode === 'title') {
      if (code === 'Digit1') this.selectedShip = 0;
      if (code === 'Digit2') this.selectedShip = 1;
      if (code === 'Digit3') this.selectedShip = 2;
      if (code === 'Enter' || code === 'Space') this.launch();
      return;
    }
    if (this.mode === 'end') { if (code === 'KeyR') { this.mode = 'title'; this.resetRun(); } return; }
    if (code === 'KeyP') {
      if (this.upgradeOpen) { this.upgradeOpen = false; return; }
      this.mode = this.mode === 'paused' ? 'playing' : 'paused';
      return;
    }
    if (this.mode === 'paused') { if (code === 'KeyR') { this.mode = 'title'; this.resetRun(); } return; }
    if (this.mode !== 'playing') return;
    if (code === 'KeyM') this.mapOpen = !this.mapOpen;
    if (code === 'KeyB' && this.nearStation) { this.upgradeOpen = !this.upgradeOpen; sfx.click(); }
    if (this.upgradeOpen) {
      if (code === 'Digit1') this.buyUpgrade(0);
      if (code === 'Digit2') this.buyUpgrade(1);
      if (code === 'Digit3') this.buyUpgrade(2);
      if (code === 'Digit4') this.buyUpgrade(3);
      if (code === 'Escape') this.upgradeOpen = false;
      return;
    }
    if (this.mapOpen) { if (code === 'Escape') this.mapOpen = false; return; }
    if (code === 'KeyF') this.refuel();
    if (code === 'KeyR') this.repair();
    if (code === 'KeyH') this.sellHe3();
  }

  onClick(x, y) {
    const rect = this.canvas.getBoundingClientRect();
    const cx = (x - rect.left) * (VIEW_W / rect.width);
    const cy = (y - rect.top) * (VIEW_H / rect.height);
    if (this.mode === 'title') {
      // Ship cards.
      const cw = 300, gap = 24, total = cw * 3 + gap * 2;
      const x0 = (VIEW_W - total) / 2, y0 = 214;
      for (let i = 0; i < 3; i++) {
        const bx = x0 + i * (cw + gap);
        if (cx >= bx && cx <= bx + cw && cy >= y0 && cy <= y0 + 210) { this.selectedShip = i; sfx.click(); return; }
      }
      this.launch();
      return;
    }
    if (this.mode === 'end') { this.mode = 'title'; this.resetRun(); return; }
    if (this.mode !== 'playing' || this.mapOpen || this.upgradeOpen) {
      if (this.mapOpen) this.mapOpen = false;
      if (this.upgradeOpen) this.upgradeOpen = false;
      return;
    }
    // World click: pick the nearest target within 40px of the click, else set a move point.
    const wx = cx - VIEW_W / 2 + this.cam.x;
    const wy = cy - VIEW_H / 2 + this.cam.y;
    let best = null, bestD = 60;
    for (const t of this.targets) {
      const d = Math.hypot(wx - t.x, wy - t.y);
      if (d < bestD) { bestD = d; best = t; }
    }
    if (best) {
      this.navTarget = best;
      this.say(`Course set: ${best.name} (${Math.round(Math.hypot(best.x - this.ship.x, best.y - this.ship.y))}u).`, '#6ee7ff');
    } else {
      this.navTarget = { x: wx, y: wy, r: 0, name: 'Waypoint', id: null };
    }
  }

  launch() {
    this.resetRun();
    this.mode = 'playing';
    this.say('Helios Control: good hunting, Kestrel. First contract: First Light.', '#6ee7ff');
    sfx.dock();
  }

  // ---- autopilot: flies to the next uncharted contract site and scans it ----
  autopilotStep(dt) {
    if (this.mode === 'title') this.launch();
    if (this.mode !== 'playing') return;
    if (this.upgradeOpen || this.mapOpen) return;
    // Dock when low on fuel or hull.
    const station = this.dockedStation();
    if (station) {
      if (this.fuel < this.stats.fuel * 0.5) this.refuel();
      if (this.hull < this.stats.hull * 0.5) this.repair();
      if (this.he3 >= 20) this.sellHe3();
    }
    const cur = CONTRACTS[this.currentContractIndex];
    if (!cur) return;
    const nextId = cur.sites.find((id) => !this.scanned.has(id));
    if (!nextId) return;
    const target = this.targetById(nextId);
    // One goal at a time: the nearest station when fuel is low, else the
    // next site. (Steering at two goals at once cancels out and the ship
    // freezes — the two turns are equal and opposite.)
    const lowFuel = this.fuel <= this.stats.fuel * 0.25;
    const goal = lowFuel
      ? this.sector.stations.reduce((a, b) => (Math.hypot(a.x - this.ship.x, a.y - this.ship.y) < Math.hypot(b.x - this.ship.x, b.y - this.ship.y) ? a : b))
      : target;
    const d = Math.hypot(target.x - this.ship.x, target.y - this.ship.y);
    const range = this.stats.scanRange;
    if (!lowFuel && d < Math.max(60, target.r + 40) && d < range * 1.4) {
      // Hold still and scan.
      this.keys['Space'] = true;
      this.ship.vx *= 0.9; this.ship.vy *= 0.9;
      if (!this.scan && !this.scanned.has(target.id)) this.startScan(target);
      return;
    }
    this.keys['Space'] = false;
    const want = Math.atan2(goal.y - this.ship.y, goal.x - this.ship.x);
    let diff = want - this.ship.angle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    this.ship.angle += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff));
    this.keys['KeyW'] = Math.abs(diff) < 0.25 && this.fuel > 0;
  }

  // ---- per-frame update ----
  update(dt) {
    this.time += dt;
    // Screenshot states are frozen tableaux: the world twinkles, nothing moves.
    if (this.shotMode) return;
    if (this.mode !== 'playing') {
      if (this.mode === 'title' || this.mode === 'end') {
        // Slow cinematic drift behind the menus.
        this.cam.x += (this.ship.x - this.cam.x) * 0.02;
        this.cam.y += (this.ship.y - this.cam.y) * 0.02;
      }
      return;
    }
    this.elapsed += dt;
    if (this.autopilot) this.autopilotStep(dt);
    const s = this.ship;
    const st = this.stats;
    const turn = (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) - (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    s.angle -= turn * 3.4 * dt;
    const thrust = this.keys['KeyW'] || this.keys['ArrowUp'];
    const brake = this.keys['KeyS'] || this.keys['ArrowDown'];
    s.thrusting = false;
    if (thrust && this.fuel > 0) {
      s.vx += Math.cos(s.angle) * st.accel * dt;
      s.vy += Math.sin(s.angle) * st.accel * dt;
      this.fuel = Math.max(0, this.fuel - 5.5 * dt);
      s.thrusting = true;
      if (Math.random() < 0.5) {
        this.particles.push({ x: s.x - Math.cos(s.angle) * 14, y: s.y - Math.sin(s.angle) * 14, vx: -Math.cos(s.angle) * 40 + (Math.random() - 0.5) * 20, vy: -Math.sin(s.angle) * 40 + (Math.random() - 0.5) * 20, r: 2, life: 0.4, max: 0.4, color: '#ffb454' });
      }
    }
    if (brake) { s.vx *= Math.pow(0.12, dt); s.vy *= Math.pow(0.12, dt); }
    // Drag + speed cap (drift you can see, thrust you can feel).
    const sp = Math.hypot(s.vx, s.vy);
    const maxSp = st.speed;
    if (sp > maxSp) { s.vx *= maxSp / sp; s.vy *= maxSp / sp; }
    s.vx *= Math.pow(0.4, dt * 0.25);
    s.vy *= Math.pow(0.4, dt * 0.25);
    s.x = Math.max(30, Math.min(SECTOR_W - 30, s.x + s.vx * dt));
    s.y = Math.max(30, Math.min(SECTOR_H - 30, s.y + s.vy * dt));

    // Nav target arrival.
    if (this.navTarget) {
      const d = Math.hypot(this.navTarget.x - s.x, this.navTarget.y - s.y);
      if (d < 50) this.navTarget = null;
    }
    // Scanning: hold SPACE near an unscanned target inside scan range.
    const scanning = this.keys['Space'] || this.keys['KeyE'];
    if (scanning && !this.scan) {
      let best = null, bestD = Infinity;
      for (const t of this.targets) {
        if (this.scanned.has(t.id)) continue;
        const d = Math.hypot(t.x - s.x, t.y - s.y) - t.r;
        if (d < st.scanRange && d < bestD) { bestD = d; best = t; }
      }
      if (best) this.startScan(best);
    }
    if (this.scan) {
      const tg = this.scan.target;
      const d = Math.hypot(tg.x - s.x, tg.y - s.y) - tg.r;
      if (d > st.scanRange || !scanning) {
        this.scan = null;
      } else {
        this.scan.progress += dt * 0.45 * st.scanRate;
        this.fuel = Math.max(0, this.fuel - 1.5 * dt);
        if (Math.random() < 0.2) this.burst(tg.x, tg.y, '#6ee7ff', 1);
        if (this.scan.progress >= 1) { const done = this.scan.target; this.scan = null; this.finishScan(done); }
      }
    }
    // Radiation damage.
    for (const a of this.sector.anomalies) {
      if (Math.hypot(s.x - a.x, s.y - a.y) < a.r) {
        this.hull -= a.dps * dt;
        this.cam.trauma = Math.min(1, this.cam.trauma + 0.3 * dt);
        if (Math.random() < 0.1) sfx.alarm();
      }
    }
    // Asteroid bumps.
    for (const f of this.sector.fields) {
      if (Math.hypot(s.x - f.x, s.y - f.y) < f.r && Math.random() < 0.02) {
        this.hull -= 2;
        this.cam.trauma = Math.min(1, this.cam.trauma + 0.4);
        this.say('Hull strike — asteroid field!', '#ff5d73');
        sfx.alarm();
      }
    }
    if (this.hull <= 0) {
      this.hull = 0;
      this.mode = 'end';
      this.won = false;
      this.log.add('voss', 'Mayday. Hull breach, all hands to the pods. The chart survives, even if the ship does not.');
      this.say('SHIP LOST — the survey ends here.', '#ff5d73');
      return;
    }
    // Running dry is not a soft-lock: after 8 seconds adrift with empty
    // tanks, ORACLE calls a tug. The tow costs credits and a little pride.
    if (this.fuel <= 0) {
      this.dryTimer = (this.dryTimer || 0) + dt;
      if (this.dryTimer > 8) {
        this.dryTimer = 0;
        const st = this.sector.stations.reduce((a, b) => (Math.hypot(a.x - s.x, a.y - s.y) < Math.hypot(b.x - s.x, b.y - s.y) ? a : b));
        s.x = st.x + 120; s.y = st.y; s.vx = 0; s.vy = 0;
        this.fuel = 25;
        const fee = Math.min(this.credits, 50);
        this.credits -= fee;
        this.log.add('oracle', `Distress tow complete. A tug dragged us to ${st.name} for ¤${fee}. I have logged this under "lessons".`);
        this.say(`Towed to ${st.name} — ¤${fee}. Watch the fuel gauge.`, '#ff5d73');
        sfx.alarm();
      }
    } else this.dryTimer = 0;
    this.nearStation = this.dockedStation();
    if (this.nearStation && this.fuel < this.stats.fuel) this.fuel = Math.min(this.stats.fuel, this.fuel + 1.5 * dt);
    // Particles + messages.
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.messages = this.messages.filter((m) => m.until > this.time);
    this.cam.trauma = Math.max(0, this.cam.trauma - 1.1 * dt);
    // Camera follows the ship.
    const tx = s.x + s.vx * 0.35, ty = s.y + s.vy * 0.35;
    this.cam.x += (tx - this.cam.x) * Math.min(1, 4 * dt);
    this.cam.y += (ty - this.cam.y) * Math.min(1, 4 * dt);
  }

  // ---- demo states: real game states, built by the game's own functions,
  // so screenshots are genuine renders of the code, not mock-ups. ----
  applyShot(shot) {
    this.shotMode = shot;
    if (shot === 'start') {
      this.mode = 'title';
      this.selectedShip = 0;
      this.ship.x = 2100; this.ship.y = 1500;
      this.cam.x = 2100; this.cam.y = 1500;
      return;
    }
    if (shot === 'play') {
      this.selectedShip = 2; // Argus, the science hull
      this.launch();
      // Complete contracts 1-7 through the real completion path, then park
      // beside Mirr — the next contract's first site — mid-scan.
      for (const cid of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']) {
        const c = CONTRACTS.find((x) => x.id === cid);
        for (const sid of c.sites) {
          if (!this.scanned.has(sid)) this.finishScan(this.targetById(sid));
        }
      }
      const mirr = this.targetById('mirr');
      this.ship.x = mirr.x - mirr.r - 120;
      this.ship.y = mirr.y + 40;
      this.ship.angle = 0.3;
      this.cam.x = this.ship.x + 60; this.cam.y = this.ship.y;
      this.fuel = 62; this.hull = 78;
      this.credits = 920;
      this.navTarget = mirr;
      this.scan = { target: mirr, progress: 0.62 };
      this.keys['Space'] = true;
      this.say('Scanning Mirr… hold position.', '#6ee7ff');
      return;
    }
    if (shot === 'map') {
      this.applyShot('play');
      this.scan = null;
      this.keys['Space'] = false;
      this.mapOpen = true;
      return;
    }
    if (shot === 'end') {
      this.selectedShip = 0;
      this.launch();
      for (const c of CONTRACTS) {
        for (const sid of c.sites) {
          if (!this.scanned.has(sid)) this.finishScan(this.targetById(sid));
        }
      }
      this.he3 = 48;
      this.credits = 1240;
      this.elapsed = 34 * 60 + 12;
      this.ship.x = 2100; this.ship.y = 1500;
      this.cam.x = 2100; this.cam.y = 1500;
      return;
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (this.mode === 'title') drawTitle(ctx, this);
    else if (this.mode === 'end') drawEnd(ctx, this);
    else {
      drawWorld(ctx, this);
      drawHUD(ctx, this);
      if (this.mapOpen) drawMapOverlay(ctx, this);
      if (this.upgradeOpen) drawUpgradeOverlay(ctx, this);
      if (this.mode === 'paused') drawPaused(ctx);
    }
  }
}
