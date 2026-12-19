// Chase-view renderer: sky, ocean, islands, runway, cargo pad, rings, towers, boats, clouds.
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
    scale, forward,
  };
}
export function drawSkyAndOcean(ctx, width, height, plane) {
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.62);
  sky.addColorStop(0, "#2f7fc4"); sky.addColorStop(0.55, "#79c7e8"); sky.addColorStop(1, "#ffe3ae");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath(); ctx.arc(width * 0.82, 118, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff55";
  ctx.beginPath(); ctx.arc(width * 0.82, 118, 78, 0, Math.PI * 2); ctx.fill();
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
function polygon(ctx, points, fill) {
  if (points.some((p) => !p)) return;
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath(); ctx.fill();
}
export function drawIslandsAndRunway(ctx, world, camera, width, height) {
  const sorted = [...world.islands].sort((a, b) => b.z - a.z);
  for (const isle of sorted) {
    const w = isle.width / 2, d = isle.depth / 2;
    const corners = [
      projectPoint(camera, isle.x - w, isle.z - d, 0, width, height),
      projectPoint(camera, isle.x + w, isle.z - d, 0, width, height),
      projectPoint(camera, isle.x + w, isle.z + d, 0, width, height),
      projectPoint(camera, isle.x - w, isle.z + d, 0, width, height),
    ];
    polygon(ctx, corners, "#e8cf8f");
    const inner = [
      projectPoint(camera, isle.x - w * 0.72, isle.z - d * 0.7, isle.height, width, height),
      projectPoint(camera, isle.x + w * 0.72, isle.z - d * 0.7, isle.height, width, height),
      projectPoint(camera, isle.x + w * 0.72, isle.z + d * 0.7, isle.height, width, height),
      projectPoint(camera, isle.x - w * 0.72, isle.z + d * 0.7, isle.height, width, height),
    ];
    polygon(ctx, inner, "#3f9e57");
    const peak = projectPoint(camera, isle.x, isle.z, isle.height + 54, width, height);
    if (peak && inner[0] && inner[1]) polygon(ctx, [inner[0], inner[1], peak], "#2c7a45");
    drawPalmTrees(ctx, isle, camera, width, height);
  }
  drawCargoPad(ctx, world, camera, width, height);
  drawHomeRunway(ctx, world, camera, width, height);
  drawBoats(ctx, world, camera, width, height);
}
function drawPalmTrees(ctx, isle, camera, width, height) {
  ctx.strokeStyle = "#17663a"; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = isle.x + Math.sin(i * 2.7 + isle.z) * isle.width * 0.3;
    const z = isle.z + Math.cos(i * 1.9 + isle.x) * isle.depth * 0.28;
    const base = projectPoint(camera, x, z, isle.height, width, height);
    const top = projectPoint(camera, x, z, isle.height + 34, width, height);
    if (!base || !top || base.forward > 2200) continue;
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    ctx.fillStyle = "#27ae60";
    ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(3, top.scale * 13), 0, Math.PI * 2); ctx.fill();
  }
}
function drawCargoPad(ctx, world, camera, width, height) {
  const pad = world.cargoPad;
  const c = projectPoint(camera, pad.x, pad.z, 72, width, height);
  if (!c) return;
  const r = Math.max(8, pad.radius * c.scale);
  ctx.fillStyle = "#1565c0"; ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, c.scale * 5); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = `900 ${Math.max(13, c.scale * 34)}px system-ui`;
  ctx.textAlign = "center"; ctx.fillText("CARGO PAD", c.x, c.y + 5);
}
function drawHomeRunway(ctx, world, camera, width, height) {
  const r = world.runway, w = r.width / 2, l = r.length / 2;
  const corners = [
    projectPoint(camera, r.x - w, r.z - l, 62, width, height),
    projectPoint(camera, r.x + w, r.z - l, 62, width, height),
    projectPoint(camera, r.x + w, r.z + l, 62, width, height),
    projectPoint(camera, r.x - w, r.z + l, 62, width, height),
  ];
  polygon(ctx, corners, "#263238");
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
  for (let i = -3; i <= 3; i++) {
    const a = projectPoint(camera, r.x, r.z + i * 95 - 34, 64, width, height);
    const b = projectPoint(camera, r.x, r.z + i * 95 + 34, 64, width, height);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  const label = projectPoint(camera, r.x, r.z - l + 60, 68, width, height);
  if (label) {
    ctx.fillStyle = "#ffeb3b"; ctx.font = `900 ${Math.min(52, Math.max(15, label.scale * 42))}px system-ui`;
    ctx.textAlign = "center"; ctx.fillText("RUNWAY 36", label.x, label.y);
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
export function drawTargetRingsAndTowers(ctx, world, camera, width, height, time) {
  for (const tower of [...world.towers].sort((a, b) => b.z - a.z)) {
    const base = projectPoint(camera, tower.x, tower.z, 0, width, height);
    const top = projectPoint(camera, tower.x, tower.z, tower.height, width, height);
    if (!base || !top) continue;
    const w = Math.max(4, tower.radius * base.scale);
    ctx.fillStyle = "#455a64";
    ctx.beginPath(); ctx.moveTo(base.x - w, base.y); ctx.lineTo(base.x + w, base.y);
    ctx.lineTo(top.x + w * 0.35, top.y); ctx.lineTo(top.x - w * 0.35, top.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Math.sin(time * 6 + tower.z) > 0 ? "#ff1744" : "#ff8a80";
    ctx.beginPath(); ctx.arc(top.x, top.y, Math.max(4, top.scale * 13), 0, Math.PI * 2); ctx.fill();
  }
  const next = world.rings.find((r) => !r.passed);
  for (const ring of [...world.rings].sort((a, b) => b.z - a.z)) {
    if (ring.passed) continue;
    const c = projectPoint(camera, ring.x, ring.z, ring.altitude, width, height);
    if (!c) continue;
    const r = Math.max(10, ring.radius * c.scale);
    ctx.strokeStyle = ring.passed ? "#69f0ae88" : ring === next ? "#ffd600" : "#ff9100";
    ctx.lineWidth = Math.max(4, c.scale * 13);
    ctx.shadowColor = "#ffd600"; ctx.shadowBlur = ring === next ? 24 : 6;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    if (ring === next) {
      ctx.fillStyle = "#fff"; ctx.font = `900 ${Math.max(16, c.scale * 40)}px system-ui`;
      ctx.textAlign = "center"; ctx.fillText("▼ RING", c.x, c.y - r - 14);
    }
  }
}
export function drawCloudBank(ctx, world, camera, width, height) {
  for (const cloud of world.clouds) {
    const p = projectPoint(camera, cloud.x, cloud.z, cloud.altitude, width, height);
    if (!p || p.forward > 2600 || p.forward < 520) continue;
    const r = Math.max(8, cloud.size * p.scale * 0.42);
    ctx.fillStyle = "#ffffffc4";
    for (const [ox, oy, s] of [[-0.8, 0.1, 0.65], [0, -0.18, 1], [0.85, 0.12, 0.7]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * r, p.y + oy * r, r * s, r * s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}
