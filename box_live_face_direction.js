// box_live_face_direction.js
// Extension 3: Face Direction Arrow (stable compass)
// Backend updated: Arrow direction is based on FACE MOVEMENT (velocity) not face position offset.
// Front-end/visuals unchanged (same compass, same labels, same arrow drawing).

var _fdHasPrev = false;

// Smoothed face center (source coords)
var _fdCx = 0;
var _fdCy = 0;

// Previous smoothed center (for movement)
var _fdPrevCx = 0;
var _fdPrevCy = 0;

// Smoothed velocity (movement per frame)
var _fdVelX = 0;
var _fdVelY = 0;

// Smoothed direction vector for arrow
var _fdDirX = 1;
var _fdDirY = 0;

function _fdClamp(v, lo, hi) {
  if (v < lo) { return lo; }
  if (v > hi) { return hi; }
  return v;
}

function _fdLerp(a, b, t) {
  return a + (b - a) * t;
}

function _fdDrawArrow(x1, y1, x2, y2) {
  strokeWeight(3);
  line(x1, y1, x2, y2);

  var ang = Math.atan2(y2 - y1, x2 - x1);
  var headLen = 9;

  var hx1 = x2 - Math.cos(ang - Math.PI / 7) * headLen;
  var hy1 = y2 - Math.sin(ang - Math.PI / 7) * headLen;

  var hx2 = x2 - Math.cos(ang + Math.PI / 7) * headLen;
  var hy2 = y2 - Math.sin(ang + Math.PI / 7) * headLen;

  line(x2, y2, hx1, hy1);
  line(x2, y2, hx2, hy2);
}

function drawLiveFaceDirectionPanel(liveFrame, faceBox, x, y, w, h, scale) {
  image(liveFrame, x, y, w, h);

  // Compass anchor (fixed position) - unchanged
  var pcx = x + w - 55;
  var pcy = y + 55;

  // Always draw compass ring (stable UI) - unchanged
  noFill();
  stroke(58, 31, 45, 90);
  strokeWeight(2);
  circle(pcx, pcy, 70);

  stroke(58, 31, 45, 55);
  strokeWeight(1);
  line(pcx - 35, pcy, pcx + 35, pcy);
  line(pcx, pcy - 35, pcx, pcy + 35);

  if (faceBox == null) {
    // No face: gently drift arrow to calm "right" (unchanged behavior)
    _fdDirX = _fdLerp(_fdDirX, 1, 0.04);
    _fdDirY = _fdLerp(_fdDirY, 0, 0.04);

    _fdVelX = _fdLerp(_fdVelX, 0, 0.12);
    _fdVelY = _fdLerp(_fdVelY, 0, 0.12);

    // Renormalize
    var d0 = Math.sqrt(_fdDirX * _fdDirX + _fdDirY * _fdDirY);
    if (d0 > 0.0001) {
      _fdDirX /= d0;
      _fdDirY /= d0;
    }

    stroke(180, 25, 95, 140);
    _fdDrawArrow(pcx, pcy, pcx + _fdDirX * 18, pcy + _fdDirY * 18);

    noStroke();
    fill(58, 31, 45);
    textSize(12);
    text("Face direction (offset)", x + 10, y + 18);
    text("No face detected", x + 10, y + 34);
    return;
  }

  // Raw face center (source coords)
  var rawCx = faceBox.x + faceBox.w * 0.5;
  var rawCy = faceBox.y + faceBox.h * 0.5;

  // Smooth face center to reduce jitter (tuned: follow movement more reliably)
  var centerSmooth = 0.38;
  if (!_fdHasPrev) {
    _fdCx = rawCx;
    _fdCy = rawCy;

    _fdPrevCx = _fdCx;
    _fdPrevCy = _fdCy;

    _fdVelX = 0;
    _fdVelY = 0;

    _fdHasPrev = true;
  } else {
    _fdCx = _fdLerp(_fdCx, rawCx, centerSmooth);
    _fdCy = _fdLerp(_fdCy, rawCy, centerSmooth);
  }

  // ============================
  // Backend change: movement (velocity)
  // ============================
  var dx = _fdCx - _fdPrevCx;
  var dy = _fdCy - _fdPrevCy;

  _fdPrevCx = _fdCx;
  _fdPrevCy = _fdCy;

  // Clamp big jumps from detector jitter (tuned: allow real head movement)
  var maxStep = 20.0;
  dx = _fdClamp(dx, -maxStep, maxStep);
  dy = _fdClamp(dy, -maxStep, maxStep);

  // Sensitivity boost: detector movement can be tiny after smoothing,
  // so we scale it up to make left/right/up/down actually register.
  // (Y is usually less sensitive than X, hence a slightly higher factor.)
  var sensX = 2.0;
  var sensY = 2.4;
  dx = dx * sensX;
  dy = dy * sensY;

  // Smooth velocity (low-pass filter) (tuned: more responsive)
  var velSmooth = 0.35;
  _fdVelX = _fdLerp(_fdVelX, dx, velSmooth);
  _fdVelY = _fdLerp(_fdVelY, dy, velSmooth);

  var speed = Math.sqrt(_fdVelX * _fdVelX + _fdVelY * _fdVelY);

  // Deadzone so tiny jitter doesn't change direction (tuned: easier to trigger)
  var dead = 0.35;

  var targetDirX = _fdDirX;
  var targetDirY = _fdDirY;

  if (speed > dead) {
    targetDirX = _fdVelX / speed;
    targetDirY = _fdVelY / speed;
  } else {
    // If barely moving, keep last direction (no snapping)
    targetDirX = _fdDirX;
    targetDirY = _fdDirY;
  }

  // Smooth direction transition
  var dirSmooth = 0.15;
  _fdDirX = _fdLerp(_fdDirX, targetDirX, dirSmooth);
  _fdDirY = _fdLerp(_fdDirY, targetDirY, dirSmooth);

  // Renormalize
  var dLen = Math.sqrt(_fdDirX * _fdDirX + _fdDirY * _fdDirY);
  if (dLen > 0.0001) {
    _fdDirX /= dLen;
    _fdDirY /= dLen;
  }

  // Arrow length depends on movement speed (more speed = longer arrow)
  var arrowLen = 18;
  if (speed > dead) {
    arrowLen = _fdClamp(18 + (speed - dead) * 14, 18, 70);
  }

  var ex = pcx + _fdDirX * arrowLen;
  var ey = pcy + _fdDirY * arrowLen;

  // Draw arrow (unchanged)
  stroke(180, 25, 95);
  _fdDrawArrow(pcx, pcy, ex, ey);

  // Labels (unchanged text to avoid front-end changes)
  noStroke();
  fill(58, 31, 45);
  textSize(12);
  text("Face direction (offset)", x + 10, y + 18);
  textSize(11);
  text("Move head to steer arrow", x + 10, y + 34);
}