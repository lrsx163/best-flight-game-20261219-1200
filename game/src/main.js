// Sky Courier bootstrap: game states, fixed-step flight loop, rendering, screenshot scenes.
import { createEmberIslesWorld } from "./world.js";
import { createCourierPlane, updateFlightModel, dropCargo } from "./flight-model.js";
import {
  makeCamera, drawSkyAndOcean, drawIslandsAndRunway,
  drawTargetRingsAndTowers, drawObjectiveGuide, drawCloudBank,
} from "./render-terrain.js";
import { drawCourierAircraft } from "./render-aircraft.js";
import { drawFlightHud, drawTitleScreen, drawEndScreen, drawPauseScreen } from "./hud-instruments.js";
import { createAudioEngine } from "./audio-engine.js";
import { createInputControls } from "./input-controls.js";

const canvas = document.getElementById("flight-canvas");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const audio = createAudioEngine();
let world = createEmberIslesWorld();
let plane = createCourierPlane();
let state = "title";
let lastTime = performance.now();

const controls = createInputControls({
  onDrop() { if (state === "flying" && dropCargo(plane, world, [])) audio.cargoThump(); },
  onStart() { audio.ensureAudio(); if (state !== "flying") startSortie(); },
  onPause() {
    if (state === "flying") state = "paused";
    else if (state === "paused") state = "flying";
  },
  onCanvasTap() { audio.ensureAudio(); if (state !== "flying" && state !== "paused") startSortie(); },
});

function startSortie() {
  world = createEmberIslesWorld();
  plane = createCourierPlane();
  state = "flying";
}
function applyScreenshotScene(name) {
  startSortie();
  if (name === "cover") {
    // Action moment before ring 4: plane low in frame, numbered ring and route ahead,
    // storm towers, islands and landmarks around it, full instruments lit.
    plane.x = -80; plane.z = 1500; plane.altitude = 205; plane.speed = 142;
    plane.heading = -0.42; plane.throttle = 0.78; plane.bank = -0.24;
    plane.score = 1800; plane.ringsPassed = 3; plane.combo = 3; plane.comboTimer = 12;
    world.rings[0].passed = world.rings[1].passed = world.rings[2].passed = true;
    plane.wind = -9; plane.fuel = 82; plane.hull = 94; plane.verticalSpeed = 6;
    plane.message = "▲ RING 4/8 · 610 m · level";
    plane.messageTimer = 99;
  } else if (name === "cargo") {
    plane.x = -220; plane.z = 3380; plane.altitude = 238; plane.speed = 126;
    plane.heading = 0.32; plane.throttle = 0.58; plane.bank = 0.18;
    plane.score = 4600; plane.ringsPassed = 8; plane.cargo = false;
    plane.cargoDrop = {
      x: 60, z: 3840, altitude: 208, vx: 8, vz: 18,
      targetX: 120, targetZ: 3900, landed: false,
      willDeliver: true, bullseye: false, points: 1200,
    };
    world.rings.forEach((r) => { r.passed = true; });
    plane.wind = 11; plane.fuel = 54; plane.hull = 88; plane.verticalSpeed = -3;
    plane.message = "CARGO AWAY — parachute over the pad";
    plane.messageTimer = 99;
  } else if (name === "landing") {
    plane.x = 420; plane.z = 3500; plane.altitude = 190; plane.speed = 104;
    plane.heading = 0; plane.throttle = 0.34; plane.pitch = -0.1; plane.bank = -0.12;
    plane.score = 6200; plane.ringsPassed = 8;
    plane.cargo = false; plane.cargoDelivered = true;
    world.rings.forEach((r) => { r.passed = true; });
    plane.wind = 7; plane.fuel = 41; plane.hull = 91; plane.verticalSpeed = -8;
    plane.message = "LAND on HOME RUNWAY 36 · slow + straight";
    plane.messageTimer = 99;
  } else if (name === "landed") {
    plane.x = 120; plane.z = 4320; plane.altitude = 70; plane.speed = 0;
    plane.heading = 0; plane.throttle = 0; plane.score = 7350; plane.ringsPassed = 8;
    plane.cargo = false; plane.cargoDelivered = true; plane.landed = true;
    plane.landingQuality = "GREASED"; plane.landingBonus = 600;
    plane.fuel = 38; plane.hull = 91; plane.wind = 5;
    world.rings.forEach((r) => { r.passed = true; });
    state = "won";
  } else if (name === "title") {
    plane.x = -40; plane.z = 330; plane.altitude = 168; plane.speed = 142;
    state = "title";
  }
  drawFrame(12.5);
}
function stepFlight(dt) {
  const events = [];
  updateFlightModel(plane, world, controls, dt, events);
  for (const event of events) {
    if (event === "ring") audio.ringChime();
    if (event === "drop") audio.cargoThump();
    if (event === "hit") audio.damageBuzz();
    if (event === "land") audio.landingFanfare();
  }
  if (plane.landed) state = "won";
  if (plane.crashed) { state = "lost"; audio.crashBoom(); }
}
function drawFrame(time) {
  const camera = makeCamera(plane);
  drawSkyAndOcean(ctx, W, H, plane);
  drawCloudBank(ctx, world, camera, W, H);
  drawIslandsAndRunway(ctx, world, camera, W, H, plane, time);
  drawTargetRingsAndTowers(ctx, world, camera, W, H, time, plane);
  if (state === "flying" || state === "paused") drawObjectiveGuide(ctx, plane, world, camera, W, H, time);
  drawCourierAircraft(ctx, plane, W, H, time);
  if (state === "flying" || state === "paused") drawFlightHud(ctx, plane, world, W, H);
  if (state === "title") drawTitleScreen(ctx, W, H);
  if (state === "paused") drawPauseScreen(ctx, W, H);
  if (state === "won") drawEndScreen(ctx, plane, W, H, true);
  if (state === "lost") drawEndScreen(ctx, plane, W, H, false);
}
function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state === "flying") stepFlight(dt);
  audio.setEngine(plane.throttle, state === "flying");
  drawFrame(now / 1000);
  requestAnimationFrame(gameLoop);
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) applyScreenshotScene(shot);
else drawFrame(1);
window.__skyCourier = {
  getState: () => state,
  getPlane: () => plane,
  getWorld: () => world,
  startSortie,
  stepFlight,
};
if (!shot) requestAnimationFrame(gameLoop);
