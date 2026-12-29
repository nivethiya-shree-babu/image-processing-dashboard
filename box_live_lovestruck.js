// box_live_lovestruck.js
// Live "Lovestruck" hearts overlay using face bounding box (no FaceMesh needed)

var _loveHearts = [];
var _loveLastSpawnMs = 0;

function _loveRand(minV, maxV) {
  return minV + Math.random() * (maxV - minV);
}

function _loveClamp(v, lo, hi) {
  if (v < lo) { return lo; }
  if (v > hi) { return hi; }
  return v;
}

// UPDATED: single-shape heart (no seams during fade)
function _loveDrawHeart(x, y, s, alpha01) {
  var a = _loveClamp(alpha01, 0, 1) * 255;

  push();
  translate(x, y);
  noStroke();
  fill(255, 80, 140, a);

  // Narrower heart: reduced X spread on control points
  beginShape();
  vertex(0, s * 0.75);

  // Left side
  bezierVertex(-s * 0.70, s * 0.20, -s * 0.74, -s * 0.35, 0, -s * 0.10);

  // Right side (mirror-ish)
  bezierVertex(s * 0.66, -s * 0.35, s * 0.78, s * 0.20, 0, s * 0.75);

  endShape(CLOSE);
  pop();
}

function _loveSpawnHearts(faceBox, panelX, panelY, panelW, panelH, displayScale, count) {
  if (faceBox == null) { return; }

  var faceCx = panelX + (faceBox.x + faceBox.w * 0.5) * displayScale;
  var faceTop = panelY + (faceBox.y) * displayScale;

  // Spawn ABOVE the face box to approximate "top of head"
  var headOffset = faceBox.h * 0.35 * displayScale; // tweak: 0.25..0.55
  var headY = faceTop - headOffset;

  for (var i = 0; i < count; i++) {
    _loveHearts.push({
      x: faceCx + _loveRand(-faceBox.w * 0.30 * displayScale, faceBox.w * 0.30 * displayScale),
      y: headY + _loveRand(-10, 8),
      vx: _loveRand(-0.25, 0.25),
      vy: _loveRand(-0.9, -0.35),
      size: _loveRand(8, 14),
      life: _loveRand(28, 45),
      age: 0
    });
  }
}

function drawLiveLovestruckPanel(live, faceBox, x, y, w, h, displayScale, intensity01) {
  // draw the live frame first
  image(live, x, y, w, h);

  // [MY CODE START] Clip everything (hearts) to stay inside this panel
  push();
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(x, y, w, h);
  drawingContext.clip();
  // [MY CODE END]

  // Spawn timing (ms based, stable)
  var nowMs = millis();
  var spawnEveryMs = 240 - Math.floor(120 * _loveClamp(intensity01, 0, 1));
  if (spawnEveryMs < 80) { spawnEveryMs = 80; }

  if (nowMs - _loveLastSpawnMs >= spawnEveryMs) {
    _loveLastSpawnMs = nowMs;

    var count = 1 + Math.floor(1 * _loveClamp(intensity01, 0, 1)); // 1..2 hearts per spawn
    _loveSpawnHearts(faceBox, x, y, w, h, displayScale, count);
  }

  // Update + draw hearts
  for (var i = _loveHearts.length - 1; i >= 0; i--) {
    var p = _loveHearts[i];

    p.x += p.vx;
    p.y += p.vy;
    p.age += 1;

    var t = p.age / p.life;
    var alpha01 = 1.0 - t;

    // smoother fade (ease-out)
    alpha01 = alpha01 * alpha01;

    _loveDrawHeart(p.x, p.y, p.size, alpha01);

    if (p.age >= p.life) {
      _loveHearts.splice(i, 1);
    }
  }

  // [MY CODE START] End clip
  drawingContext.restore();
  pop();
  // [MY CODE END]
}