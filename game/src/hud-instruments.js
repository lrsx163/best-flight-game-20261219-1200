// Lit instruments HUD: ALT / SPD / HDG, fuel, hull, throttle, wind, combo,
// objective navigation, mission checklist, cargo predictor and glidepath readouts.
import {
  headingDegrees, missionPhase, navigationReadout, bearingArrow,
  cargoImpactPrediction, glidepathReadout,
} from "./flight-model.js";

export function drawFlightHud(ctx, plane, world, width, height) {
  drawTopInstruments(ctx, plane, width);
  drawMissionBanner(ctx, plane, world, width);
  drawMissionChecklist(ctx, plane, width);
  drawThrottleWindCombo(ctx, plane, height);
  drawContextPanel(ctx, plane, world, width, height);
  drawControlsStrip(ctx, width, height);
}
function drawTopInstruments(ctx, plane, width) {
  ctx.fillStyle = "#06263fe8"; ctx.fillRect(0, 0, width, 112);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(0, 112, width, 5);
  instrument(ctx, 28, "ALT", `${Math.round(plane.altitude)} m`);
  instrument(ctx, 252, "SPD", `${Math.round(plane.speed)} kt`);
  instrument(ctx, 452, "HDG", `${String(headingDegrees(plane)).padStart(3, "0")}°`);
  instrument(ctx, 680, "SCORE", `${plane.score}`);
  instrument(ctx, 880, "RINGS", `${plane.ringsPassed}/8`);
  bar(ctx, 1040, 20, 210, "FUEL", plane.fuel, "#69f0ae");
  bar(ctx, 1040, 62, 210, "HULL", plane.hull, "#ff8a65");
  ctx.fillStyle = plane.verticalSpeed >= 0 ? "#a5d6a7" : "#ffcc80";
  ctx.font = "800 18px system-ui"; ctx.textAlign = "left";
  ctx.fillText(`${plane.verticalSpeed >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(plane.verticalSpeed))} m/s`, 30, 108);
}
function instrument(ctx, x, label, value) {
  ctx.textAlign = "left";
  ctx.fillStyle = "#90caf9"; ctx.font = "800 19px system-ui";
  ctx.fillText(label, x, 36);
  ctx.fillStyle = "#fff"; ctx.font = "900 46px system-ui";
  ctx.fillText(value, x, 88);
}
function bar(ctx, x, y, w, label, value, color) {
  ctx.fillStyle = "#90caf9"; ctx.font = "800 17px system-ui"; ctx.textAlign = "left";
  ctx.fillText(`${label} ${Math.round(value)}%`, x, y + 15);
  ctx.fillStyle = "#ffffff33"; ctx.fillRect(x, y + 20, w, 13);
  ctx.fillStyle = value < 25 ? "#ff1744" : color;
  ctx.fillRect(x, y + 20, w * Math.max(0, value) / 100, 13);
}
function drawMissionBanner(ctx, plane, world, width) {
  const text = plane.messageTimer > 0 ? plane.message : missionPhase(plane, world);
  ctx.font = "900 31px system-ui";
  const w = Math.min(width - 60, ctx.measureText(text).width + 56);
  ctx.fillStyle = "#000000a8";
  ctx.beginPath(); ctx.roundRect((width - w) / 2, 128, w, 50, 16); ctx.fill();
  ctx.fillStyle = "#fff59d"; ctx.textAlign = "center";
  ctx.fillText(text, width / 2, 163);
}
function drawMissionChecklist(ctx, plane, width) {
  const steps = [
    { label: `① RINGS ${plane.ringsPassed}/8`, done: plane.ringsPassed >= 8, active: plane.ringsPassed < 8 },
    { label: "② CARGO DROP", done: plane.cargoDelivered, active: plane.ringsPassed >= 8 && !plane.cargoDelivered },
    { label: "③ LAND RWY 36", done: plane.landed, active: plane.ringsPassed >= 8 && plane.cargoDelivered },
  ];
  const totalWidth = 720;
  const startX = (width - totalWidth) / 2;
  steps.forEach((step, i) => {
    const x = startX + i * 244;
    ctx.fillStyle = step.done ? "#1b5e20d9" : step.active ? "#f9a825e8" : "#06263fb8";
    ctx.beginPath(); ctx.roundRect(x, 188, 232, 38, 12); ctx.fill();
    ctx.fillStyle = step.active ? "#102a43" : "#fff";
    ctx.font = "900 21px system-ui"; ctx.textAlign = "center";
    ctx.fillText(step.done ? `✓ ${step.label.slice(2)}` : step.label, x + 116, 214);
  });
}
function drawThrottleWindCombo(ctx, plane, height) {
  const y = height - 176;
  ctx.fillStyle = "#06263fd9";
  ctx.beginPath(); ctx.roundRect(24, y, 228, 152, 16); ctx.fill();
  ctx.fillStyle = "#90caf9"; ctx.font = "800 18px system-ui"; ctx.textAlign = "left";
  ctx.fillText("THROTTLE", 44, y + 32);
  ctx.fillStyle = "#ffffff33"; ctx.fillRect(44, y + 44, 188, 22);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(44, y + 44, 188 * plane.throttle, 22);
  ctx.fillStyle = "#fff"; ctx.font = "900 34px system-ui";
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, 44, y + 102);
  ctx.fillStyle = "#90caf9"; ctx.font = "800 19px system-ui";
  ctx.fillText(`WIND ${plane.wind >= 0 ? "→" : "←"} ${Math.abs(Math.round(plane.wind))}`, 132, y + 102);
  ctx.fillStyle = plane.combo > 1 ? "#ffd54f" : plane.cargo ? "#ffcc80" : "#a5d6a7";
  ctx.font = "900 20px system-ui";
  const status = plane.combo > 1 ? `COMBO x${plane.combo}`
    : plane.cargo ? "CARGO ABOARD"
    : plane.cargoDrop && !plane.cargoDrop.landed ? "CARGO FALLING"
    : plane.cargoDelivered ? "CARGO ✓" : "CARGO LOST";
  ctx.fillText(status, 44, y + 134);
}
function drawContextPanel(ctx, plane, world, width, height) {
  const nav = navigationReadout(plane, world);
  const x = width - 306;
  const y = height - 176;
  ctx.fillStyle = "#06263fd9";
  ctx.beginPath(); ctx.roundRect(x, y, 282, 152, 16); ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#90caf9"; ctx.font = "800 18px system-ui";
  ctx.fillText("NEXT OBJECTIVE", x + 20, y + 32);
  ctx.fillStyle = "#fff"; ctx.font = "900 31px system-ui";
  ctx.fillText(`${bearingArrow(nav.bearingError)} ${nav.target.shortLabel}`, x + 20, y + 72);
  ctx.font = "900 25px system-ui"; ctx.fillStyle = "#fff59d";
  ctx.fillText(`${Math.round(nav.distance)} m · ${nav.altitudeDelta >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(nav.altitudeDelta))} m`, x + 20, y + 108);
  ctx.font = "800 20px system-ui";
  if (nav.target.kind === "cargo") {
    if (plane.cargoDrop && !plane.cargoDrop.landed) {
      ctx.fillStyle = "#69f0ae";
      ctx.fillText("PARACHUTE DESCENDING", x + 20, y + 138);
    } else {
      const prediction = cargoImpactPrediction(plane, world);
      const onPad = prediction.padDistance < world.cargoPad.radius;
      ctx.fillStyle = onPad ? "#69f0ae" : "#ffcc80";
      ctx.fillText(onPad ? "DROP SIGHT ✓ ON PAD" : "DROP SIGHT — adjust", x + 20, y + 138);
    }
  } else if (nav.target.kind === "runway") {
    const glide = glidepathReadout(plane, world);
    ctx.fillStyle = glide.label === "ON GLIDE" ? "#69f0ae" : "#ffcc80";
    ctx.fillText(`GLIDE ${glide.label} ${glide.delta >= 0 ? "+" : ""}${Math.round(glide.delta)} m`, x + 20, y + 138);
  } else {
    ctx.fillStyle = "#e3f2fd";
    ctx.fillText(plane.combo > 1 ? `Combo window ${Math.ceil(plane.comboTimer)} s` : "Chain rings for combo", x + 20, y + 138);
  }
}
function drawControlsStrip(ctx, width, height) {
  const text = "←→ BANK · ↑↓ PITCH · SHIFT THROTTLE · SPACE DROP · P PAUSE";
  ctx.font = "800 19px system-ui";
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = "#06263fc9";
  ctx.beginPath(); ctx.roundRect((width - w) / 2, height - 42, w, 34, 12); ctx.fill();
  ctx.fillStyle = "#e3f2fd"; ctx.textAlign = "center";
  ctx.fillText(text, width / 2, height - 19);
}
export function drawTitleScreen(ctx, width, height) {
  ctx.fillStyle = "#041c3399"; ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd54f"; ctx.font = "900 92px system-ui";
  ctx.fillText("SKY COURIER", width / 2, 168);
  ctx.fillStyle = "#fff"; ctx.font = "800 36px system-ui";
  ctx.fillText("Ember Isles flight · rings → cargo → landing", width / 2, 224);
  const cards = [
    ["① 8 GOLD RINGS", "chain combos"],
    ["② CARGO DROP", "mind wind + weight"],
    ["③ LAND RWY 36", "fuel · hull · glidepath"],
  ];
  cards.forEach((card, i) => {
    const x = width / 2 - 470 + i * 320;
    ctx.fillStyle = "#06263fd9";
    ctx.beginPath(); ctx.roundRect(x, 286, 300, 112, 18); ctx.fill();
    ctx.fillStyle = "#fff59d"; ctx.font = "900 27px system-ui";
    ctx.fillText(card[0], x + 150, 334);
    ctx.fillStyle = "#e3f2fd"; ctx.font = "700 22px system-ui";
    ctx.fillText(card[1], x + 150, 372);
  });
  ctx.fillStyle = "#69f0ae"; ctx.font = "900 42px system-ui";
  ctx.fillText("ENTER / TAP TO FLY", width / 2, 486);
  ctx.fillStyle = "#fff"; ctx.font = "700 25px system-ui";
  ctx.fillText("Arrows / WASD fly · SHIFT throttle · SPACE drop · P pause", width / 2, 540);
}
export function drawEndScreen(ctx, plane, width, height, won) {
  ctx.fillStyle = won ? "#06351fb8" : "#3d0a12c9"; ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = won ? "#69f0ae" : "#ff8a80"; ctx.font = "900 84px system-ui";
  ctx.fillText(won ? "✈ LANDED!" : "💥 CRASHED", width / 2, 214);
  ctx.fillStyle = "#fff"; ctx.font = "800 34px system-ui";
  ctx.fillText(won ? `${plane.landingQuality || "SAFE"} touchdown · cargo route complete` : plane.reason, width / 2, 276);
  ctx.font = "900 56px system-ui"; ctx.fillStyle = "#ffd54f";
  ctx.fillText(`SCORE ${plane.score}`, width / 2, 360);
  ctx.fillStyle = "#06263fd9";
  ctx.beginPath(); ctx.roundRect(width / 2 - 430, 398, 860, 104, 18); ctx.fill();
  ctx.fillStyle = "#e3f2fd"; ctx.font = "800 30px system-ui";
  ctx.fillText(`Rings ${plane.ringsPassed}/8 · Cargo ${plane.cargoDelivered ? "✓" : "✗"} · Fuel ${Math.round(plane.fuel)}% · Hull ${Math.round(plane.hull)}%`, width / 2, 444);
  ctx.font = "700 24px system-ui"; ctx.fillStyle = "#fff59d";
  ctx.fillText(won ? `Landing bonus +${plane.landingBonus} · fuel and hull bonuses included` : "ENTER — try the route again", width / 2, 482);
  if (won) {
    ctx.fillStyle = "#69f0ae"; ctx.font = "900 36px system-ui";
    ctx.fillText("ENTER — fly again", width / 2, 566);
  }
}
export function drawPauseScreen(ctx, width, height) {
  ctx.fillStyle = "#041c33a8"; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#fff"; ctx.font = "900 76px system-ui"; ctx.textAlign = "center";
  ctx.fillText("❚❚ PAUSED", width / 2, height / 2);
  ctx.font = "800 32px system-ui"; ctx.fillText("P / ENTER to resume", width / 2, height / 2 + 64);
}
