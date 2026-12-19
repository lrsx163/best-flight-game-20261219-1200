// The courier aircraft: big chase-view plane, banking wings, spinning prop, cargo crate, shadow.
export function drawCourierAircraft(ctx, plane, width, height, time) {
  const cx = width / 2;
  const cy = height * 0.68 - plane.pitch * 90;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.72);
  drawAircraftShadow(ctx, plane);
  drawWingsAndTail(ctx, plane);
  drawFuselageAndCockpit(ctx, plane);
  drawPropeller(ctx, plane, time);
  if (plane.cargo) drawCargoCrate(ctx);
  ctx.restore();
  if (plane.stall) drawStallWarning(ctx, width);
}
function drawAircraftShadow(ctx, plane) {
  ctx.fillStyle = "#00000030";
  ctx.beginPath();
  ctx.ellipse(26, 118 + plane.altitude * 0.12, 190, 24, 0, 0, Math.PI * 2);
  ctx.fill();
}
function drawWingsAndTail(ctx, plane) {
  const wing = ctx.createLinearGradient(-330, 0, 330, 0);
  wing.addColorStop(0, "#c62828"); wing.addColorStop(0.5, "#ff7043"); wing.addColorStop(1, "#c62828");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-338, 34); ctx.lineTo(-92, -16); ctx.lineTo(92, -16); ctx.lineTo(338, 34);
  ctx.lineTo(306, 66); ctx.lineTo(-306, 66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3e0";
  ctx.fillRect(-338, 34, 58, 26); ctx.fillRect(280, 34, 58, 26);
  ctx.fillStyle = "#37474f";
  ctx.beginPath(); ctx.moveTo(-118, 76); ctx.lineTo(118, 76); ctx.lineTo(82, 104); ctx.lineTo(-82, 104); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd54f";
  ctx.beginPath(); ctx.arc(-326, 48, 10, 0, Math.PI * 2); ctx.arc(326, 48, 10, 0, Math.PI * 2); ctx.fill();
}
function drawFuselageAndCockpit(ctx, plane) {
  const body = ctx.createLinearGradient(0, -120, 0, 105);
  body.addColorStop(0, "#ffe082"); body.addColorStop(0.55, "#fb8c00"); body.addColorStop(1, "#bf360c");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -132);
  ctx.bezierCurveTo(58, -92, 66, 18, 42, 96);
  ctx.lineTo(-42, 96);
  ctx.bezierCurveTo(-66, 18, -58, -92, 0, -132);
  ctx.fill();
  ctx.fillStyle = "#123a5c";
  ctx.beginPath(); ctx.ellipse(0, -58, 34, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b3e5fc";
  ctx.beginPath(); ctx.ellipse(-11, -76, 15, 27, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#263238";
  ctx.beginPath(); ctx.arc(0, -48, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffcc80";
  ctx.beginPath(); ctx.arc(0, -52, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "900 25px system-ui"; ctx.textAlign = "center";
  ctx.fillText("SKY COURIER", 0, 42);
  ctx.font = "800 17px system-ui"; ctx.fillText("EMBER ISLES", 0, 66);
}
function drawPropeller(ctx, plane, time) {
  const angle = time * (18 + plane.throttle * 42);
  ctx.save(); ctx.translate(0, -132); ctx.rotate(angle);
  ctx.fillStyle = "#263238cc";
  ctx.beginPath(); ctx.ellipse(0, -58, 13, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 58, 13, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#eceff1";
  ctx.beginPath(); ctx.arc(0, -132, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff45"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -132, 118, 0, Math.PI * 2); ctx.stroke();
}
function drawCargoCrate(ctx) {
  ctx.fillStyle = "#6d4c41"; ctx.fillRect(-38, 92, 76, 48);
  ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 5; ctx.strokeRect(-38, 92, 76, 48);
  ctx.beginPath(); ctx.moveTo(-38, 92); ctx.lineTo(38, 140); ctx.moveTo(38, 92); ctx.lineTo(-38, 140); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "900 16px system-ui"; ctx.textAlign = "center";
  ctx.fillText("CARGO", 0, 122);
}
function drawStallWarning(ctx, width) {
  ctx.fillStyle = "#d50000"; ctx.font = "900 44px system-ui"; ctx.textAlign = "center";
  ctx.fillText("⚠ STALL — nose down / throttle up", width / 2, 196);
}
