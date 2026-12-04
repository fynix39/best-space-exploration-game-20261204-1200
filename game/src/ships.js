// ships.js — the three survey hulls and the refit tracks. A hull is a
// choice with a real trade-off (speed vs hull vs scan), and refits are the
// progression: credits earned surveying buy permanent upgrades.
export const SHIPS = [
  {
    id: 'kestrel', name: 'KESTREL', role: 'Scout',
    blurb: 'Fast, light, nervous. Built to outrun a solar flare, not to take one.',
    speed: 300, accel: 240, hull: 60, fuel: 100, scanRange: 250, scanRate: 1.5, cargo: 1.0,
    color: '#6ee7ff', nose: '#eafcff',
  },
  {
    id: 'mule', name: 'MULE', role: 'Hauler',
    blurb: 'A flying warehouse. Slow to turn, slow to die, and it carries everything home.',
    speed: 185, accel: 150, hull: 150, fuel: 210, scanRange: 210, scanRate: 1.0, cargo: 1.5,
    color: '#ffb454', nose: '#fff3dd',
  },
  {
    id: 'argus', name: 'ARGUS', role: 'Science',
    blurb: 'A listening post with engines. Sees further and reads faster than anything afloat.',
    speed: 220, accel: 180, hull: 85, fuel: 135, scanRange: 400, scanRate: 2.1, cargo: 1.0,
    color: '#c792ff', nose: '#f4e8ff',
  },
];

// Four refit tracks, three levels each. Cost rises; each level is permanent.
export const UPGRADES = [
  { id: 'engine',  name: 'Ion Drive',    desc: '+18% thrust & top speed',      costs: [60, 120, 220] },
  { id: 'plating', name: 'Hull Plating', desc: '+30 max hull, repairs free',   costs: [60, 120, 220] },
  { id: 'scanner', name: 'Deep Scanner', desc: '+25% scan range & speed',      costs: [60, 120, 220] },
  { id: 'tanks',   name: 'Fuel Tanks',   desc: '+40 max fuel',                 costs: [50, 100, 190] },
];

export function shipStats(shipId, levels) {
  const base = SHIPS.find((s) => s.id === shipId) || SHIPS[0];
  const lv = (id) => (levels && levels[id]) || 0;
  return {
    ...base,
    speed: base.speed * (1 + 0.18 * lv('engine')),
    accel: base.accel * (1 + 0.18 * lv('engine')),
    hull: base.hull + 30 * lv('plating'),
    fuel: base.fuel + 40 * lv('tanks'),
    scanRange: base.scanRange * (1 + 0.25 * lv('scanner')),
    scanRate: base.scanRate * (1 + 0.25 * lv('scanner')),
  };
}
