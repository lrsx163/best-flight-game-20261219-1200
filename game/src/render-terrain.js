// Chase-view renderer: sky, ocean, shaded islands, landmarks, runway approach lights,
// cargo-pad beacon and drop sight, numbered target rings, storm towers, boats and clouds.
import { cargoImpactPrediction, navigationReadout } from "./flight-model.js";
import { terrainHeightAt } from "./world.js";

export function makeCamera(plane) {
  return {
    x: plane.x - Math.sin(plane.heading) * 120,
    z: plane.z - Math.cos(plane.heading) * 120,
    altitude: plane.altitude + 58,
    heading: plane.heading,
  };
}
export function projectPoint(camera, x, z, altitude, width, height) {
  const dx = x - camera.x, dz = z - camera.z;
  const sin = Math.sin(camera.heading), cos = Math.cos(camera.heading);
  const forward = dx * sin + dz * cos;
  const side = dx * cos - dz * sin;
  if (forward < 18) return null;
  const scale = 760 / forward;
  return {
    x: width / 2 + side * scale,
    y: height * 0.52 - (altitude - camera.altitude) * scale,
    scale, forward, side,
  };
}
export function drawSkyAndOcean(ctx, width, height, plane) {
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.62);
  sky.addColorStop(0, "#2f7fc4"); sky.addColorStop(0.55, "#79c7e8"); sky.addColorStop(1, "#ffe3ae");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff44";
  ctx.beginPath(); ctx.arc(width * 0.88, 158, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath(); ctx.arc(width * 0.88, 158, 38, 0, Math.PI * 2); ctx.fill();
  drawDistantIsles(ctx, width, height, plane);
  const sea = ctx.createLinearGradient(0, height * 0.5, 0, height);
  sea.addColorStop(0, "#2a9db8"); sea.addColorStop(1, "#0d5f86");
  ctx.fillStyle = sea; ctx.fillRect(0, height * 0.5, width, height * 0.5);
  ctx.strokeStyle = "#ffffff38"; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = height * 0.53 + i * i * 0.62;
    const offset = ((plane.z * 0.4 + i * 173) % 260) - 130;
    ctx.beginPath(); ctx.moveTo(offset, y); ctx.lineTo(offset + 190, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(width * 0.55 + offset, y + 5); ctx.lineTo(width * 0.55 + offset + 230, y + 5); ctx.stroke();
  }
}
function drawDistantIsles(ctx, width, height, plane) {
  ctx.fillStyle = "#4b87a8aa";
  const drift = (plane.x * 0.02) % 90;
  for (const [x, w, h] of [[90, 300, 54], [470, 380, 72], [930, 340, 60]]) {
    ctx.beginPath();
    ctx.moveTo(x - drift, height * 0.52);
    ctx.lineTo(x + w * 0.42 - drift, height * 0.52 - h);
    ctx.lineTo(x + w - drift, height * 0.52);
    ctx.closePath(); ctx.fill();
  }
}
function polygon(ctx, points, fill) {
  if (points.some((p) => !p)) return;
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath(); ctx.fill();
}
function islandPolygon(camera, isle, width, height, inset, altitude) {
  const w = isle.width / 2 * inset, d = isle.depth / 2 * inset;
  return [
    projectPoint(camera, isle.x - w, isle.z - d, altitude, width, height),
    projectPoint(camera, isle.x + w, isle.z - d, altitude, width, height),
    projectPoint(camera, isle.x + w, isle.z + d, altitude, width, height),
    projectPoint(camera, isle.x - w, isle.z + d, altitude, width, height),
  ];
}
function drawGroundUnderCamera(ctx, world, camera, width, height) {
  // When the chase camera is over an island, its polygon corners fall behind the
  // near plane; fill the lower frame with island ground so houses/runway sit on land.
  if (terrainHeightAt(world, camera.x, camera.z) <= 0) return;
  const ground = ctx.createLinearGradient(0, height * 0.5, 0, height);
  ground.addColorStop(0, "#58a85e"); ground.addColorStop(1, "#2c7a45");
  ctx.fillStyle = ground;
  ctx.fillRect(0, height * 0.52, width, height * 0.48);
}
export function drawIslandsAndRunway(ctx, world, camera, width, height, plane, time) {
  drawGroundUnderCamera(ctx, world, camera, width, height);
  const sorted = [...world.islands].sort((a, b) => b.z - a.z);
  for (const isle of sorted) {
    polygon(ctx, islandPolygon(camera, isle, width, height, 1, 0), "#e8cf8f");
    polygon(ctx, islandPolygon(camera, isle, width, height, 0.86, isle.height * 0.45), "#58a85e");
    const inner = islandPolygon(camera, isle, width, height, 0.72, isle.height);
    polygon(ctx, inner, "#3f9e57");
    const peak = projectPoint(camera, isle.x, isle.z, isle.height + 54, width, height);
    if (peak && inner[0] && inner[1]) polygon(ctx, [inner[0], inner[1], peak], "#2c7a45");
    drawPalmTrees(ctx, isle, camera, width, height);
    drawIslandLabel(ctx, isle, camera, width, height);
  }
  drawLandmarks(ctx, world, camera, width, height, time);
  drawCargoPad(ctx, world, camera, width, height, plane, time);
  drawHomeRunway(ctx, world, camera, width, height, time);
  drawBoats(ctx, world, camera, width, height);
  drawFallingCargo(ctx, plane, camera, width, height);
}
function drawIslandLabel(ctx, isle, camera, width, height) {
  const p = projectPoint(camera, isle.x, isle.z, isle.height + 82, width, height);
  if (!p || p.forward < 520 || p.forward > 1900) return;
  ctx.font = "800 17px system-ui";
  const w = ctx.measureText(isle.name).width + 24;
  ctx.fillStyle = "#06263f99";
  ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 15, w, 28, 10); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.textAlign = "center";
  ctx.fillText(isle.name, p.x, p.y + 5);
}
function drawPalmTrees(ctx, isle, camera, width, height) {
  ctx.strokeStyle = "#17663a"; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = isle.x + Math.sin(i * 2.7 + isle.z) * isle.width * 0.3;
    const z = isle.z + Math.cos(i * 1.9 + isle.x) * isle.depth * 0.28;
    if (Math.abs(x - 120) < 190 && z > 3980) continue; // keep runway and pad clear
    if (Math.hypot(x - 120, z - 3900) < 230) continue;
    const base = projectPoint(camera, x, z, isle.height, width, height);
    const top = projectPoint(camera, x, z, isle.height + 34, width, height);
    if (!base || !top || base.forward > 2200) continue;
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    ctx.fillStyle = "#27ae60";
    ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(3, top.scale * 13), 0, Math.PI * 2); ctx.fill();
  }
}
function drawLandmarks(ctx, world, camera, width, height, time) {
  for (const mark of [...world.landmarks].sort((a, b) => b.z - a.z)) {
    const base = projectPoint(camera, mark.x, mark.z, mark.altitude, width, height);
    if (!base || base.forward > 2600) continue;
    if (mark.kind === "lighthouse") drawLighthouse(ctx, mark, camera, width, height, time);
    else if (mark.kind === "windmill") drawWindmill(ctx, mark, camera, width, height, time);
    else drawHarborVillage(ctx, mark, camera, width, height);
  }
}
function drawLighthouse(ctx, mark, camera, width, height, time) {
  const base = projectPoint(camera, mark.x, mark.z, mark.altitude, width, height);
  const top = projectPoint(camera, mark.x, mark.z, mark.altitude + 92, width, height);
  if (!base || !top) return;
  const w = Math.max(5, base.scale * 24);
  ctx.fillStyle = "#eceff1";
  ctx.beginPath(); ctx.moveTo(base.x - w, base.y); ctx.lineTo(base.x + w, base.y);
  ctx.lineTo(top.x + w * 0.55, top.y); ctx.lineTo(top.x - w * 0.55, top.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#d32f2f";
  ctx.fillRect(top.x - w * 0.72, top.y + (base.y - top.y) * 0.34, w * 1.44, Math.max(4, (base.y - top.y) * 0.16));
  ctx.fillRect(top.x - w * 0.62, top.y + (base.y - top.y) * 0.68, w * 1.24, Math.max(4, (base.y - top.y) * 0.16));
  ctx.fillStyle = "#263238"; ctx.fillRect(top.x - w * 0.7, top.y - w * 0.55, w * 1.4, w * 0.7);
  const beam = Math.sin(time * 1.4 + mark.z) * 150 * top.scale;
  ctx.fillStyle = "#fff9c455";
  ctx.beginPath(); ctx.moveTo(top.x, top.y - w * 0.2);
  ctx.lineTo(top.x + beam, top.y - w * 1.1); ctx.lineTo(top.x + beam, top.y + w * 0.8); ctx.closePath(); ctx.fill();
}
function drawWindmill(ctx, mark, camera, width, height, time) {
  const base = projectPoint(camera, mark.x, mark.z, mark.altitude, width, height);
  const hub = projectPoint(camera, mark.x, mark.z, mark.altitude + 78, width, height);
  if (!base || !hub) return;
  const w = Math.max(5, base.scale * 28);
  ctx.fillStyle = "#fff8e1";
  ctx.beginPath(); ctx.moveTo(base.x - w, base.y); ctx.lineTo(base.x + w, base.y);
  ctx.lineTo(hub.x + w * 0.45, hub.y); ctx.lineTo(hub.x - w * 0.45, hub.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#6d4c41"; ctx.lineWidth = Math.max(2, hub.scale * 6); ctx.lineCap = "round";
  const blade = Math.max(12, hub.scale * 58);
  for (let i = 0; i < 4; i++) {
    const a = time * 0.9 + i * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(hub.x, hub.y);
    ctx.lineTo(hub.x + Math.cos(a) * blade, hub.y + Math.sin(a) * blade); ctx.stroke();
  }
}
function drawHarborVillage(ctx, mark, camera, width, height) {
  for (let i = 0; i < 6; i++) {
    const x = mark.x + (i % 3 - 1) * 58;
    const z = mark.z + Math.floor(i / 3) * 54 - 24;
    const base = projectPoint(camera, x, z, mark.altitude, width, height);
    const roof = projectPoint(camera, x, z, mark.altitude + 34, width, height);
    if (!base || !roof || base.forward > 2400) continue;
    const w = Math.min(52, Math.max(6, base.scale * 34));
    const houseHeight = Math.min(68, base.y - roof.y);
    ctx.fillStyle = i % 2 ? "#fff3e0" : "#ffe0b2";
    ctx.fillRect(base.x - w, base.y - houseHeight, w * 2, houseHeight);
    const roofY = base.y - houseHeight;
    ctx.fillStyle = i % 2 ? "#c62828" : "#1565c0";
    ctx.beginPath(); ctx.moveTo(base.x - w * 1.18, roofY); ctx.lineTo(base.x, roofY - w * 0.72);
    ctx.lineTo(base.x + w * 1.18, roofY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff59d";
    ctx.fillRect(base.x - w * 0.45, roofY + houseHeight * 0.35, Math.max(2, w * 0.28), Math.max(2, w * 0.28));
    ctx.fillRect(base.x + w * 0.2, roofY + houseHeight * 0.35, Math.max(2, w * 0.28), Math.max(2, w * 0.28));
  }
}
function drawCargoPad(ctx, world, camera, width, height, plane, time) {
  const pad = world.cargoPad;
  const c = projectPoint(camera, pad.x, pad.z, pad.altitude, width, height);
  if (!c) return;
  const beaconTop = projectPoint(camera, pad.x, pad.z, pad.altitude + 190, width, height);
  if (beaconTop && plane.ringsPassed >= 8 && plane.cargo) {
    const pulse = 0.16 + 0.08 * Math.sin(time * 5);
    ctx.fillStyle = `rgba(79,195,247,${pulse})`;
    ctx.beginPath(); ctx.moveTo(c.x - 34 * c.scale, c.y); ctx.lineTo(c.x + 34 * c.scale, c.y);
    ctx.lineTo(beaconTop.x + 10 * c.scale, beaconTop.y); ctx.lineTo(beaconTop.x - 10 * c.scale, beaconTop.y);
    ctx.closePath(); ctx.fill();
  }
  const r = Math.max(8, pad.radius * c.scale);
  ctx.fillStyle = "#1565c0"; ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, c.scale * 5); ctx.stroke();
  ctx.strokeStyle = "#ffeb3b"; ctx.lineWidth = Math.max(2, c.scale * 4);
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r * 0.55, r * 0.19, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r * 0.22, r * 0.08, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = `900 ${Math.max(13, c.scale * 34)}px system-ui`;
  ctx.textAlign = "center"; ctx.fillText("CARGO PAD", c.x, c.y + 5);
  drawCargoDropSight(ctx, world, camera, width, height, plane);
}
function drawCargoDropSight(ctx, world, camera, width, height, plane) {
  if (!plane.cargo || plane.ringsPassed < 8) return;
  const prediction = cargoImpactPrediction(plane, world);
  const p = projectPoint(camera, prediction.x, prediction.z, world.cargoPad.altitude + 3, width, height);
  if (!p) return;
  const onPad = prediction.padDistance < world.cargoPad.radius;
  const s = Math.max(13, p.scale * 34);
  ctx.strokeStyle = onPad ? "#69f0ae" : "#ff5252";
  ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(p.x - s, p.y - s * 0.45); ctx.lineTo(p.x + s, p.y + s * 0.45);
  ctx.moveTo(p.x + s, p.y - s * 0.45); ctx.lineTo(p.x - s, p.y + s * 0.45);
  ctx.stroke();
  ctx.fillStyle = onPad ? "#69f0ae" : "#ff5252";
  ctx.font = "900 19px system-ui"; ctx.textAlign = "center";
  ctx.fillText(onPad ? "DROP ✓" : "DROP ✗", p.x, p.y - s - 8);
}
function drawHomeRunway(ctx, world, camera, width, height, time) {
  const r = world.runway, w = r.width / 2, l = r.length / 2;
  drawApproachLights(ctx, world, camera, width, height, time);
  const corners = [
    projectPoint(camera, r.x - w, r.z - l, r.altitude, width, height),
    projectPoint(camera, r.x + w, r.z - l, r.altitude, width, height),
    projectPoint(camera, r.x + w, r.z + l, r.altitude, width, height),
    projectPoint(camera, r.x - w, r.z + l, r.altitude, width, height),
  ];
  polygon(ctx, corners, "#263238");
  drawRunwayMarkings(ctx, world, camera, width, height);
  drawPapiLights(ctx, world, camera, width, height);
  const label = projectPoint(camera, r.x, r.z - l + 72, r.altitude + 6, width, height);
  if (label) {
    ctx.fillStyle = "#ffeb3b"; ctx.font = `900 ${Math.min(54, Math.max(15, label.scale * 44))}px system-ui`;
    ctx.textAlign = "center"; ctx.fillText("RUNWAY 36", label.x, label.y);
  }
}
function drawApproachLights(ctx, world, camera, width, height, time) {
  const r = world.runway;
  for (let i = 1; i <= 7; i++) {
    const z = r.thresholdZ - i * 72;
    const p = projectPoint(camera, r.x, z, r.altitude + 4, width, height);
    if (!p) continue;
    const lit = Math.floor(time * 4 - i) % 7 === 0;
    ctx.fillStyle = lit ? "#ffffff" : "#ffeb3b";
    ctx.shadowColor = "#ffeb3b"; ctx.shadowBlur = lit ? 18 : 7;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(13, Math.max(3, p.scale * 9)), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
}
function drawRunwayMarkings(ctx, world, camera, width, height) {
  const r = world.runway;
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
  for (let i = -3; i <= 3; i++) {
    const a = projectPoint(camera, r.x, r.z + i * 95 - 34, r.altitude + 2, width, height);
    const b = projectPoint(camera, r.x, r.z + i * 95 + 34, r.altitude + 2, width, height);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // Threshold piano keys and touchdown-zone bars.
  for (let i = -3; i <= 3; i++) {
    const x = r.x + i * 12;
    const a = projectPoint(camera, x, r.thresholdZ + 18, r.altitude + 2, width, height);
    const b = projectPoint(camera, x, r.thresholdZ + 78, r.altitude + 2, width, height);
    if (a && b) { ctx.lineWidth = Math.max(2, a.scale * 6); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  ctx.fillStyle = "#ffeb3b";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const p = projectPoint(camera, r.x + side * (r.width / 2 + 7), r.thresholdZ + i * 96, r.altitude + 3, width, height);
      if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2.5, p.scale * 6), 0, Math.PI * 2); ctx.fill(); }
    }
  }
}
function drawPapiLights(ctx, world, camera, width, height) {
  const r = world.runway;
  for (let i = 0; i < 4; i++) {
    const p = projectPoint(camera, r.x - r.width / 2 - 34 - i * 17, r.thresholdZ + 150, r.altitude + 8, width, height);
    if (!p) continue;
    ctx.fillStyle = i < 2 ? "#ffffff" : "#ff1744";
    ctx.fillRect(p.x - Math.max(3, p.scale * 8), p.y - Math.max(3, p.scale * 8), Math.max(6, p.scale * 16), Math.max(6, p.scale * 16));
  }
}
function drawBoats(ctx, world, camera, width, height) {
  for (const boat of world.boats) {
    const p = projectPoint(camera, boat.x, boat.z, 8, width, height);
    if (!p || p.forward > 2400) continue;
    const s = Math.max(5, p.scale * 42);
    ctx.fillStyle = "#8d4b2f"; ctx.fillRect(p.x - s, p.y, s * 2, s * 0.32);
    ctx.fillStyle = "#fff"; ctx.beginPath();
    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - s * 1.5); ctx.lineTo(p.x + s * 0.9, p.y); ctx.closePath(); ctx.fill();
  }
}
function drawFallingCargo(ctx, plane, camera, width, height) {
  const drop = plane.cargoDrop;
  if (!drop) return;
  const p = projectPoint(camera, drop.x, drop.z, drop.altitude, width, height);
  if (!p) return;
  const s = Math.max(9, p.scale * 34);
  if (!drop.landed) {
    ctx.fillStyle = "#ff7043";
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.15, s * 1.25, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x - s * 1.15, p.y - s * 1.15); ctx.lineTo(p.x - s * 0.45, p.y);
    ctx.moveTo(p.x + s * 1.15, p.y - s * 1.15); ctx.lineTo(p.x + s * 0.45, p.y); ctx.stroke();
  }
  ctx.fillStyle = "#6d4c41"; ctx.fillRect(p.x - s * 0.55, p.y, s * 1.1, s * 0.72);
  ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 3; ctx.strokeRect(p.x - s * 0.55, p.y, s * 1.1, s * 0.72);
}
export function drawTargetRingsAndTowers(ctx, world, camera, width, height, time, plane) {
  drawRingRoute(ctx, world, camera, width, height);
  for (const tower of [...world.towers].sort((a, b) => b.z - a.z)) {
    drawStormTower(ctx, tower, camera, width, height, time);
  }
  const next = world.rings.find((r) => !r.passed);
  for (const ring of [...world.rings].sort((a, b) => b.z - a.z)) {
    if (ring.passed) continue;
    drawTargetRing(ctx, ring, ring === next, camera, width, height, time, plane);
  }
}
function drawRingRoute(ctx, world, camera, width, height) {
  const upcoming = world.rings.filter((ring) => !ring.passed);
  if (upcoming.length < 2) return;
  ctx.strokeStyle = "#fff59d55"; ctx.lineWidth = 4; ctx.setLineDash([12, 14]);
  ctx.beginPath();
  let started = false;
  for (const ring of upcoming) {
    const p = projectPoint(camera, ring.x, ring.z, ring.altitude, width, height);
    if (!p) continue;
    if (!started) { ctx.moveTo(p.x, p.y); started = true; }
    else ctx.lineTo(p.x, p.y);
  }
  if (started) ctx.stroke();
  ctx.setLineDash([]);
}
function drawStormTower(ctx, tower, camera, width, height, time) {
  const base = projectPoint(camera, tower.x, tower.z, 0, width, height);
  const top = projectPoint(camera, tower.x, tower.z, tower.height, width, height);
  if (!base || !top) return;
  const w = Math.max(4, tower.radius * base.scale);
  ctx.fillStyle = "#455a64";
  ctx.beginPath(); ctx.moveTo(base.x - w, base.y); ctx.lineTo(base.x + w, base.y);
  ctx.lineTo(top.x + w * 0.35, top.y); ctx.lineTo(top.x - w * 0.35, top.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#263238"; ctx.lineWidth = Math.max(1.5, base.scale * 4);
  for (let i = 1; i <= 3; i++) {
    const y = base.y + (top.y - base.y) * i / 4;
    const half = w * (1 - i * 0.16);
    ctx.beginPath(); ctx.moveTo(base.x - half, y); ctx.lineTo(base.x + half, y - (base.y - top.y) * 0.12);
    ctx.moveTo(base.x + half, y); ctx.lineTo(base.x - half, y - (base.y - top.y) * 0.12); ctx.stroke();
  }
  ctx.fillStyle = Math.sin(time * 6 + tower.z) > 0 ? "#ff1744" : "#ff8a80";
  ctx.shadowColor = "#ff1744"; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(4, top.scale * 13), 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  if (base.forward < 1250) {
    ctx.fillStyle = "#ffeb3b"; ctx.font = `900 ${Math.max(15, top.scale * 30)}px system-ui`;
    ctx.textAlign = "center"; ctx.fillText("⚡", top.x, top.y + Math.max(24, top.scale * 48));
  }
}
function drawTargetRing(ctx, ring, isNext, camera, width, height, time, plane) {
  const c = projectPoint(camera, ring.x, ring.z, ring.altitude, width, height);
  if (!c) return;
  const pulse = isNext ? 1 + Math.sin(time * 5) * 0.045 : 1;
  const r = Math.max(10, ring.radius * c.scale * pulse);
  ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = Math.max(5, c.scale * 17);
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = isNext ? "#ffd600" : "#ff9100";
  ctx.lineWidth = Math.max(4, c.scale * 12);
  ctx.shadowColor = "#ffd600"; ctx.shadowBlur = isNext ? 24 : 6;
  ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  const badgeR = Math.max(13, Math.min(30, c.scale * 30));
  ctx.fillStyle = isNext ? "#ffd600" : "#ef6c00";
  ctx.beginPath(); ctx.arc(c.x, c.y - r - badgeR * 0.55, badgeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#102a43"; ctx.font = `900 ${badgeR * 1.05}px system-ui`; ctx.textAlign = "center";
  ctx.fillText(`${ring.number}`, c.x, c.y - r - badgeR * 0.55 + badgeR * 0.38);
  if (isNext && plane) {
    const distance = Math.round(Math.hypot(plane.x - ring.x, plane.z - ring.z));
    ctx.font = "900 22px system-ui";
    const label = `▼ RING ${ring.number} · ${distance} m`;
    const w = ctx.measureText(label).width + 34;
    const y = Math.max(248, c.y - r - badgeR * 2 - 34);
    ctx.fillStyle = "#06263fd9";
    ctx.beginPath(); ctx.roundRect(c.x - w / 2, y, w, 38, 12); ctx.fill();
    ctx.fillStyle = "#fff59d"; ctx.fillText(label, c.x, y + 27);
  }
}
export function drawObjectiveGuide(ctx, plane, world, camera, width, height, time) {
  const nav = navigationReadout(plane, world);
  const target = nav.target;
  const p = projectPoint(camera, target.x, target.z, target.altitude, width, height);
  const marginX = 92, top = 258, bottom = height - 118;
  let x, y, offscreen = false;
  if (p && p.x > marginX && p.x < width - marginX && p.y > top && p.y < bottom) {
    // On-screen target: corner brackets frame it without covering the ring or pad.
    const r = target.kind === "ring" ? 92 : 62;
    const c = 26;
    ctx.strokeStyle = "#ffd600"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(p.x + sx * r, p.y + sy * r - sy * c);
      ctx.lineTo(p.x + sx * r, p.y + sy * r);
      ctx.lineTo(p.x + sx * r - sx * c, p.y + sy * r);
      ctx.stroke();
    }
    return;
  } else {
    offscreen = true;
    x = width / 2 + Math.sin(nav.bearingError) * (width / 2 - marginX);
    y = nav.altitudeDelta > 35 ? top + 28 : nav.altitudeDelta < -35 ? bottom - 28 : height * 0.47;
    x = Math.max(marginX, Math.min(width - marginX, x));
  }
  const bob = Math.sin(time * 5) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(offscreen ? nav.bearingError : 0);
  ctx.fillStyle = "#ffd600";
  ctx.strokeStyle = "#102a43"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(24, 8); ctx.lineTo(7, 2); ctx.lineTo(7, 30);
  ctx.lineTo(-7, 30); ctx.lineTo(-7, 2); ctx.lineTo(-24, 8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
export function drawCloudBank(ctx, world, camera, width, height) {
  for (const cloud of world.clouds) {
    const p = projectPoint(camera, cloud.x, cloud.z, cloud.altitude, width, height);
    if (!p || p.forward > 2600 || p.forward < 620) continue;
    const r = Math.max(8, cloud.size * p.scale * 0.36);
    ctx.fillStyle = "#ffffffa8";
    for (const [ox, oy, s] of [[-0.8, 0.1, 0.62], [0, -0.18, 0.95], [0.85, 0.12, 0.66]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * r, p.y + oy * r, r * s, r * s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}
