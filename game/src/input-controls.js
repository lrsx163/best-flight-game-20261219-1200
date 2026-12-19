// Keyboard and touch controls: bank, pitch, throttle, cargo drop, pause, start.
export function createInputControls(handlers) {
  const controls = {
    left: false, right: false, up: false, down: false,
    throttleUp: false, throttleDown: false,
  };
  const keyMap = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ShiftLeft: "throttleUp", ShiftRight: "throttleUp", KeyR: "throttleUp",
    ControlLeft: "throttleDown", ControlRight: "throttleDown", KeyF: "throttleDown",
  };
  window.addEventListener("keydown", (event) => {
    if (keyMap[event.code]) { controls[keyMap[event.code]] = true; event.preventDefault(); }
    if (event.code === "Space") { handlers.onDrop(); event.preventDefault(); }
    if (event.code === "Enter") handlers.onStart();
    if (event.code === "KeyP" || event.code === "Escape") handlers.onPause();
  });
  window.addEventListener("keyup", (event) => {
    if (keyMap[event.code]) controls[keyMap[event.code]] = false;
  });
  for (const button of document.querySelectorAll("[data-hold]")) {
    const name = button.dataset.hold;
    const on = (e) => { controls[name] = true; e.preventDefault(); };
    const off = (e) => { controls[name] = false; e.preventDefault(); };
    button.addEventListener("pointerdown", on);
    button.addEventListener("pointerup", off);
    button.addEventListener("pointerleave", off);
    button.addEventListener("pointercancel", off);
  }
  document.getElementById("touch-drop")?.addEventListener("click", handlers.onDrop);
  document.getElementById("touch-pause")?.addEventListener("click", handlers.onPause);
  document.getElementById("flight-canvas")?.addEventListener("pointerdown", handlers.onCanvasTap);
  return controls;
}
