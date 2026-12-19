// Sky Courier bootstrap: game states, fixed-step flight loop, rendering, screenshot scenes.
import { createEmberIslesWorld } from "./world.js";
import { createCourierPlane, updateFlightModel, dropCargo } from "./flight-model.js";
import { makeCamera, drawSkyAndOcean, drawIslandsAndRunway, drawTargetRingsAndTowers, drawCloudBank } from "./render-terrain.js";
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
  onDrop() { if (state === "flying") dropCargo(plane, world, []), audio.cargoThump(); },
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
    plane.x = -190; plane.z = 1620; plane.altitude = 218; plane.speed = 142;
    plane.heading = -0.3;
    plane.throttle = 0.78; plane.bank = -0.22; plane.score = 1500; plane.ringsPassed = 3;
    world.rings[0].passed = world.rings[1].passed = world.rings[2].passed = true;
    plane.wind = -9; plane.fuel = 82; plane.hull = 94; plane.message = "RING 4/8 ahead — throttle discipline!";
    plane.messageTimer = 99;
  } else if (name === "cargo") {
    plane.x = 30; plane.z = 3280; plane.altitude = 248; plane.speed = 126;
    plane.throttle = 0.58; plane.bank = 0.3; plane.score = 4000; plane.ringsPassed = 8;
    world.rings.forEach((r) => { r.passed = true; });
    plane.wind = 11; plane.fuel = 54; plane.hull = 88; plane.message = "DROP CARGO on the blue pad  [SPACE]";
    plane.messageTimer = 99;
  } else if (name === "landing") {
    plane.x = 118; plane.z = 3820; plane.altitude = 182; plane.speed = 104;
    plane.throttle = 0.34; plane.pitch = -0.18; plane.score = 5200; plane.ringsPassed = 8;
    plane.cargo = false; plane.cargoDelivered = true;
    world.rings.forEach((r) => { r.passed = true; });
    plane.wind = 7; plane.fuel = 41; plane.hull = 91; plane.message = "LAND on HOME RUNWAY 36 · slow + straight";
    plane.messageTimer = 99;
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
  drawIslandsAndRunway(ctx, world, camera, W, H);
  drawTargetRingsAndTowers(ctx, world, camera, W, H, time);
  drawCloudBank(ctx, world, camera, W, H);
  drawCourierAircraft(ctx, plane, W, H, time);
  drawFlightHud(ctx, plane, world, W);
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
window.__skyCourier = { getState: () => state, getPlane: () => plane, startSortie, stepFlight };
if (!shot) requestAnimationFrame(gameLoop);
