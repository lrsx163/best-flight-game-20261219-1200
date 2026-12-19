// The courier aircraft: compact rear chase view, banking wings, tail fin, prop, cargo, shadow.
// The plane stays low in frame so the next ring, cargo pad or runway remains visible ahead.
export function drawCourierAircraft(ctx, plane, width, height, time) {
  const cx = width / 2 - plane.bank * 26;
  const cy = height * 0.705 - plane.pitch * 64;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.58);
  ctx.scale(0.72, 0.72);
  drawAircraftShadow(ctx, plane);
  drawSpeedLines(ctx, plane, time);
  drawWingsAndTail(ctx, plane);
  drawFuselageAndCockpit(ctx, plane);
  drawPropeller(ctx, plane, time);
  if (plane.cargo) drawCargoCrate(ctx);
  ctx.restore();
  if (plane.stall) drawStallWarning(ctx, width);
}
function drawAircraftShadow(ctx, plane) {
  ctx.fillStyle = "#0000002e";
  ctx.beginPath();
  ctx.ellipse(34, 132 + plane.altitude * 0.1, 178, 22, 0, 0, Math.PI * 2);
  ctx.fill();
}
function drawSpeedLines(ctx, plane, time) {
  if (plane.throttle < 0.72) return;
  ctx.strokeStyle = "#ffffff66";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const y = -42 + Math.floor(i / 2) * 48;
    const slide = (time * 260 + i * 47) % 90;
    ctx.beginPath();
    ctx.moveTo(side * (300 + slide), y);
    ctx.lineTo(side * (372 + slide), y + 8);
    ctx.stroke();
  }
}
function drawWingsAndTail(ctx, plane) {
  const wing = ctx.createLinearGradient(-330, 0, 330, 0);
  wing.addColorStop(0, "#b71c1c"); wing.addColorStop(0.5, "#ff7043"); wing.addColorStop(1, "#b71c1c");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-338, 28); ctx.lineTo(-92, -18); ctx.lineTo(92, -18); ctx.lineTo(338, 28);
  ctx.lineTo(302, 62); ctx.lineTo(-302, 62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3e0";
  ctx.fillRect(-338, 28, 58, 26); ctx.fillRect(280, 28, 58, 26);
  ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-300, 55); ctx.lineTo(-96, 8); ctx.moveTo(300, 55); ctx.lineTo(96, 8); ctx.stroke();
  // Navigation lights: red port, green starboard, readable even in the small cells.
  ctx.fillStyle = "#ff1744"; ctx.beginPath(); ctx.arc(-326, 42, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#00e676"; ctx.beginPath(); ctx.arc(326, 42, 11, 0, Math.PI * 2); ctx.fill();
  // Horizontal stabilizer and tall tail fin nearest the chase camera.
  ctx.fillStyle = "#37474f";
  ctx.beginPath(); ctx.moveTo(-132, 92); ctx.lineTo(132, 92); ctx.lineTo(88, 122); ctx.lineTo(-88, 122); ctx.closePath(); ctx.fill();
  const fin = ctx.createLinearGradient(0, 18, 0, 128);
  fin.addColorStop(0, "#ffd54f"); fin.addColorStop(1, "#ef6c00");
  ctx.fillStyle = fin;
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(34, 112); ctx.lineTo(-34, 112); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#123a5c"; ctx.font = "900 25px system-ui"; ctx.textAlign = "center";
  ctx.fillText("36", 0, 96);
}
function drawFuselageAndCockpit(ctx, plane) {
  const body = ctx.createLinearGradient(0, -150, 0, 112);
  body.addColorStop(0, "#ffe082"); body.addColorStop(0.55, "#fb8c00"); body.addColorStop(1, "#bf360c");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -150);
  ctx.bezierCurveTo(48, -116, 58, -8, 38, 104);
  ctx.lineTo(-38, 104);
  ctx.bezierCurveTo(-58, -8, -48, -116, 0, -150);
  ctx.fill();
  ctx.strokeStyle = "#8d3b12"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = "#123a5c";
  ctx.beginPath(); ctx.ellipse(0, -66, 31, 50, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b3e5fc";
  ctx.beginPath(); ctx.ellipse(-10, -84, 13, 25, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#263238";
  ctx.beginPath(); ctx.arc(0, -54, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffcc80";
  ctx.beginPath(); ctx.arc(0, -58, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "900 21px system-ui"; ctx.textAlign = "center";
  ctx.fillText("SKY COURIER", 0, 34);
}
function drawPropeller(ctx, plane, time) {
  const angle = time * (18 + plane.throttle * 42);
  ctx.save(); ctx.translate(0, -150); ctx.rotate(angle);
  ctx.fillStyle = "#263238cc";
  ctx.beginPath(); ctx.ellipse(0, -48, 11, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 48, 11, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#eceff1";
  ctx.beginPath(); ctx.arc(0, -150, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff38"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -150, 100, 0, Math.PI * 2); ctx.stroke();
}
function drawCargoCrate(ctx) {
  ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-28, 58); ctx.lineTo(-34, 92); ctx.moveTo(28, 58); ctx.lineTo(34, 92); ctx.stroke();
  ctx.fillStyle = "#6d4c41"; ctx.fillRect(-38, 92, 76, 46);
  ctx.strokeRect(-38, 92, 76, 46);
  ctx.beginPath(); ctx.moveTo(-38, 92); ctx.lineTo(38, 138); ctx.moveTo(38, 92); ctx.lineTo(-38, 138); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "900 16px system-ui"; ctx.textAlign = "center";
  ctx.fillText("CARGO", 0, 121);
}
function drawStallWarning(ctx, width) {
  ctx.fillStyle = "#d50000e8";
  ctx.beginPath(); ctx.roundRect(width / 2 - 330, 252, 660, 58, 16); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = "900 36px system-ui"; ctx.textAlign = "center";
  ctx.fillText("⚠ STALL — nose down / throttle up", width / 2, 291);
}
