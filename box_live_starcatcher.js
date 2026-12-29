// box_live_starcatcher.js
// Extension 2: Star Catcher (stars + bombs)
// - Click inside panel to start
// - Basket follows the *middle of detected face*
// - Catching a bomb triggers a flash-bang inside the panel, then returns to intro
// - Close button appears top-right once the game starts (play/boom)
// - During INTRO: no face tracking, no basket
// - Items never draw outside the panel (spawn inside + clip drawing + remove at edges)
// - Collision works (item coords converted to canvas coords)
// - Basket smoothing enabled
// - Game-random spawning (lanes + no bomb streaks + spacing + reachability)
// - NEW: bigger "explosive" flashbang (white blast + shockwave + sparks + panel-only shake)

var _starCatcher = {
  state: "intro", // "intro" | "play" | "boom"
  lastRect: { x: 0, y: 0, w: 0, h: 0 },

  // Score
  score: 0,

  items: [],
  lastSpawnMs: 0,

  nextSpawnDelayMs: 520,
  lastWasBomb: false,

  boomLeft: 0,
  boomShake: 0, // NEW

  basket: { x: 0, y: 0, w: 52, h: 18 },
  basketInit: false,
  targetX: 0,
  targetY: 0,

  maxItems: 28
};

function starCatcherIsActive() {
  if (_starCatcher.state === "intro") { return false; }
  return true;
}

function starCatcherResetToIntro() {
  _starCatcher.state = "intro";
  _starCatcher.items = [];
  _starCatcher.lastSpawnMs = 0;
  _starCatcher.nextSpawnDelayMs = 520;
  _starCatcher.lastWasBomb = false;

  _starCatcher.score = 0;

  _starCatcher.boomLeft = 0;
  _starCatcher.boomShake = 0;

  _starCatcher.basketInit = false;
}

function starCatcherStartGame() {
  _starCatcher.state = "play";
  _starCatcher.items = [];
  _starCatcher.lastSpawnMs = 0;
  _starCatcher.nextSpawnDelayMs = 520;
  _starCatcher.lastWasBomb = false;

  // Always start at 0
  _starCatcher.score = 0;

  _starCatcher.boomLeft = 0;
  _starCatcher.boomShake = 0;

  _starCatcher.basketInit = false;
}

function _starGetCloseRectCanvas() {
  var r = _starCatcher.lastRect;
  var pad = 8;
  var size = 16;
  return { x: r.x + r.w - pad - size, y: r.y + pad, w: size, h: size };
}

function _starPointInRect(px, py, rr) {
  if (px < rr.x) { return false; }
  if (px > rr.x + rr.w) { return false; }
  if (py < rr.y) { return false; }
  if (py > rr.y + rr.h) { return false; }
  return true;
}

function starCatcherOnClickCanvas(mx, my) {
  var r = _starCatcher.lastRect;
  var insidePanel = (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h);
  if (!insidePanel) { return; }

  if (_starCatcher.state !== "intro") {
    var closeR = _starGetCloseRectCanvas();
    if (_starPointInRect(mx, my, closeR)) {
      starCatcherResetToIntro();
      return;
    }
  }

  if (_starCatcher.state === "intro") {
    starCatcherStartGame();
  }
}

// ---------- Spawn helpers ----------

function _starPickLaneX(w, r) {
  var lanes = 6;
  var laneW = w / lanes;
  var laneIndex = floor(random(0, lanes));

  var cx = (laneIndex + 0.5) * laneW;
  var drift = random(-laneW * 0.18, laneW * 0.18);
  var x = cx + drift;

  var minX = r + 6;
  var maxX = w - r - 6;
  if (x < minX) { x = minX; }
  if (x > maxX) { x = maxX; }

  return x;
}

function _starTooCloseToOthers(newX, newY, newR) {
  for (var i = 0; i < _starCatcher.items.length; i++) {
    var it = _starCatcher.items[i];
    if (it.y > 0.35 * _starCatcher.lastRect.h) { continue; }

    var dx = it.x - newX;
    var dy = it.y - newY;
    var d2 = dx * dx + dy * dy;

    var minD = (it.r + newR) * 2.2;
    if (d2 < minD * minD) { return true; }
  }
  return false;
}

function _starIsReachable(newX, fallSpeed, h) {
  var basketX = _starCatcher.basket.x - _starCatcher.lastRect.x;
  var dist = abs(newX - basketX);

  var targetY = 0.55 * h;
  var startY = 12;
  var frames = (targetY - startY) / fallSpeed;
  if (frames < 1) { frames = 1; }

  var pxPerFrame = 6.0;
  var maxMove = frames * pxPerFrame;

  if (dist <= maxMove) { return true; }
  return false;
}

function _starScheduleNextSpawn() {
  _starCatcher.nextSpawnDelayMs = random(420, 700);
}

function _starSpawnItem(w, h) {
  if (_starCatcher.items.length >= _starCatcher.maxItems) { return; }

  var isBomb = false;
  if (_starCatcher.lastWasBomb) {
    isBomb = false;
  } else {
    if (random(1) < 0.22) { isBomb = true; }
  }

  var radius = 10;
  if (isBomb) { radius = 12; }

  var itemType = "star";
  if (isBomb) { itemType = "bomb"; }

  var spawnY = radius + 2;

  var x = _starPickLaneX(w, radius);

  var vy = random(1.6, 3.0);
  if (isBomb) { vy = random(1.4, 2.6); }

  var tries = 0;
  while (tries < 6) {
    var clumpy = _starTooCloseToOthers(x, spawnY, radius);
    var reachable = _starIsReachable(x, vy, h);

    if (!clumpy && reachable) { break; }

    x = _starPickLaneX(w, radius);
    tries = tries + 1;
  }

  var item = { type: itemType, x: x, y: spawnY, r: radius, vy: vy };
  _starCatcher.items.push(item);

  _starCatcher.lastWasBomb = isBomb;
  _starScheduleNextSpawn();
}

// ---------- Basket smoothing + clamp ----------

function _starClampBasketToPanel(bx, by, x, y) {
  var halfW = _starCatcher.basket.w * 0.5;

  if (bx < x + halfW) { bx = x + halfW; }
  if (bx > x + _starCatcher.lastRect.w - halfW) {
    bx = x + halfW + (_starCatcher.lastRect.w - (halfW * 2));
  }

  var minY = y + 12;
  var maxY = y + _starCatcher.lastRect.h - 12;
  if (by < minY) { by = minY; }
  if (by > maxY) { by = maxY; }

  return { x: bx, y: by };
}

function _starUpdateBasket(faceBox, x, y, scale) {
  var bx = x + _starCatcher.lastRect.w * 0.5;
  var by = y + _starCatcher.lastRect.h * 0.5;

  if (faceBox != null) {
    var cx = (faceBox.x + (faceBox.w * 0.5)) * scale;
    var cy = (faceBox.y + (faceBox.h * 0.5)) * scale;
    bx = x + cx;
    by = y + cy;
  }

  var clamped = _starClampBasketToPanel(bx, by, x, y);
  _starCatcher.targetX = clamped.x;
  _starCatcher.targetY = clamped.y;

  if (!_starCatcher.basketInit) {
    _starCatcher.basketInit = true;
    _starCatcher.basket.x = _starCatcher.targetX;
    _starCatcher.basket.y = _starCatcher.targetY;
    return;
  }

  var a = 0.28;
  _starCatcher.basket.x = _starCatcher.basket.x + (_starCatcher.targetX - _starCatcher.basket.x) * a;
  _starCatcher.basket.y = _starCatcher.basket.y + (_starCatcher.targetY - _starCatcher.basket.y) * a;
}

// ---------- Collision + drawing ----------

function _starHitBasket(itCanvas) {
  var b = _starCatcher.basket;

  var left = b.x - b.w * 0.5;
  var right = b.x + b.w * 0.5;
  var top = b.y - b.h * 0.5;
  var bottom = b.y + b.h * 0.5;

  var cx = itCanvas.x;
  var cy = itCanvas.y;

  var closestX = cx;
  if (closestX < left) { closestX = left; }
  if (closestX > right) { closestX = right; }

  var closestY = cy;
  if (closestY < top) { closestY = top; }
  if (closestY > bottom) { closestY = bottom; }

  var dx = cx - closestX;
  var dy = cy - closestY;
  return (dx * dx + dy * dy) <= (itCanvas.r * itCanvas.r);
}

function _starDrawBasket() {
  var b = _starCatcher.basket;
  var left = b.x - b.w * 0.5;
  var top = b.y - b.h * 0.5;

  noStroke();
  fill(255, 250, 251);
  rect(left, top, b.w, b.h, 8);

  stroke(58, 31, 45);
  strokeWeight(2);
  noFill();
  rect(left + 2, top + 2, b.w - 4, b.h - 4, 7);
  noStroke();
}

function _starDrawStar(it) {
  push();
  translate(it.x, it.y);
  noStroke();
  fill(255, 214, 0);

  beginShape();
  var spikes = 5;
  var outerR = it.r;
  var innerR = it.r * 0.45;
  for (var i = 0; i < spikes * 2; i++) {
    var ang = (PI / spikes) * i;
    var rr = outerR;
    if (i % 2 === 1) { rr = innerR; }
    vertex(cos(ang - HALF_PI) * rr, sin(ang - HALF_PI) * rr);
  }
  endShape(CLOSE);

  pop();
}

function _starDrawBomb(it) {
  noStroke();
  fill(40);
  circle(it.x, it.y, it.r * 2);
  fill(90);
  circle(it.x - it.r * 0.35, it.y - it.r * 0.25, it.r * 0.55);

  stroke(58, 31, 45);
  strokeWeight(2);
  noFill();
  arc(it.x + it.r * 0.2, it.y - it.r * 0.9, it.r * 1.2, it.r * 1.2, PI, TWO_PI);
  noStroke();

  fill(255, 105, 180);
  circle(it.x + it.r * 0.8, it.y - it.r * 1.0, 4);
}

function _starDrawIntro(x, y, w, h) {
  noStroke();
  fill(255, 250, 251);
  rect(x, y, w, h);

  fill(58, 31, 45);
  textAlign(CENTER, CENTER);

  textSize(16);
  text("Catch the stars", x + w * 0.5, y + h * 0.36);

  textSize(12);
  text("Beware of the bombs", x + w * 0.5, y + h * 0.48);

  textSize(11);
  text("Click to start (at your own risk)", x + w * 0.5, y + h * 0.64);

  textAlign(LEFT, BASELINE);
}

function _starTriggerBoom() {
  _starCatcher.state = "boom";
  _starCatcher.boomLeft = 18;     // NEW: slightly longer for drama
  _starCatcher.boomShake = 10;    // NEW: initial shake power
  _starCatcher.items = [];
}

// NEW: more explosive overlay
function _starDrawBoomOverlay(x, y, w, h) {
  var total = 18;
  var t = _starCatcher.boomLeft;
  var age = total - t; // 0..total
  var p = age / total;

  // 1) two-frame pure white blast
  if (age <= 1) {
    noStroke();
    fill(255);
    rect(x, y, w, h);
  } else {
    // bright fade after the first blast
    var a = 220 * (1.0 - p);
    if (a < 0) { a = 0; }
    noStroke();
    fill(255, 255, 255, a);
    rect(x, y, w, h);
  }

  // 2) shockwave ring (thicker early, thinner later)
  var rr = (min(w, h) * 0.12) + p * (min(w, h) * 0.80);
  var ringA = 240 * (1.0 - p);
  if (ringA < 0) { ringA = 0; }

  noFill();
  stroke(255, 105, 180, ringA);
  var sw = 10 * (1.0 - p) + 2;
  strokeWeight(sw);
  circle(x + w * 0.5, y + h * 0.5, rr * 2);

  // inner ring
  stroke(58, 31, 45, ringA * 0.55);
  strokeWeight(sw * 0.55);
  circle(x + w * 0.5, y + h * 0.5, rr * 1.3);

  noStroke();

  // 3) sparks/shards (short pink lines radiating)
  var sparks = 12;
  var sparkA = 220 * (1.0 - p);
  if (sparkA < 0) { sparkA = 0; }

  stroke(255, 105, 180, sparkA);
  strokeWeight(3);

  for (var i = 0; i < sparks; i++) {
    var ang = (TWO_PI / sparks) * i + p * 1.2;
    var len1 = rr * 0.45;
    var len2 = rr * 0.70;

    var x1 = x + w * 0.5 + cos(ang) * len1;
    var y1 = y + h * 0.5 + sin(ang) * len1;

    var x2 = x + w * 0.5 + cos(ang) * len2;
    var y2 = y + h * 0.5 + sin(ang) * len2;

    line(x1, y1, x2, y2);
  }

  noStroke();
}

function _starDrawCloseButton() {
  if (_starCatcher.state === "intro") { return; }

  var rr = _starGetCloseRectCanvas();

  noStroke();
  fill(255, 250, 251, 210);
  rect(rr.x, rr.y, rr.w, rr.h, 5);

  stroke(58, 31, 45);
  strokeWeight(2);
  line(rr.x + 4, rr.y + 4, rr.x + rr.w - 4, rr.y + rr.h - 4);
  line(rr.x + rr.w - 4, rr.y + 4, rr.x + 4, rr.y + rr.h - 4);
  noStroke();
}

function _starDrawScoreLabel(x, y, w, h) {
  var label = "Star count: " + _starCatcher.score;

  var pad = 8;

  // Just text, no background strip
  noStroke();
  fill(58, 31, 45);
  textAlign(LEFT, BOTTOM);
  textSize(12);

  // Place it near the bottom-left of the panel
  text(label, x + pad, y + h - 4);

  // Restore default-ish alignment
  textAlign(LEFT, BASELINE);
}

function _starBeginClip(x, y, w, h) {
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(x, y, w, h);
  drawingContext.clip();
}

function _starEndClip() {
  drawingContext.restore();
}

function drawLiveStarCatcherPanel(frame, faceBox, x, y, w, h, scale) {
  _starCatcher.lastRect.x = x;
  _starCatcher.lastRect.y = y;
  _starCatcher.lastRect.w = w;
  _starCatcher.lastRect.h = h;

  if (_starCatcher.state === "intro") {
    _starBeginClip(x, y, w, h);
    _starDrawIntro(x, y, w, h);
    _starDrawScoreLabel(x, y, w, h);
    _starEndClip();
    return;
  }

  _starBeginClip(x, y, w, h);

  // NEW: panel-only shake during boom
  var shakeX = 0;
  var shakeY = 0;
  if (_starCatcher.state === "boom" && _starCatcher.boomShake > 0) {
    shakeX = random(-_starCatcher.boomShake, _starCatcher.boomShake);
    shakeY = random(-_starCatcher.boomShake, _starCatcher.boomShake);

    // decay shake each frame
    _starCatcher.boomShake = _starCatcher.boomShake * 0.72;
    if (_starCatcher.boomShake < 0.35) { _starCatcher.boomShake = 0; }
  }

  // apply shake by shifting drawing (still clipped)
  push();
  translate(shakeX, shakeY);

  _starUpdateBasket(faceBox, x, y, scale);

  if (frame != null) {
    push();
    tint(255, 120);
    image(frame, x, y, w, h);
    pop();
  } else {
    noStroke();
    fill(255, 250, 251);
    rect(x, y, w, h);
  }

  if (_starCatcher.state === "play") {
    var now = millis();
    if (_starCatcher.lastSpawnMs === 0) {
      _starCatcher.lastSpawnMs = now;
      _starScheduleNextSpawn();
    }

    if (now - _starCatcher.lastSpawnMs > _starCatcher.nextSpawnDelayMs) {
      _starCatcher.lastSpawnMs = now;
      _starSpawnItem(w, h);
    }

    for (var i = _starCatcher.items.length - 1; i >= 0; i--) {
      var it = _starCatcher.items[i];
      it.y = it.y + it.vy;

      var itCanvas = { type: it.type, x: x + it.x, y: y + it.y, r: it.r };

      var hit = _starHitBasket(itCanvas);
      if (hit) {
        if (it.type === "bomb") {
          _starTriggerBoom();
          break;
        } else {
          _starCatcher.score = _starCatcher.score + 1;
          _starCatcher.items.splice(i, 1);
          continue;
        }
      }

      if (it.y + it.r >= h) {
        _starCatcher.items.splice(i, 1);
        continue;
      }
    }
  }

  for (var j = 0; j < _starCatcher.items.length; j++) {
    var it2 = _starCatcher.items[j];
    var px = x + it2.x;
    var py = y + it2.y;

    var drawObj = { type: it2.type, x: px, y: py, r: it2.r };

    if (drawObj.type === "star") { _starDrawStar(drawObj); }
    else { _starDrawBomb(drawObj); }
  }

  _starDrawBasket();

  // Score label always visible during play/boom
  _starDrawScoreLabel(x, y, w, h);

  if (_starCatcher.state === "boom") {
    _starDrawBoomOverlay(x, y, w, h);
    _starCatcher.boomLeft = _starCatcher.boomLeft - 1;
    if (_starCatcher.boomLeft <= 0) {
      starCatcherResetToIntro();
    }
  }

  _starDrawCloseButton();

  pop(); // end translate(shake)

  _starEndClip();
}