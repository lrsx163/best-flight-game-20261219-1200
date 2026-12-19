// Flight model: throttle discipline, stall margin, fuel burn, wind gusts, cargo weight,
// ring combos, cargo-drop prediction, storm-tower hull damage, glidepath and landing quality.
import { terrainHeightAt, distanceToRunway, nextTargetRing } from "./world.js";

export function createCourierPlane() {
  return {
    x: 0, z: 0, altitude: 150, heading: 0, pitch: 0, bank: 0,
    speed: 118, throttle: 0.62, fuel: 100, hull: 100, cargo: true,
    score: 0, ringsPassed: 0, cargoDelivered: false, stall: false,
    wind: 0, verticalSpeed: 0, combo: 0, comboTimer: 0,
    cargoDrop: null, landingQuality: "", landingBonus: 0,
    message: "Fly through the gold rings!", messageTimer: 4,
    elapsed: 0, landed: false, crashed: false, reason: "",
  };
}

export function updateFlightModel(plane, world, controls, dt, events) {
  plane.elapsed += dt;
  plane.messageTimer = Math.max(0, plane.messageTimer - dt);
  plane.comboTimer = Math.max(0, plane.comboTimer - dt);
  if (plane.comboTimer === 0) plane.combo = 0;
  if (controls.throttleUp) plane.throttle = Math.min(1, plane.throttle + dt * 0.55);
  if (controls.throttleDown) plane.throttle = Math.max(0, plane.throttle - dt * 0.55);

  const cargoDrag = plane.cargo ? 0.88 : 1;
  const targetSpeed = (52 + plane.throttle * 150 - Math.max(0, plane.pitch) * 55) * cargoDrag;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 0.85);
  plane.stall = plane.speed < 72 && plane.pitch > 0.18;

  const turnRate = (plane.cargo ? 0.86 : 1.02) * Math.min(1.25, plane.speed / 120);
  if (controls.left) plane.bank = Math.max(-0.85, plane.bank - dt * 2.4);
  else if (controls.right) plane.bank = Math.min(0.85, plane.bank + dt * 2.4);
  else plane.bank *= Math.pow(0.12, dt);
  plane.heading += plane.bank * turnRate * dt;

  if (controls.up) plane.pitch = Math.min(0.62, plane.pitch + dt * 1.5);
  else if (controls.down) plane.pitch = Math.max(-0.58, plane.pitch - dt * 1.5);
  else plane.pitch *= Math.pow(0.25, dt);

  plane.wind = Math.sin(plane.elapsed * 0.55) * 13 + Math.sin(plane.elapsed * 1.7) * 5;
  plane.verticalSpeed = plane.stall ? -58 : Math.sin(plane.pitch) * plane.speed * 0.72 - 9;
  plane.altitude += plane.verticalSpeed * dt;
  const groundSpeed = plane.speed * 1.35;
  plane.x += Math.sin(plane.heading) * groundSpeed * dt + plane.wind * dt;
  plane.z += Math.cos(plane.heading) * groundSpeed * dt;

  plane.fuel = Math.max(0, plane.fuel - dt * (0.32 + plane.throttle * plane.throttle * 1.15));
  if (plane.fuel <= 0) { plane.throttle = 0; say(plane, "FUEL EMPTY — glide to the runway!"); }

  updateFallingCargo(plane, world, dt, events);
  checkTargetRings(plane, world, events);
  checkStormTowers(plane, world, dt, events);
  checkTerrainAndLanding(plane, world, events);
}

function say(plane, text) { plane.message = text; plane.messageTimer = 3.2; }

function checkTargetRings(plane, world, events) {
  for (const ring of world.rings) {
    if (ring.passed) continue;
    const near = Math.hypot(plane.x - ring.x, plane.z - ring.z) < 98;
    const level = Math.abs(plane.altitude - ring.altitude) < 78;
    if (near && level) {
      ring.passed = true;
      plane.ringsPassed += 1;
      plane.combo = plane.comboTimer > 0 ? Math.min(8, plane.combo + 1) : 1;
      plane.comboTimer = 18;
      const points = 500 + (plane.combo - 1) * 100;
      plane.score += points;
      say(plane, plane.combo > 1
        ? `RING ${plane.ringsPassed}/8  COMBO x${plane.combo}  +${points}`
        : `RING ${plane.ringsPassed}/8  +${points}`);
      events.push("ring");
    }
  }
}

function checkStormTowers(plane, world, dt, events) {
  for (const tower of world.towers) {
    const near = Math.hypot(plane.x - tower.x, plane.z - tower.z) < tower.radius + 12;
    if (near && plane.altitude < tower.height) {
      plane.hull = Math.max(0, plane.hull - dt * 15);
      plane.bank += (plane.x < tower.x ? -1 : 1) * dt * 1.4;
      plane.combo = 0; plane.comboTimer = 0;
      say(plane, "STORM TOWER — HULL DAMAGE!");
      events.push("hit");
    }
  }
  if (plane.hull <= 0) { plane.crashed = true; plane.reason = "Hull broken by storm towers"; }
}

function checkTerrainAndLanding(plane, world, events) {
  const terrain = terrainHeightAt(world, plane.x, plane.z);
  const runway = world.runway;
  const onRunway = Math.abs(plane.x - runway.x) < runway.width / 2 + 18
    && Math.abs(plane.z - runway.z) < runway.length / 2;
  const headingError = Math.abs(wrapAngle(plane.heading - runway.heading));
  if (plane.altitude <= terrain + 8) {
    if (onRunway && plane.speed < 132 && headingError < 0.45 && plane.pitch > -0.45) {
      plane.altitude = terrain + 8;
      plane.landed = true;
      gradeTouchdown(plane, runway, headingError);
      plane.score += Math.round(plane.fuel * 8 + plane.hull * 6) + plane.landingBonus;
      events.push("land");
    } else if (plane.altitude < 14 && terrain === 0 && plane.speed < 95) {
      plane.crashed = true; plane.reason = "Ditched in the sea short of the runway";
    } else {
      plane.crashed = true;
      plane.reason = onRunway ? "Hard landing — too fast or off heading" : "Crashed into terrain";
    }
  }
  if (plane.altitude > 620) { plane.altitude = 620; say(plane, "Ceiling 620 m — descend to the rings"); }
  plane.x = Math.max(-1500, Math.min(1500, plane.x));
  plane.z = Math.max(-250, Math.min(5400, plane.z));
}

function gradeTouchdown(plane, runway, headingError) {
  const centerlineError = Math.abs(plane.x - runway.x);
  const sinkPenalty = Math.max(0, -plane.verticalSpeed - 18);
  const quality = 100 - centerlineError * 0.55 - headingError * 55
    - Math.max(0, plane.speed - 92) * 0.55 - sinkPenalty * 0.8;
  if (quality >= 82) { plane.landingQuality = "GREASED"; plane.landingBonus = 600; }
  else if (quality >= 58) { plane.landingQuality = "FIRM"; plane.landingBonus = 300; }
  else { plane.landingQuality = "HARD"; plane.landingBonus = 100; }
}

export function cargoImpactPrediction(plane, world) {
  const pad = world.cargoPad;
  const fallTime = Math.max(0.4, (plane.altitude - pad.altitude) / 48);
  const throwDistance = plane.speed * 1.35 * 0.34 * fallTime;
  const x = plane.x + Math.sin(plane.heading) * throwDistance + plane.wind * fallTime;
  const z = plane.z + Math.cos(plane.heading) * throwDistance;
  return { x, z, fallTime, padDistance: Math.hypot(x - pad.x, z - pad.z) };
}

export function dropCargo(plane, world, events) {
  if (!plane.cargo) return false;
  const prediction = cargoImpactPrediction(plane, world);
  plane.cargo = false;
  const willDeliver = prediction.padDistance < world.cargoPad.radius;
  const bullseye = prediction.padDistance < 55;
  plane.cargoDrop = {
    x: plane.x, z: plane.z, altitude: plane.altitude - 8,
    vx: Math.sin(plane.heading) * plane.speed * 0.46 + plane.wind,
    vz: Math.cos(plane.heading) * plane.speed * 0.46,
    targetX: prediction.x, targetZ: prediction.z, landed: false,
    willDeliver, bullseye, points: bullseye ? 1600 : 1200,
  };
  say(plane, willDeliver ? "CARGO AWAY — parachute over the pad" : "Cargo away — watch the drop sight");
  events.push("drop");
  return true;
}

function updateFallingCargo(plane, world, dt, events) {
  const drop = plane.cargoDrop;
  if (!drop || drop.landed) return;
  const ground = terrainHeightAt(world, drop.x, drop.z);
  drop.x += drop.vx * dt;
  drop.z += drop.vz * dt;
  drop.vx *= Math.pow(0.35, dt);
  drop.vz *= Math.pow(0.35, dt);
  drop.altitude -= 48 * dt;
  if (drop.altitude <= ground + 4) {
    drop.altitude = ground + 4;
    drop.landed = true;
    if (drop.willDeliver) {
      plane.cargoDelivered = true;
      plane.score += drop.points;
      say(plane, drop.bullseye
        ? `BULLSEYE CARGO  +${drop.points} — now land!`
        : `CARGO DELIVERED  +${drop.points} — now land!`);
      events.push("drop");
    } else {
      say(plane, "Cargo missed the pad — lighter, but no bonus");
    }
  }
}

export function currentObjective(plane, world) {
  const ring = nextTargetRing(world);
  if (ring) {
    return {
      kind: "ring", label: `RING ${ring.number}`, shortLabel: `RING ${ring.number}/8`,
      x: ring.x, z: ring.z, altitude: ring.altitude,
    };
  }
  if (plane.cargo || (plane.cargoDrop && !plane.cargoDrop.landed && !plane.cargoDelivered)) {
    return {
      kind: "cargo", label: "CARGO PAD", shortLabel: "CARGO PAD",
      x: world.cargoPad.x, z: world.cargoPad.z, altitude: world.cargoPad.altitude,
    };
  }
  return {
    kind: "runway", label: "RUNWAY 36", shortLabel: "RUNWAY 36",
    x: world.runway.x, z: world.runway.thresholdZ, altitude: world.runway.altitude,
  };
}

export function navigationReadout(plane, world) {
  const target = currentObjective(plane, world);
  const dx = target.x - plane.x;
  const dz = target.z - plane.z;
  const bearing = Math.atan2(dx, dz);
  return {
    target,
    distance: Math.hypot(dx, dz),
    altitudeDelta: target.altitude - plane.altitude,
    bearingError: wrapAngle(bearing - plane.heading),
  };
}

export function glidepathReadout(plane, world) {
  const runway = world.runway;
  const distanceToThreshold = Math.max(0, runway.thresholdZ - plane.z);
  const idealAltitude = runway.altitude + 8 + distanceToThreshold * 0.16;
  const delta = plane.altitude - idealAltitude;
  const label = Math.abs(delta) <= 22 ? "ON GLIDE" : delta > 0 ? "TOO HIGH" : "TOO LOW";
  return { distanceToThreshold, idealAltitude, delta, label };
}

export function missionPhase(plane, world) {
  const nav = navigationReadout(plane, world);
  const arrow = bearingArrow(nav.bearingError);
  if (nav.target.kind === "ring") {
    return `${arrow} RING ${plane.ringsPassed + 1}/8 · ${Math.round(nav.distance)} m · ${altitudeArrow(nav.altitudeDelta)}`;
  }
  if (nav.target.kind === "cargo") return `DROP CARGO on the blue pad · ${Math.round(nav.distance)} m  [SPACE]`;
  return `LAND on HOME RUNWAY 36 · ${Math.round(distanceToRunway(world, plane))} m`;
}
export function bearingArrow(error) {
  if (error < -0.65) return "◀◀";
  if (error < -0.16) return "◀";
  if (error > 0.65) return "▶▶";
  if (error > 0.16) return "▶";
  return "▲";
}
function altitudeArrow(delta) {
  if (delta > 24) return `climb ${Math.round(delta)} m`;
  if (delta < -24) return `descend ${Math.round(-delta)} m`;
  return "level";
}
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDegrees(plane) {
  return Math.round(((plane.heading * 180 / Math.PI) % 360 + 360) % 360);
}
