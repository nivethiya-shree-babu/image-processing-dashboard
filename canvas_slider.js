// canvas_slider.js
function clampValue(v, lo, hi) {
  if (v < lo) { return lo; }
  if (v > hi) { return hi; }
  return v;
}

function CanvasSlider(minV, maxV, startV, stepV) {
  this.minV = minV;
  this.maxV = maxV;
  this.value = startV;
  this.stepV = stepV;

  this.x = 0;
  this.y = 0;
  this.w = 200;
  this.h = 16;

  this.knobR = 9;
  this.dragging = false;

  this.label = "";
}

CanvasSlider.prototype.setRect = function(x, y, w, h) {
  this.x = x;
  this.y = y;
  this.w = w;
  this.h = h;
};

CanvasSlider.prototype.setLabel = function(label) {
  this.label = label;
};

CanvasSlider.prototype.getValue = function() {
  return this.value;
};

CanvasSlider.prototype.setValueFromMouse = function(mx) {
  // Map mouse X to [0..1] along track
  var t = (mx - this.x) / this.w;
  t = clampValue(t, 0, 1);

  var raw = this.minV + t * (this.maxV - this.minV);

  // Snap to stepV (no ternary)
  var snapped = raw;
  if (this.stepV > 0) {
    snapped = Math.round(raw / this.stepV) * this.stepV;
  }

  this.value = clampValue(snapped, this.minV, this.maxV);
};

CanvasSlider.prototype.isMouseOverKnob = function(mx, my) {
  var kx = this.getKnobX();
  var ky = this.y + this.h / 2;
  var dx = mx - kx;
  var dy = my - ky;
  return (dx * dx + dy * dy) <= (this.knobR * this.knobR * 2);
};

CanvasSlider.prototype.isMouseOverTrack = function(mx, my) {
  return mx >= this.x && mx <= this.x + this.w && my >= this.y && my <= this.y + this.h;
};

CanvasSlider.prototype.getKnobX = function() {
  var t = (this.value - this.minV) / (this.maxV - this.minV);
  return this.x + t * this.w;
};

CanvasSlider.prototype.mousePressed = function(mx, my) {
  if (this.isMouseOverKnob(mx, my) || this.isMouseOverTrack(mx, my)) {
    this.dragging = true;
    this.setValueFromMouse(mx);
    return true;
  }
  return false;
};

CanvasSlider.prototype.mouseDragged = function(mx, my) {
  if (this.dragging) {
    this.setValueFromMouse(mx);
    return true;
  }
  return false;
};

CanvasSlider.prototype.mouseReleased = function() {
  this.dragging = false;
};

CanvasSlider.prototype.draw = function() {
  // Track
  noStroke();
  fill(255, 255, 255, 140);
  rect(this.x, this.y + this.h / 2 - 3, this.w, 6, 6);

  // Filled part
  fill(255, 105, 180, 160);
  rect(this.x, this.y + this.h / 2 - 3, this.getKnobX() - this.x, 6, 6);

  // Knob
  stroke(176, 18, 87, 160);
  strokeWeight(1);
  fill(255, 240, 246);
  circle(this.getKnobX(), this.y + this.h / 2, this.knobR * 2);

  noStroke();

  // Label + value
  fill(58, 31, 45);
  textSize(12);

  var txt = "";
  if (this.label.length > 0) {
    txt = this.label + ": " + Math.round(this.value);
  } else {
    txt = "" + Math.round(this.value);
  }
  text(txt, this.x, this.y - 4 );
};
