// Lit instruments HUD: altitude, speed, heading, fuel, hull, throttle, wind, score, mission.
import { headingDegrees, missionPhase } from "./flight-model.js";

export function drawFlightHud(ctx, plane, world, width) {
  ctx.fillStyle = "#06263fe8"; ctx.fillRect(0, 0, width, 112);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(0, 112, width, 5);
  instrument(ctx, 28, "ALTITUDE", `${Math.round(plane.altitude)} m`);
  instrument(ctx, 252, "SPEED", `${Math.round(plane.speed)} kt`);
  instrument(ctx, 452, "HEADING", `${String(headingDegrees(plane)).padStart(3, "0")}°`);
  instrument(ctx, 680, "SCORE", `${plane.score}`);
  instrument(ctx, 880, "RINGS", `${plane.ringsPassed}/8`);
  bar(ctx, 1040, 22, 210, "FUEL", plane.fuel, "#69f0ae");
  bar(ctx, 1040, 64, 210, "HULL", plane.hull, "#ff8a65");
  drawCompassStrip(ctx, plane, width);
  drawMissionBanner(ctx, plane, world, width);
  drawThrottleAndWind(ctx, plane, width);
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
function drawCompassStrip(ctx, plane, width) {
  const hdg = headingDegrees(plane);
  ctx.fillStyle = "#06263fb8"; ctx.fillRect(width / 2 - 250, 126, 500, 42);
  ctx.font = "900 25px system-ui"; ctx.textAlign = "center";
  for (let d = -60; d <= 60; d += 15) {
    const value = ((hdg + d) % 360 + 360) % 360;
    const label = value === 0 ? "N" : value === 90 ? "E" : value === 180 ? "S" : value === 270 ? "W" : `${value}`;
    ctx.fillStyle = d === 0 ? "#ffd54f" : "#e3f2fd";
    ctx.fillText(label, width / 2 + d * 3.7, 157);
  }
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath(); ctx.moveTo(width / 2 - 10, 126); ctx.lineTo(width / 2 + 10, 126); ctx.lineTo(width / 2, 140); ctx.closePath(); ctx.fill();
}
function drawMissionBanner(ctx, plane, world, width) {
  ctx.fillStyle = "#000000a8";
  const text = plane.messageTimer > 0 ? plane.message : missionPhase(plane, world);
  ctx.font = "900 31px system-ui";
  const w = Math.min(width - 60, ctx.measureText(text).width + 56);
  ctx.beginPath(); ctx.roundRect((width - w) / 2, 178, w, 52, 16); ctx.fill();
  ctx.fillStyle = "#fff59d"; ctx.textAlign = "center";
  ctx.fillText(text, width / 2, 214);
}
function drawThrottleAndWind(ctx, plane, width) {
  ctx.fillStyle = "#06263fd9"; ctx.fillRect(24, 560, 196, 190);
  ctx.fillStyle = "#90caf9"; ctx.font = "800 19px system-ui"; ctx.textAlign = "left";
  ctx.fillText("THROTTLE", 44, 594);
  ctx.fillStyle = "#ffffff33"; ctx.fillRect(44, 608, 150, 24);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(44, 608, 150 * plane.throttle, 24);
  ctx.fillStyle = "#fff"; ctx.font = "900 34px system-ui";
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, 44, 680);
  ctx.fillStyle = "#90caf9"; ctx.font = "800 19px system-ui";
  ctx.fillText(`WIND ${plane.wind >= 0 ? "→" : "←"} ${Math.abs(Math.round(plane.wind))}`, 44, 720);
  ctx.fillStyle = plane.cargo ? "#ffcc80" : "#a5d6a7"; ctx.font = "900 21px system-ui";
  ctx.fillText(plane.cargo ? "CARGO ABOARD" : plane.cargoDelivered ? "CARGO ✓" : "CARGO LOST", 44, 746);
  ctx.fillStyle = "#06263fd9"; ctx.fillRect(width - 300, 560, 276, 190);
  ctx.fillStyle = "#e3f2fd"; ctx.font = "800 21px system-ui";
  const lines = ["←→ / A D  bank & turn", "↑↓ / W S  climb · dive", "SHIFT / CTRL  throttle", "SPACE  drop cargo", "P pause · ENTER start"];
  lines.forEach((line, i) => ctx.fillText(line, width - 278, 598 + i * 31));
}
export function drawTitleScreen(ctx, width, height) {
  ctx.fillStyle = "#041c33b8"; ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd54f"; ctx.font = "900 92px system-ui";
  ctx.fillText("SKY COURIER", width / 2, 210);
  ctx.fillStyle = "#fff"; ctx.font = "800 38px system-ui";
  ctx.fillText("Ember Isles flight · rings → cargo → landing", width / 2, 272);
  ctx.font = "700 30px system-ui"; ctx.fillStyle = "#e3f2fd";
  ctx.fillText("Thread 8 gold rings, drop cargo on the blue pad,", width / 2, 350);
  ctx.fillText("mind fuel, wind and storm towers, then land on Runway 36.", width / 2, 394);
  ctx.fillStyle = "#69f0ae"; ctx.font = "900 42px system-ui";
  ctx.fillText("ENTER / TAP TO FLY", width / 2, 500);
  ctx.fillStyle = "#fff"; ctx.font = "700 26px system-ui";
  ctx.fillText("Arrows / WASD fly · SHIFT throttle · SPACE drop · P pause", width / 2, 562);
}
export function drawEndScreen(ctx, plane, width, height, won) {
  ctx.fillStyle = won ? "#06351fc9" : "#3d0a12c9"; ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = won ? "#69f0ae" : "#ff8a80"; ctx.font = "900 86px system-ui";
  ctx.fillText(won ? "✈ LANDED!" : "💥 CRASHED", width / 2, 240);
  ctx.fillStyle = "#fff"; ctx.font = "800 36px system-ui";
  ctx.fillText(won ? "Cargo route complete over the Ember Isles" : plane.reason, width / 2, 312);
  ctx.font = "900 54px system-ui"; ctx.fillStyle = "#ffd54f";
  ctx.fillText(`SCORE ${plane.score}`, width / 2, 410);
  ctx.fillStyle = "#e3f2fd"; ctx.font = "800 32px system-ui";
  ctx.fillText(`Rings ${plane.ringsPassed}/8 · Cargo ${plane.cargoDelivered ? "✓" : "✗"} · Fuel ${Math.round(plane.fuel)}% · Hull ${Math.round(plane.hull)}%`, width / 2, 478);
  ctx.fillStyle = "#69f0ae"; ctx.font = "900 38px system-ui";
  ctx.fillText("ENTER — fly again", width / 2, 570);
}
export function drawPauseScreen(ctx, width, height) {
  ctx.fillStyle = "#041c33a8"; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#fff"; ctx.font = "900 76px system-ui"; ctx.textAlign = "center";
  ctx.fillText("❚❚ PAUSED", width / 2, height / 2);
  ctx.font = "800 32px system-ui"; ctx.fillText("P / ENTER to resume", width / 2, height / 2 + 64);
}
