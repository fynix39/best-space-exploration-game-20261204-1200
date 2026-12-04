// sector.js — builds the Helios Drift sector from a seed: one fixed layout
// of planets, deep-space sites, stations, anomalies and asteroid fields.
// Generation is pure data (no drawing here) so it can be tested on its own.
import { makeRng } from './rng.js';

export const SECTOR_W = 4200;
export const SECTOR_H = 3000;

// Twelve named worlds, each with its own palette and survey site.
export const PLANETS = [
  { id: 'ashkar',  name: 'Ashkar',  kind: 'Volcanic world',  c1: '#ff7a3c', c2: '#3a0d02', ring: false },
  { id: 'thale',   name: 'Thale',   kind: 'Ocean world',     c1: '#3fa9ff', c2: '#06283f', ring: false },
  { id: 'mirr',    name: 'Mirr',    kind: 'Crystal desert',  c1: '#e8b7ff', c2: '#3d1a4d', ring: false },
  { id: 'voss9',   name: 'Voss-9',  kind: 'Ringed gas giant',c1: '#ffc46b', c2: '#5a3a12', ring: true  },
  { id: 'keth',    name: 'Keth',    kind: 'Jungle world',    c1: '#7ee081', c2: '#0d3312', ring: false },
  { id: 'nyx',     name: 'Nyx',     kind: 'Tidally locked',  c1: '#8d9bb5', c2: '#0a0a14', ring: false },
  { id: 'solm',    name: 'Solm',    kind: 'Barren rock',     c1: '#b9b3a8', c2: '#2b2b26', ring: false },
  { id: 'iridia',  name: 'Iridia',  kind: 'Storm world',     c1: '#ff9de2', c2: '#471233', ring: false },
  { id: 'pel',     name: 'Pel',     kind: 'Ice moon',        c1: '#cfe9ff', c2: '#1c3a52', ring: false },
  { id: 'ostra',   name: 'Ostra',   kind: 'Ruined world',    c1: '#9fb27a', c2: '#232a18', ring: false },
  { id: 'halcyon', name: 'Halcyon', kind: 'Garden world',    c1: '#8ff0c8', c2: '#0a2e22', ring: false },
  { id: 'durr',    name: 'Durr',    kind: 'Metallic world',  c1: '#d8d3c8', c2: '#33302a', ring: true  },
];

// Eight deep-space sites that are not on any planet.
export const DEEP_SITES = [
  { id: 'wreck-meridian', name: 'Wreck of the Meridian', kind: 'Derelict freighter' },
  { id: 'probe-ls44',     name: 'Probe LS-44',           kind: 'Lost survey probe' },
  { id: 'veil-nebula',    name: 'Veil Nebula',           kind: 'Ionised nebula' },
  { id: 'hollow-signal',  name: 'The Hollow Signal',     kind: 'Unidentified beacon' },
  { id: 'derelict-ring',  name: 'Derelict Ring',         kind: 'Abandoned habitat ring' },
  { id: 'ancient-beacon', name: 'Ancient Beacon',        kind: 'Precursor relay' },
  { id: 'comet-ikh',      name: "Comet Ikh'ra",          kind: 'Long-period comet' },
  { id: 'storm-eye',      name: 'Storm Eye',             kind: 'Persistent cyclone' },
];

export function generateSector(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 320; i++) {
    stars.push({ x: rng.range(0, SECTOR_W), y: rng.range(0, SECTOR_H), r: rng.range(0.6, 2.2), tw: rng.range(0, Math.PI * 2), warm: rng.chance(0.25) });
  }
  const nebulae = [];
  const hues = [222, 280, 190, 320, 20];
  for (let i = 0; i < 5; i++) {
    nebulae.push({ x: rng.range(300, SECTOR_W - 300), y: rng.range(300, SECTOR_H - 300), r: rng.range(420, 760), hue: hues[i], a: rng.range(0.05, 0.09) });
  }

  // Planets on a loose grid so no two overlap and every one is reachable.
  const planets = [];
  const cells = [];
  for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 3; gy++) cells.push([gx, gy]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  PLANETS.forEach((def, i) => {
    const [gx, gy] = cells[i];
    const x = 320 + gx * 1050 + rng.range(-180, 180);
    const y = 320 + gy * 950 + rng.range(-160, 160);
    planets.push({ ...def, x, y, r: rng.range(46, 92), spin: rng.range(-0.02, 0.02), bandSeed: rng.int(0, 99999) });
  });

  // Deep-space sites placed away from planets and stations.
  const sites = [];
  const taken = [...planets.map((p) => ({ x: p.x, y: p.y, r: p.r + 260 }))];
  DEEP_SITES.forEach((def) => {
    let x = 0, y = 0, ok = false, tries = 0;
    while (!ok && tries++ < 200) {
      x = rng.range(260, SECTOR_W - 260); y = rng.range(260, SECTOR_H - 260);
      ok = taken.every((t) => Math.hypot(x - t.x, y - t.y) > t.r + 220);
    }
    taken.push({ x, y, r: 220 });
    sites.push({ ...def, x, y });
  });

  const stations = [
    { id: 'helios-gate', name: 'Helios Gate', x: 420, y: 1500 },
    { id: 'waystation-k7', name: 'Waystation K-7', x: SECTOR_W - 420, y: 1500 },
  ];
  const anomalies = [];
  for (let i = 0; i < 6; i++) {
    anomalies.push({ x: rng.range(300, SECTOR_W - 300), y: rng.range(300, SECTOR_H - 300), r: rng.range(130, 210), dps: rng.range(4, 8) });
  }
  const fields = [];
  for (let i = 0; i < 3; i++) {
    fields.push({ x: rng.range(400, SECTOR_W - 400), y: rng.range(400, SECTOR_H - 400), r: rng.range(180, 280), rocks: Math.floor(rng.range(14, 22)) });
  }
  return { seed, stars, nebulae, planets, sites, stations, anomalies, fields };
}

// Every scannable target in the sector, planets and deep-space alike.
export function allTargets(sector) {
  const out = sector.planets.map((p) => ({ id: p.id, name: p.name, kind: p.kind, x: p.x, y: p.y, r: p.r, planet: true }));
  for (const s of sector.sites) out.push({ id: s.id, name: s.name, kind: s.kind, x: s.x, y: s.y, r: 34, planet: false });
  return out;
}
