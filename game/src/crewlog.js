// crewlog.js — the ship's log. Every entry is a dated line by a named crew
// member, so the "log of what was found" reads as a story, not a checklist.
export const CREW = {
  voss:   { name: 'Capt. Mara Voss', color: '#6ee7ff' },
  oracle: { name: 'ORACLE (ship AI)', color: '#c792ff' },
  sorren: { name: 'Eng. Ilya Sorren', color: '#ffb454' },
  reyes:  { name: 'Dr. Anouk Reyes', color: '#8ff0c8' },
  control:{ name: 'Helios Control', color: '#9fb2c8' },
};

export class CrewLog {
  constructor() {
    this.entries = [];
    this.sol = 1;
    this.clock = 6 * 60 + 12; // 06:12 ship time
  }
  stamp() {
    const h = Math.floor(this.clock / 60) % 24;
    const m = this.clock % 60;
    return `Sol ${this.sol} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  advance(minutes) {
    this.clock += minutes;
    if (this.clock >= 24 * 60) { this.clock -= 24 * 60; this.sol++; }
  }
  add(author, text) {
    this.entries.push({ stamp: this.stamp(), author, text });
    this.advance(7 + Math.floor(Math.random() * 20));
    if (this.entries.length > 60) this.entries.shift();
  }
  latest(n) { return this.entries.slice(-n); }
}
