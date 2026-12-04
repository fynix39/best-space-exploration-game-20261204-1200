// render.js — every pixel the game draws. Canvas 2D only, no assets: the
// nebulae, planets, ship and panels are all drawn from code, so the game
// loads nothing over the network and looks the same on every machine.
import { SECTOR_W, SECTOR_H } from './sector.js';
import { CONTRACTS } from './contracts.js';
import { CREW } from './crewlog.js';
import { SHIPS, UPGRADES } from './ships.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const FONT = "'Segoe UI', system-ui, sans-serif";
const MONO = "'Cascadia Code', 'Courier New', monospace";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(6, 14, 28, ${alpha ?? 0.82})`;
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.28)';
  ctx.lineWidth = 1; ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    rr(ctx, x, y, Math.max(4, w * Math.min(1, frac)), h, 3); ctx.fill();
  }
}

// Deterministic pseudo-random from one number (planet bands, rock fields).
function prand(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

export function drawWorld(ctx, g) {
  const t = g.time;
  const cam = g.cam;
  const shakeX = cam.trauma * cam.trauma * 10 * Math.sin(t * 47);
  const shakeY = cam.trauma * cam.trauma * 10 * Math.cos(t * 39);
  const ox = -cam.x + VIEW_W / 2 + shakeX;
  const oy = -cam.y + VIEW_H / 2 + shakeY;
  ctx.save();
  ctx.translate(ox, oy);

  // Deep-space gradient backdrop.
  const bg = ctx.createRadialGradient(cam.x, cam.y, 100, cam.x, cam.y, 1400);
  bg.addColorStop(0, '#0a1230'); bg.addColorStop(1, '#04060f');
  ctx.fillStyle = bg;
  ctx.fillRect(cam.x - VIEW_W / 2 - 20, cam.y - VIEW_H / 2 - 20, VIEW_W + 40, VIEW_H + 40);

  // Nebulae.
  for (const n of g.sector.nebulae) {
    const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    grad.addColorStop(0, `hsla(${n.hue}, 70%, 45%, ${n.a})`);
    grad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
  }
  // Stars with a slow twinkle.
  for (const s of g.sector.stars) {
    const a = 0.45 + 0.4 * Math.sin(t * 1.4 + s.tw);
    ctx.fillStyle = s.warm ? `rgba(255, 224, 178, ${a})` : `rgba(214, 235, 255, ${a})`;
    ctx.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
  }
  // Sector border.
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.25)';
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(20, 20, SECTOR_W - 40, SECTOR_H - 40);
  ctx.setLineDash([]);

  // Radiation anomalies.
  for (const a of g.sector.anomalies) {
    const pulse = 0.10 + 0.05 * Math.sin(t * 2 + a.x);
    const grad = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r);
    grad.addColorStop(0, `rgba(255, 80, 120, ${pulse})`);
    grad.addColorStop(1, 'rgba(255, 80, 120, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 110, 140, 0.35)';
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 150, 170, 0.8)';
    ctx.font = `11px ${MONO}`; ctx.textAlign = 'center';
    ctx.fillText('RADIATION', a.x, a.y - a.r - 8);
  }
  // Asteroid fields.
  for (const f of g.sector.fields) {
    for (let i = 0; i < f.rocks; i++) {
      const a = prand(f.x + i * 7.3) * Math.PI * 2;
      const d = prand(f.y + i * 3.1) * f.r;
      const rx = f.x + Math.cos(a) * d, ry = f.y + Math.sin(a) * d;
      const r = 4 + prand(i * 13.7) * 9;
      ctx.fillStyle = '#6b6560';
      ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a837c';
      ctx.beginPath(); ctx.arc(rx - r * 0.25, ry - r * 0.25, r * 0.45, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Stations.
  for (const st of g.sector.stations) {
    ctx.save(); ctx.translate(st.x, st.y);
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2;
    ctx.strokeRect(-26, -26, 52, 52);
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = `bold 12px ${MONO}`; ctx.textAlign = 'center';
    ctx.fillText(st.name.toUpperCase(), 0, -40);
    ctx.font = `10px ${MONO}`; ctx.fillStyle = 'rgba(255, 210, 122, 0.75)';
    ctx.fillText('REFUEL · REPAIR · REFIT', 0, 48);
    ctx.restore();
  }
  // Planets.
  for (const p of g.sector.planets) {
    ctx.save(); ctx.translate(p.x, p.y);
    const glow = ctx.createRadialGradient(0, 0, p.r * 0.6, 0, 0, p.r * 1.7);
    glow.addColorStop(0, p.c1 + '33'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, p.r * 1.7, 0, Math.PI * 2); ctx.fill();
    if (p.ring) {
      ctx.strokeStyle = 'rgba(230, 210, 170, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.8, p.r * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(230, 210, 170, 0.25)';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.ellipse(0, 0, p.r * 2.1, p.r * 0.5, -0.35, 0, Math.PI * 2); ctx.stroke();
    }
    const grad = ctx.createRadialGradient(-p.r * 0.35, -p.r * 0.35, p.r * 0.1, 0, 0, p.r);
    grad.addColorStop(0, p.c1); grad.addColorStop(1, p.c2);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
    // Bands, deterministic per planet.
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.clip();
    for (let b = 0; b < 4; b++) {
      const by = -p.r + (b + 0.5) * (p.r * 2 / 4) + (prand(p.bandSeed + b) - 0.5) * 14;
      ctx.fillStyle = `rgba(255,255,255,${0.05 + prand(p.bandSeed + b * 3) * 0.08})`;
      ctx.fillRect(-p.r, by, p.r * 2, 6 + prand(p.bandSeed + b * 5) * 10);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.arc(p.r * 0.3, p.r * 0.3, p.r * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const scanned = g.scanned.has(p.id);
    ctx.fillStyle = scanned ? '#8ff0c8' : '#eaf6ff';
    ctx.font = `bold ${scanned ? 13 : 14}px ${MONO}`; ctx.textAlign = 'center';
    ctx.fillText((scanned ? '✓ ' : '') + p.name.toUpperCase(), 0, -p.r - 12);
    ctx.font = `10px ${MONO}`; ctx.fillStyle = 'rgba(200, 220, 240, 0.7)';
    ctx.fillText(p.kind, 0, -p.r + 2 > -p.r - 12 ? -p.r + 16 : -p.r - 12);
    ctx.restore();
  }
  // Deep-space sites.
  for (const s of g.sector.sites) {
    const scanned = g.scanned.has(s.id);
    const pulse = 1 + 0.12 * Math.sin(t * 3 + s.x);
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.strokeStyle = scanned ? '#8ff0c8' : '#ffd27a';
    ctx.lineWidth = 2;
    ctx.rotate(Math.PI / 4);
    const r = 13 * pulse;
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = scanned ? '#8ff0c8' : '#ffd27a';
    ctx.font = `bold 11px ${MONO}`; ctx.textAlign = 'center';
    ctx.fillText((scanned ? '✓ ' : '◆ ') + s.name.toUpperCase(), s.x, s.y - 24);
    ctx.font = `10px ${MONO}`; ctx.fillStyle = 'rgba(200, 220, 240, 0.7)';
    ctx.fillText(s.kind, s.x, s.y + 28);
  }
  // Nav target line.
  if (g.navTarget) {
    ctx.strokeStyle = 'rgba(110, 231, 255, 0.5)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(g.ship.x, g.ship.y); ctx.lineTo(g.navTarget.x, g.navTarget.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#6ee7ff';
    ctx.beginPath(); ctx.arc(g.navTarget.x, g.navTarget.y, 18 + 4 * Math.sin(t * 4), 0, Math.PI * 2); ctx.stroke();
  }
  // Scan ring on the active target.
  if (g.scan && g.scan.target) {
    const tg = g.scan.target;
    const p = g.scan.progress;
    ctx.strokeStyle = '#6ee7ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r + 26 + 10 * Math.sin(t * 5), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 231, 255, 0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r + 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#6ee7ff';
    ctx.font = `bold 13px ${MONO}`; ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${Math.floor(p * 100)}%`, tg.x, tg.y - tg.r - 34);
  }
  drawShip(ctx, g);
  // Particles (engine trail, scan sparks, damage).
  for (const pt of g.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawShip(ctx, g) {
  const s = g.ship;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle + Math.PI / 2);
  // Engine flame when thrusting.
  if (s.thrusting && g.fuel > 0) {
    const fl = 16 + Math.random() * 12;
    const grad = ctx.createLinearGradient(0, 10, 0, 10 + fl);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    grad.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(0, 10 + fl); ctx.lineTo(6, 10); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = g.stats.color;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(12, 10); ctx.lineTo(5, 6); ctx.lineTo(0, 10); ctx.lineTo(-5, 6); ctx.lineTo(-12, 10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = g.stats.nose;
  ctx.beginPath(); ctx.arc(0, -6, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Ship label + scan range ring (faint).
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.12)';
  ctx.beginPath(); ctx.arc(s.x, s.y, g.stats.scanRange, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(234, 246, 255, 0.9)';
  ctx.font = `bold 11px ${MONO}`; ctx.textAlign = 'center';
  ctx.fillText(g.stats.name + ' · ' + g.stats.role.toUpperCase(), s.x, s.y + 30);
}

export function drawHUD(ctx, g) {
  // Top bar.
  panel(ctx, 0, 0, VIEW_W, 46, 0.9);
  ctx.fillStyle = '#6ee7ff';
  ctx.font = `bold 18px ${MONO}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('HELIOS DRIFT', 14, 24);
  ctx.fillStyle = 'rgba(160, 190, 220, 0.8)';
  ctx.font = `11px ${MONO}`;
  ctx.fillText('SURVEY VESSEL · SECTOR 7-GAMMA', 178, 25);
  // Fuel + hull bars.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf6ff'; ctx.font = `bold 11px ${MONO}`;
  ctx.fillText('FUEL', 400, 18);
  bar(ctx, 440, 11, 130, 12, g.fuel / g.stats.fuel, g.fuel < g.stats.fuel * 0.25 ? '#ff5d73' : '#ffb454');
  ctx.fillText(`${Math.ceil(g.fuel)}/${g.stats.fuel}`, 576, 18);
  ctx.fillText('HULL', 640, 18);
  bar(ctx, 680, 11, 130, 12, g.hull / g.stats.hull, g.hull < g.stats.hull * 0.3 ? '#ff5d73' : '#8ff0c8');
  ctx.fillText(`${Math.ceil(g.hull)}/${g.stats.hull}`, 816, 18);
  // Resource figures.
  ctx.fillStyle = '#ffd27a'; ctx.font = `bold 13px ${MONO}`;
  ctx.fillText(`⬢ He-3 ${g.he3}`, 900, 18);
  ctx.fillStyle = '#c792ff';
  ctx.fillText(`◆ Artefacts ${g.artefacts}`, 900, 35);
  ctx.fillStyle = '#8ff0c8';
  ctx.fillText(`¤ ${g.credits} cr`, 1060, 18);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`Contracts ${g.contractsDone.size}/10`, 1060, 35);
  ctx.textBaseline = 'alphabetic';

  // Left: contracts panel.
  panel(ctx, 12, 58, 236, 300);
  ctx.fillStyle = '#6ee7ff'; ctx.font = `bold 12px ${MONO}`; ctx.textAlign = 'left';
  ctx.fillText('SURVEY CONTRACTS', 24, 80);
  let y = 102;
  CONTRACTS.forEach((c, i) => {
    const done = g.contractsDone.has(c.id);
    const active = !done && i === g.currentContractIndex;
    ctx.fillStyle = done ? '#8ff0c8' : active ? '#ffd27a' : 'rgba(180, 200, 220, 0.65)';
    ctx.font = `${active ? 'bold ' : ''}12px ${MONO}`;
    ctx.fillText(`${done ? '✓' : active ? '►' : '·'} ${i + 1}. ${c.title}`, 24, y);
    if (active) {
      ctx.fillStyle = 'rgba(180, 200, 220, 0.85)';
      ctx.font = `10px ${MONO}`;
      const sites = c.sites.map((id) => g.targetById(id).name).join(' + ');
      ctx.fillText('   ' + sites, 24, y + 14);
    }
    y += active ? 30 : 20;
  });
  // Active contract brief.
  const cur = CONTRACTS[g.currentContractIndex];
  if (cur) {
    ctx.fillStyle = 'rgba(255, 210, 122, 0.9)';
    ctx.font = `11px ${MONO}`;
    wrapText(ctx, '“' + cur.brief + '”', 24, y + 6, 212, 13);
  }

  // Right: crew log panel.
  panel(ctx, VIEW_W - 248, 58, 236, 300);
  ctx.fillStyle = '#6ee7ff'; ctx.font = `bold 12px ${MONO}`;
  ctx.fillText("SHIP'S LOG", VIEW_W - 236, 80);
  const entries = g.log.latest(5);
  let ly = 100;
  for (const e of entries) {
    const crew = CREW[e.author] || CREW.control;
    ctx.fillStyle = crew.color; ctx.font = `bold 10px ${MONO}`;
    ctx.fillText(`${e.stamp} — ${crew.name}`, VIEW_W - 236, ly);
    ctx.fillStyle = 'rgba(225, 238, 250, 0.92)'; ctx.font = `11px ${FONT}`;
    ly = wrapText(ctx, e.text, VIEW_W - 236, ly + 13, 212, 14) + 8;
  }

  // Minimap (bottom-right).
  const mw = 236, mh = 132, mx = VIEW_W - 248, my = VIEW_H - 148;
  panel(ctx, mx, my, mw, mh);
  ctx.fillStyle = '#6ee7ff'; ctx.font = `bold 11px ${MONO}`;
  ctx.fillText('SECTOR MAP', mx + 12, my + 16);
  const sx = mw / SECTOR_W, sy = mh / SECTOR_H;
  ctx.save();
  ctx.beginPath(); ctx.rect(mx + 6, my + 22, mw - 12, mh - 28); ctx.clip();
  for (const p of g.sector.planets) {
    ctx.fillStyle = g.scanned.has(p.id) ? '#8ff0c8' : p.c1;
    ctx.beginPath(); ctx.arc(mx + 6 + p.x * sx, my + 22 + p.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of g.sector.sites) {
    ctx.fillStyle = g.scanned.has(s.id) ? '#8ff0c8' : '#ffd27a';
    ctx.fillRect(mx + 6 + s.x * sx - 2, my + 22 + s.y * sy - 2, 4, 4);
  }
  for (const st of g.sector.stations) {
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(mx + 6 + st.x * sx - 3, my + 22 + st.y * sy - 3, 6, 6);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + 6 + g.ship.x * sx, my + 22 + g.ship.y * sy, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.strokeRect(mx + 6 + (g.cam.x - VIEW_W / 2) * sx, my + 22 + (g.cam.y - VIEW_H / 2) * sy, VIEW_W * sx, VIEW_H * sy);
  ctx.restore();

  // Bottom hint bar + messages.
  ctx.fillStyle = 'rgba(160, 190, 220, 0.85)';
  ctx.font = `11px ${MONO}`; ctx.textAlign = 'left';
  ctx.fillText('W/S thrust · A/D turn · SPACE scan · CLICK set course · M map · P pause · B refit (at station)', 14, VIEW_H - 12);
  let my2 = VIEW_H - 34;
  for (const m of g.messages.slice(-3)) {
    ctx.fillStyle = m.color || '#ffd27a';
    ctx.font = `bold 12px ${MONO}`;
    ctx.fillText(m.text, 14, my2);
    my2 -= 18;
  }
  if (g.nearStation) {
    ctx.fillStyle = '#ffd27a'; ctx.font = `bold 13px ${MONO}`; ctx.textAlign = 'center';
    ctx.fillText(`DOCKED AT ${g.nearStation.name.toUpperCase()} — F refuel · R repair · B refit · H sell He-3`, VIEW_W / 2, VIEW_H - 34);
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y); y += lh; line = w;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

export function drawTitle(ctx, g) {
  drawWorld(ctx, g);
  ctx.fillStyle = 'rgba(3, 6, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6ee7ff';
  ctx.font = `bold 64px ${MONO}`;
  ctx.fillText('HELIOS DRIFT', VIEW_W / 2, 118);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `22px ${FONT}`;
  ctx.fillText('A survey expedition to the unmapped sector 7-Gamma', VIEW_W / 2, 152);
  ctx.fillStyle = 'rgba(200, 220, 240, 0.85)';
  ctx.font = `14px ${MONO}`;
  ctx.fillText('10 CONTRACTS · 20 SITES · 3 SHIPS · ONE SECTOR TO MAP', VIEW_W / 2, 182);

  // Ship select cards.
  const cw = 300, gap = 24, total = cw * 3 + gap * 2;
  const x0 = (VIEW_W - total) / 2, y0 = 214;
  SHIPS.forEach((s, i) => {
    const x = x0 + i * (cw + gap);
    const sel = g.selectedShip === i;
    ctx.fillStyle = sel ? 'rgba(110, 231, 255, 0.16)' : 'rgba(6, 14, 28, 0.85)';
    rr(ctx, x, y0, cw, 210, 10); ctx.fill();
    ctx.strokeStyle = sel ? s.color : 'rgba(110, 231, 255, 0.3)';
    ctx.lineWidth = sel ? 2.5 : 1; ctx.stroke();
    // Mini ship silhouette.
    ctx.save(); ctx.translate(x + cw / 2, y0 + 52); ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(14, 12); ctx.lineTo(0, 6); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = s.color; ctx.font = `bold 20px ${MONO}`;
    ctx.fillText(s.name, x + cw / 2, y0 + 108);
    ctx.fillStyle = '#eaf6ff'; ctx.font = `13px ${MONO}`;
    ctx.fillText(s.role.toUpperCase(), x + cw / 2, y0 + 130);
    ctx.fillStyle = 'rgba(200, 220, 240, 0.85)'; ctx.font = `12px ${FONT}`;
    wrapText(ctx, s.blurb, x + 16, y0 + 152, cw - 32, 15);
    ctx.fillStyle = sel ? '#8ff0c8' : 'rgba(180, 200, 220, 0.7)';
    ctx.font = `bold 11px ${MONO}`;
    ctx.fillText(sel ? '✓ SELECTED — press 1/2/3 or click' : 'press ' + (i + 1) + ' to select', x + cw / 2, y0 + 198);
  });
  ctx.fillStyle = '#ffd27a'; ctx.font = `bold 20px ${MONO}`;
  ctx.fillText('CLICK LAUNCH — OR PRESS ENTER', VIEW_W / 2, 480);
  ctx.fillStyle = 'rgba(200, 220, 240, 0.9)'; ctx.font = `13px ${FONT}`;
  ctx.fillText('Fly with W A S D · scan sites with SPACE · dock at stations to refuel, repair and refit', VIEW_W / 2, 510);
  ctx.fillText('Crew: Capt. Mara Voss · ORACLE · Eng. Ilya Sorren · Dr. Anouk Reyes', VIEW_W / 2, 534);
  ctx.fillStyle = 'rgba(160, 190, 220, 0.75)'; ctx.font = `12px ${MONO}`;
  ctx.fillText('Every discovery is written into the ship\u2019s log. Map all twenty sites to finish the chart.', VIEW_W / 2, 566);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, g) {
  drawWorld(ctx, g);
  ctx.fillStyle = 'rgba(3, 6, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  if (g.won) {
    ctx.fillStyle = '#8ff0c8';
    ctx.font = `bold 52px ${MONO}`;
    ctx.fillText('SECTOR SURVEYED', VIEW_W / 2, 130);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = `20px ${FONT}`;
    ctx.fillText('All ten contracts complete. Twenty sites charted. The Drift is mapped.', VIEW_W / 2, 166);
  } else {
    ctx.fillStyle = '#ff5d73';
    ctx.font = `bold 52px ${MONO}`;
    ctx.fillText('SHIP LOST', VIEW_W / 2, 130);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = `20px ${FONT}`;
    ctx.fillText('The hull gave out. The chart survives — another crew will finish it.', VIEW_W / 2, 166);
  }
  panel(ctx, VIEW_W / 2 - 260, 200, 520, 240);
  ctx.fillStyle = '#6ee7ff'; ctx.font = `bold 14px ${MONO}`;
  ctx.fillText('EXPEDITION REPORT', VIEW_W / 2, 232);
  const rows = [
    ['Sites charted', g.scanned.size + ' / 20'],
    ['Contracts completed', g.contractsDone.size + ' / 10'],
    ['Helium-3 gathered', String(g.he3Total)],
    ['Artefacts recovered', String(g.artefacts)],
    ['Credits earned', '¤ ' + g.creditsEarned],
    ['Hull remaining', Math.ceil(g.hull) + ' / ' + g.stats.hull],
    ['Time in sector', g.elapsedText()],
  ];
  let y = 264;
  ctx.font = `14px ${MONO}`;
  for (const [k, v] of rows) {
    ctx.fillStyle = 'rgba(200, 220, 240, 0.85)'; ctx.textAlign = 'left';
    ctx.fillText(k, VIEW_W / 2 - 230, y);
    ctx.fillStyle = '#ffd27a'; ctx.textAlign = 'right';
    ctx.fillText(v, VIEW_W / 2 + 230, y);
    ctx.textAlign = 'center';
    y += 24;
  }
  ctx.fillStyle = '#eaf6ff'; ctx.font = `15px ${FONT}`;
  ctx.fillText('“Ten contracts. Twenty marks. One sector, mapped, by us.” — Capt. Mara Voss', VIEW_W / 2, 486);
  ctx.fillStyle = 'rgba(200, 220, 240, 0.85)'; ctx.font = `13px ${MONO}`;
  ctx.fillText('Press R to fly the sector again', VIEW_W / 2, 520);
  ctx.textAlign = 'left';
}

export function drawMapOverlay(ctx, g) {
  ctx.fillStyle = 'rgba(3, 6, 15, 0.94)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6ee7ff'; ctx.font = `bold 26px ${MONO}`;
  ctx.fillText('SECTOR 7-GAMMA — FULL CHART', VIEW_W / 2, 52);
  const mx = 140, my = 90, mw = 1000, mh = 540;
  const sx = mw / SECTOR_W, sy = mh / SECTOR_H;
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.4)';
  ctx.strokeRect(mx, my, mw, mh);
  for (const p of g.sector.planets) {
    ctx.fillStyle = p.c1;
    ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, Math.max(6, p.r * 0.22), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = g.scanned.has(p.id) ? '#8ff0c8' : '#eaf6ff';
    ctx.font = `bold 12px ${MONO}`;
    ctx.fillText(p.name.toUpperCase(), mx + p.x * sx, my + p.y * sy - 14);
  }
  for (const s of g.sector.sites) {
    ctx.fillStyle = g.scanned.has(s.id) ? '#8ff0c8' : '#ffd27a';
    ctx.font = `13px ${MONO}`;
    ctx.fillText('◆ ' + s.name, mx + s.x * sx, my + s.y * sy);
  }
  for (const st of g.sector.stations) {
    ctx.fillStyle = '#ffd27a'; ctx.font = `bold 12px ${MONO}`;
    ctx.fillText('▣ ' + st.name.toUpperCase(), mx + st.x * sx, my + st.y * sy - 14);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + g.ship.x * sx, my + g.ship.y * sy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.font = `bold 12px ${MONO}`;
  ctx.fillText('YOU', mx + g.ship.x * sx, my + g.ship.y * sy + 18);
  ctx.fillStyle = 'rgba(200, 220, 240, 0.85)'; ctx.font = `13px ${MONO}`;
  ctx.fillText('Green = charted · Gold = uncharted · Press M or click to close', VIEW_W / 2, 668);
  ctx.textAlign = 'left';
}

export function drawUpgradeOverlay(ctx, g) {
  ctx.fillStyle = 'rgba(3, 6, 15, 0.8)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a'; ctx.font = `bold 28px ${MONO}`;
  ctx.fillText('REFIT BAY — ' + (g.nearStation ? g.nearStation.name.toUpperCase() : 'STATION'), VIEW_W / 2, 90);
  ctx.fillStyle = '#8ff0c8'; ctx.font = `bold 16px ${MONO}`;
  ctx.fillText('Credits: ¤ ' + g.credits + '   ·   He-3: ' + g.he3 + ' (H to sell, 1 He-3 = 3 cr)', VIEW_W / 2, 122);
  const cw = 240, gap = 20, total = cw * 4 + gap * 3;
  const x0 = (VIEW_W - total) / 2, y0 = 160;
  UPGRADES.forEach((u, i) => {
    const lv = g.upgrades[u.id] || 0;
    const x = x0 + i * (cw + gap);
    panel(ctx, x, y0, cw, 260);
    ctx.fillStyle = '#6ee7ff'; ctx.font = `bold 15px ${MONO}`;
    ctx.fillText(u.name.toUpperCase(), x + cw / 2, y0 + 34);
    ctx.fillStyle = 'rgba(200, 220, 240, 0.9)'; ctx.font = `12px ${FONT}`;
    wrapText(ctx, u.desc, x + 16, y0 + 58, cw - 32, 15);
    ctx.fillStyle = '#ffd27a'; ctx.font = `bold 13px ${MONO}`;
    for (let l = 0; l < 3; l++) {
      ctx.fillText(l < lv ? '●' : '○', x + cw / 2 - 24 + l * 24, y0 + 120);
    }
    if (lv < 3) {
      const cost = u.costs[lv];
      const afford = g.credits >= cost;
      ctx.fillStyle = afford ? '#8ff0c8' : '#ff5d73';
      ctx.font = `bold 14px ${MONO}`;
      ctx.fillText('LV ' + (lv + 1) + ' — ¤ ' + cost, x + cw / 2, y0 + 160);
      ctx.fillStyle = 'rgba(200, 220, 240, 0.8)'; ctx.font = `12px ${MONO}`;
      ctx.fillText('press ' + (i + 1) + ' to buy', x + cw / 2, y0 + 184);
    } else {
      ctx.fillStyle = '#8ff0c8'; ctx.font = `bold 14px ${MONO}`;
      ctx.fillText('MAXED', x + cw / 2, y0 + 160);
    }
  });
  ctx.fillStyle = 'rgba(200, 220, 240, 0.85)'; ctx.font = `13px ${MONO}`;
  ctx.fillText('Press B or ESC to return to the sector', VIEW_W / 2, 480);
  ctx.textAlign = 'left';
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 15, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf6ff'; ctx.font = `bold 40px ${MONO}`;
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Press P to resume · R to restart the expedition', VIEW_W / 2, VIEW_H / 2 + 26);
  ctx.textAlign = 'left';
}
