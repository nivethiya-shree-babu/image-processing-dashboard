// utils_pixels.js
function clamp255(v) {
  if (v < 0) { return 0; }
  if (v > 255) { return 255; }
  return Math.round(v);
}

function pxIndex(x, y, w) {
  return (x + y * w) * 4;
}

function drawPanelFrame(x, y, w, h, title) {
  // Title only (no frame)
  noStroke();
  fill(150, 20, 80);
  textSize(12);
  text(title, x, y + 12);
}

