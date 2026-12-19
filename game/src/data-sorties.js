// data-sorties.js — every number in the title lives here as real data:
// 9 sorties, 3 aircraft, 14 refits, 16 feats, 3 storm fronts.

export const SORTIES = [
  { id:'s1', name:'First Light Post', from:'Port Sable', to:'Gull Rock', cargo:'letters & lamp oil', cargoKg:90,  distKm:14, pay:120, front:'rain',  windKt:8,  rings:4, note:'A gentle dawn hop. Learn the gauges.' },
  { id:'s2', name:'Medicine for Moth Isle', from:'Port Sable', to:'Moth Isle', cargo:'insulin & bandages', cargoKg:140, distKm:19, pay:190, front:'rain', windKt:12, rings:5, note:'Fragile cargo — land soft or pay for it.' },
  { id:'s3', name:'The Widow\'s Ledger', from:'Gull Rock', to:'Widow\'s Cay', cargo:'bank ledger & coin', cargoKg:210, distKm:23, pay:270, front:'thunder', windKt:16, rings:5, note:'Heavy coin boxes. Climb will be lazy.' },
  { id:'s4', name:'Ice Over the Reach', from:'Moth Isle', to:'Lantern Head', cargo:'radio valves', cargoKg:120, distKm:26, pay:340, front:'icing', windKt:14, rings:6, note:'Supercooled cloud eats lift. Watch the wings.' },
  { id:'s5', name:'Storm Season Opener', from:'Port Sable', to:'Saint Brine', cargo:'mail sacks x6', cargoKg:260, distKm:30, pay:430, front:'thunder', windKt:22, rings:6, note:'First real front of the season. Divert is honourable.' },
  { id:'s6', name:'Serum Run', from:'Saint Brine', to:'Fever Island', cargo:'fever serum (cold box)', cargoKg:160, distKm:34, pay:560, front:'rain', windKt:20, rings:7, note:'The cold box warms up. Speed is medicine.' },
  { id:'s7', name:'The Long Dark Crossing', from:'Lantern Head', to:'Outer Shoal', cargo:'generator parts', cargoKg:320, distKm:40, pay:720, front:'icing', windKt:24, rings:7, note:'Near max weight, no friendly fields en route.' },
  { id:'s8', name:'Cathedral Bells', from:'Outer Shoal', to:'Bell Island', cargo:'cast bell clappers', cargoKg:380, distKm:44, pay:920, front:'thunder', windKt:28, rings:8, note:'Iron cargo, violent air. The old pilots refuse it.' },
  { id:'s9', name:'Lantern Reach Final', from:'Port Sable', to:'Lantern Head', cargo:'the lighthouse lens', cargoKg:240, distKm:52, pay:1400, front:'thunder', windKt:32, rings:9, note:'One lens, one storm, one dawn. Bring the light home.' },
];

export const AIRCRAFT = [
  { id:'moth',  name:'DH-2 "Moth"',        role:'trainer biplane', cruiseKmh:150, maxKmh:205, fuelL:95,  burnLph:34, payloadKg:300, agility:1.25, stallKmh:72,  hull:80,  color:'#e8b34b', desc:'Slow, forgiving, sips fuel.' },
  { id:'heron', name:'Kestrel "Heron"',    role:'mail monoplane',   cruiseKmh:195, maxKmh:265, fuelL:130, burnLph:52, payloadKg:460, agility:1.0,  stallKmh:88,  hull:100, color:'#d96f4e', desc:'The working mail plane.' },
  { id:'albatross', name:'S-9 "Albatross"', role:'heavy freighter', cruiseKmh:225, maxKmh:300, fuelL:190, burnLph:84, payloadKg:720, agility:0.72, stallKmh:104, hull:130, color:'#7fb2c9', desc:'Fast, thirsty, lands heavy.' },
];

// Each refit changes a named parameter in the flight model — no cosmetic rows.
export const REFITS = [
  { id:'tank',     name:'Long-range tank',    cost:180, param:'fuelCapacity',   text:'+35% fuel capacity' },
  { id:'radial',   name:'Tuned radial',       cost:260, param:'power',          text:'+12% engine power' },
  { id:'cowl',     name:'Louvred cowl flaps', cost:150, param:'cooling',        text:'+45% engine cooling' },
  { id:'prop',     name:'Fine-pitch prop',    cost:200, param:'climb',          text:'+18% climb rate' },
  { id:'boots',    name:'De-ice boots',       cost:220, param:'deice',          text:'Ice sheds 3x faster' },
  { id:'gyro',     name:'Gyro compass',       cost:140, param:'crosswind',      text:'crosswind -40%' },
  { id:'flaps',    name:'Slotted flaps',      cost:190, param:'stall',          text:'Stall speed -12 km/h' },
  { id:'gear',     name:'Oleo landing gear',  cost:210, param:'landingDamage',  text:'landing dmg -50%' },
  { id:'spar',     name:'Reinforced spar',    cost:240, param:'hull',           text:'+35 hull, stress -40%' },
  { id:'mixture',  name:'Lean-mixture kit',   cost:170, param:'burn',           text:'Fuel burn -18%' },
  { id:'straps',   name:'Cargo webbing',      cost:110, param:'cargoShift',     text:'cargo shift -60%' },
  { id:'lamp',     name:'Storm landing lamp', cost:130, param:'visibility',     text:'rain vision +50%' },
  { id:'pump',     name:'Aux fuel pump',      cost:160, param:'fuelFeed',       text:'no climb starvation' },
  { id:'patch',    name:'Field repair kit',   cost:120, param:'repair',         text:'Repair cost -45%' },
];

export const FEATS = [
  { id:'first-flight', name:'First Light',        text:'Complete any sortie' },
  { id:'s-grade',      name:'Silk Touch',         text:'Land with an S grade' },
  { id:'storm-rider',  name:'Storm Rider',        text:'Continue through a front and deliver' },
  { id:'wise-divert',  name:'Wise Divert',        text:'Divert to the alternate and still deliver' },
  { id:'fumes',        name:'On Fumes',           text:'Land with under 8% fuel' },
  { id:'heavy',        name:'Heavy Hauler',       text:'Deliver 300 kg or more' },
  { id:'rings',        name:'Thread the Needle',  text:'Pass every navigation ring' },
  { id:'icebreaker',   name:'Icebreaker',         text:'Shed a full icing load and deliver' },
  { id:'cool-head',    name:'Cool Head',          text:'Never let the engine overheat' },
  { id:'unscratched',  name:'Unscratched',        text:'Deliver with zero new damage' },
  { id:'rich',         name:'Dawn Baron',         text:'Hold 1,500 credits at once' },
  { id:'fleet',        name:'Full Hangar',        text:'Own 7 or more refits' },
  { id:'veteran',      name:'Season Veteran',     text:'Complete 5 sorties' },
  { id:'final',        name:'Bring the Light',    text:'Complete the Lantern Reach Final' },
  { id:'greased',      name:'Greased It',         text:'Touch down under 1 m/s sink' },
  { id:'deadstick',    name:'Deadstick Dawn',     text:'Land safely after the engine quits' },
];

export const FRONTS = {
  rain:    { id:'rain',    name:'Rain Curtain Front', glyph:'///', color:'#8fb6c9',
             text:'Sheets of rain, gusting crosswind, visibility cut to a few hundred metres.',
             crosswind:1.0, visibility:0.45, turbulence:0.55, icing:0 },
  thunder: { id:'thunder', name:'Thunderhead Front', glyph:'⚡', color:'#c9a2e8',
             text:'Towering cells, violent updrafts, lightning. The airframe will complain.',
             crosswind:1.5, visibility:0.6, turbulence:1.0, icing:0.15 },
  icing:   { id:'icing',   name:'Icing Front', glyph:'❄', color:'#bfe6f2',
             text:'Supercooled cloud. Ice builds on the wings, lift dies, stall speed climbs.',
             crosswind:0.7, visibility:0.55, turbulence:0.4, icing:1.0 },
};

export const ALTERNATES = ['Gull Rock strip', 'Moth Isle strip', 'Saint Brine strip', 'Widow\'s Cay strip'];
