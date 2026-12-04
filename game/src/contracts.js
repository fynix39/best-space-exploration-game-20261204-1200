// contracts.js — the ten survey contracts that structure the game, and the
// discovery line each site yields when scanned. The log is a story, not a
// checklist: every completion is written by a named crew member.

export const DISCOVERIES = {
  'ashkar':        { text: 'Ashkar vents helium-3 through fresh lava tubes. The ground is still warm enough to melt a boot.', he3: 14, artefact: false },
  'thale':         { text: 'Thale\u2019s ocean is one unbroken current, and something large keeps pace with us just below the hull.', he3: 10, artefact: false },
  'mirr':          { text: 'Mirr\u2019s dunes are glass, not sand. Wind has been polishing this desert for a million years.', he3: 12, artefact: true },
  'voss9':         { text: 'Voss-9\u2019s rings are ice and iron filings, shepherded by a moon we cannot see. ORACLE is delighted.', he3: 16, artefact: false },
  'keth':          { text: 'Keth breathes. The canopy exhales oxygen in waves, timed to a day that lasts eleven hours.', he3: 11, artefact: false },
  'nyx':           { text: 'Nyx never turns its face to the sun. On the dark side we found frost that remembers the light.', he3: 13, artefact: false },
  'solm':          { text: 'Solm is a dead world with a live secret: magnetite veins run in perfect straight lines.', he3: 9, artefact: true },
  'iridia':        { text: 'Iridia\u2019s storm has raged for three centuries. Inside the eye, the air is perfectly still.', he3: 15, artefact: false },
  'pel':           { text: 'Pel\u2019s ice hides a black ocean. The sonar came back with a shape that is not a rock.', he3: 12, artefact: false },
  'ostra':         { text: 'Ostra\u2019s ruins are older than the Drift itself. Somebody charted this sector before us, and left.', he3: 8, artefact: true },
  'halcyon':       { text: 'Halcyon is the first world that wants us here. Rain, soil, open sky. We marked it for the colony ships.', he3: 10, artefact: false },
  'durr':          { text: 'Durr is one solid ingot of iron-nickel, wearing a thin skin of dust. The miners will weep.', he3: 18, artefact: false },
  'wreck-meridian':{ text: 'The Meridian\u2019s log ends mid-sentence. Her crew left in good order, and took nothing. We logged the rest.', he3: 6, artefact: true },
  'probe-ls44':    { text: 'Probe LS-44 has been calling home for forty years. We answered. It thanked us, in a way.', he3: 7, artefact: false },
  'veil-nebula':   { text: 'The Veil ionises everything it touches, including our instruments, which now hum in harmony.', he3: 17, artefact: false },
  'hollow-signal': { text: 'The Hollow Signal repeats a prime-number sequence, then stops, as if it is waiting for a reply.', he3: 5, artefact: true },
  'derelict-ring': { text: 'The habitat ring is empty, pressurised, and warm. The lights came on when we knocked.', he3: 9, artefact: false },
  'ancient-beacon':{ text: 'The Beacon predates every chart we own. It is still broadcasting our own call-sign back at us.', he3: 6, artefact: true },
  'comet-ikh':     { text: "Comet Ikh'ra trails water-ice and old starlight. We filled the tanks from its coma.", he3: 14, artefact: false },
  'storm-eye':     { text: 'The Storm Eye is a cyclone the size of a moon, and at its centre a calm sea of glass.', he3: 13, artefact: false },
};

export const CONTRACTS = [
  {
    id: 'c1', title: 'First Light', sites: ['ashkar', 'thale'], reward: { credits: 90, he3: 0 },
    brief: 'Helios Control wants two worlds charted before the first sleep cycle. Start close, fly careful.',
    done: 'Voss: "Two worlds in the book before lunch. The Drift is ours to lose now."',
  },
  {
    id: 'c2', title: 'Ember Weather', sites: ['voss9', 'iridia'], reward: { credits: 110, he3: 0 },
    brief: 'A gas giant and a storm world. Keep the hull out of Iridia\u2019s bands and Voss-9 will do the rest.',
    done: 'Reyes: "The storm has a heartbeat. Three centuries of weather, and it still keeps time."',
  },
  {
    id: 'c3', title: 'Cold Trail', sites: ['pel', 'nyx'], reward: { credits: 110, he3: 0 },
    brief: 'Ice and dark. Pel\u2019s ocean and Nyx\u2019s night side, both colder than the space between them.',
    done: 'Sorren: "Frost on the inside of the hull. I have stopped pretending that is normal."',
  },
  {
    id: 'c4', title: 'Garden Worlds', sites: ['halcyon', 'keth'], reward: { credits: 130, he3: 0 },
    brief: 'Two living worlds. If Halcyon holds, the colony ships follow. Chart them like it matters.',
    done: 'Voss: "Halcyon is the first place I have seen in years that I would call home. Log it twice."',
  },
  {
    id: 'c5', title: 'Echoes of Ostra', sites: ['ostra', 'derelict-ring'], reward: { credits: 140, he3: 0 },
    brief: 'Ruins and a ring that should be dead. Somebody was here before us. Find out who.',
    done: 'ORACLE: "The ring\u2019s lights answered our knock. I have decided not to think about that."',
  },
  {
    id: 'c6', title: 'The Hollow Signal', sites: ['ancient-beacon', 'hollow-signal'], reward: { credits: 150, he3: 0 },
    brief: 'A beacon older than our charts and a signal counting primes. Answer carefully. Or don\u2019t.',
    done: 'Reyes: "It stopped counting when we arrived. I think it was waiting for someone to listen."',
  },
  {
    id: 'c7', title: 'Meridian\u2019s Last Log', sites: ['wreck-meridian', 'probe-ls44'], reward: { credits: 150, he3: 0 },
    brief: 'Find what happened to the freighter Meridian, and bring the lost probe LS-44 home.',
    done: 'Voss: "We read her last log aloud, all of us, in the mess. Then we finished her chart."',
  },
  {
    id: 'c8', title: 'Veil Sampling', sites: ['veil-nebula', 'mirr'], reward: { credits: 160, he3: 0 },
    brief: 'Scoop the Veil nebula, then cross to Mirr\u2019s glass desert. Mind the ionisation on the way out.',
    done: 'Sorren: "The instruments hum now, all of them, in the same key. I am calling it a feature."',
  },
  {
    id: 'c9', title: 'Iron Heart', sites: ['durr', 'solm'], reward: { credits: 170, he3: 0 },
    brief: 'Durr is an ingot the size of a world; Solm hides straight lines under the dust. Bring both home.',
    done: 'ORACLE: "Solm\u2019s veins are perfectly straight. Nature does not draw in straight lines. Noted."',
  },
  {
    id: 'c10', title: 'The Full Chart', sites: ['comet-ikh', 'storm-eye'], reward: { credits: 250, he3: 0 },
    brief: 'Last two marks on the chart: a comet and a cyclone. Finish them, and the Drift is mapped.',
    done: 'Voss: "Ten contracts. Twenty marks. One sector, mapped, by us. Helios Control, the Drift is yours."',
  },
];

// Contract a site belongs to, or null.
export function contractForSite(siteId) {
  return CONTRACTS.find((c) => c.sites.includes(siteId)) || null;
}
