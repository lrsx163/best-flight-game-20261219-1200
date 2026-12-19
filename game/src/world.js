// Ember Isles world: islands, landmarks, target rings, cargo pad, storm towers, home runway.
export function createEmberIslesWorld() {
  return {
    islands: [
      island(-420, 500, 520, 300, 42, "Palm Cay"),
      island(380, 760, 620, 340, 58, "Ember Peak"),
      island(-650, 1450, 760, 420, 74, "Turtle Isle"),
      island(520, 1750, 700, 390, 66, "Lantern Bay"),
      island(-180, 2450, 900, 480, 88, "Cinder Crown"),
      island(720, 2850, 640, 360, 54, "Gull Rock"),
      island(-760, 3300, 820, 440, 80, "Mistral Holm"),
      island(120, 4150, 980, 1150, 96, "Home Island"),
    ],
    landmarks: [
      landmark("lighthouse", -560, 620, 118, "Palm Light"),
      landmark("harbor", 500, 1680, 66, "Lantern Harbor"),
      landmark("village", -300, 2380, 88, "Cinder Village"),
      landmark("windmill", 650, 2920, 92, "Gull Windmill"),
      landmark("lighthouse", -610, 3380, 122, "Mistral Light"),
      landmark("village", -170, 4050, 96, "Home Village"),
      landmark("harbor", 430, 4380, 62, "Home Harbor"),
    ],
    rings: [
      ring(1, 0, 620, 150), ring(2, -260, 1080, 190), ring(3, 280, 1520, 165),
      ring(4, -340, 2050, 230), ring(5, 240, 2550, 185), ring(6, -180, 3050, 250),
      ring(7, 330, 3500, 200), ring(8, 0, 3720, 170),
    ],
    cargoPad: { x: 120, z: 3900, radius: 150, altitude: 72, label: "CARGO PAD" },
    runway: {
      x: 120, z: 4550, heading: 0, length: 760, width: 92, altitude: 62,
      thresholdZ: 4170, label: "HOME RUNWAY 36",
    },
    towers: [
      tower(-90, 900, 230), tower(120, 1320, 275), tower(-520, 1900, 310),
      tower(430, 2280, 290), tower(-60, 2780, 340), tower(560, 3220, 300),
      tower(-430, 3680, 330), tower(390, 4180, 280),
    ],
    clouds: makeCloudBank(),
    boats: [
      { x: -520, z: 1050, heading: 0.7 }, { x: 620, z: 2150, heading: -0.4 },
      { x: -300, z: 3000, heading: 1.2 }, { x: 520, z: 3900, heading: 0.2 },
    ],
  };
}
function island(x, z, width, depth, height, name) {
  return { x, z, width, depth, height, name };
}
function landmark(kind, x, z, altitude, name) {
  return { kind, x, z, altitude, name };
}
function ring(number, x, z, altitude) {
  return { number, x, z, altitude, radius: 58, passed: false };
}
function tower(x, z, height) {
  return { x, z, height, radius: 34 };
}
function makeCloudBank() {
  const clouds = [];
  let seed = 191219;
  const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 34; i++) {
    clouds.push({
      x: -1350 + next() * 2700,
      z: 350 + next() * 4700,
      altitude: 360 + next() * 170,
      size: 70 + next() * 130,
    });
  }
  return clouds;
}
export function terrainHeightAt(world, x, z) {
  let height = 0;
  for (const isle of world.islands) {
    const dx = (x - isle.x) / (isle.width / 2);
    const dz = (z - isle.z) / (isle.depth / 2);
    const d = dx * dx + dz * dz;
    if (d < 1) height = Math.max(height, isle.height * (1 - d * 0.72));
  }
  // Flattened airfield plateau: cargo pad and Home Runway 36 sit at known heights.
  if (Math.hypot(x - 120, z - 3900) < 190) height = 72;
  if (Math.abs(x - 120) < 130 && Math.abs(z - 4550) < 460) height = 62;
  return height;
}
export function distanceToRunway(world, plane) {
  return Math.hypot(plane.x - world.runway.x, plane.z - world.runway.z);
}
export function nextTargetRing(world) {
  return world.rings.find((ring) => !ring.passed) || null;
}
