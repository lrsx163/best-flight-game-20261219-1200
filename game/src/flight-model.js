// Flight model: throttle discipline, stall, fuel burn, wind gusts, cargo weight, hull damage, landing.
import { terrainHeightAt, distanceToRunway } from "./world.js";

export function createCourierPlane() {
  return {
    x: 0, z: 0, altitude: 150, heading: 0, pitch: 0, bank: 0,
    speed: 118, throttle: 0.62, fuel: 100, hull: 100, cargo: true,
    score: 0, ringsPassed: 0, cargoDelivered: false, stall: false,
    wind: 0, message: "Fly through the gold rings!", messageTimer: 4,
    elapsed: 0, landed: false, crashed: false, reason: "",
  };
}

export function updateFlightModel(plane, world, controls, dt, events) {
  plane.elapsed += dt;
  plane.messageTimer = Math.max(0, plane.messageTimer - dt);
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
  const climb = plane.stall ? -58 : Math.sin(plane.pitch) * plane.speed * 0.72 - 9;
  plane.altitude += climb * dt;
  const groundSpeed = plane.speed * 1.35;
  plane.x += Math.sin(plane.heading) * groundSpeed * dt + plane.wind * dt;
  plane.z += Math.cos(plane.heading) * groundSpeed * dt;

  plane.fuel = Math.max(0, plane.fuel - dt * (0.32 + plane.throttle * plane.throttle * 1.15));
  if (plane.fuel <= 0) { plane.throttle = 0; say(plane, "FUEL EMPTY — glide to the runway!"); }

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
      plane.score += 500;
      say(plane, `RING ${plane.ringsPassed}/8  +500`);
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
      plane.score += Math.round(plane.fuel * 8 + plane.hull * 6);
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

export function dropCargo(plane, world, events) {
  if (!plane.cargo) return false;
  plane.cargo = false;
  const pad = world.cargoPad;
  const dist = Math.hypot(plane.x - pad.x, plane.z - pad.z);
  const good = dist < pad.radius + plane.altitude * 0.35;
  if (good) {
    plane.cargoDelivered = true;
    plane.score += 1200;
    say(plane, "CARGO DELIVERED  +1200 — now land!");
  } else {
    say(plane, "Cargo missed the pad — lighter, but no bonus");
  }
  events.push("drop");
  return true;
}

export function missionPhase(plane, world) {
  if (plane.ringsPassed < 8) return `RINGS ${plane.ringsPassed}/8 → gold ring ahead`;
  if (plane.cargo) return "DROP CARGO on the blue pad  [SPACE]";
  return `LAND on HOME RUNWAY 36 · ${Math.round(distanceToRunway(world, plane))} m`;
}
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDegrees(plane) {
  return Math.round(((plane.heading * 180 / Math.PI) % 360 + 360) % 360);
}
