// box_face_detect.js
var _faceBox = null;

// objectdetect internals
var _odDetector = null;
var _odCanvas = null;
var _odCtx = null;

var _odFrameCount = 0;

// Tuning (matches lecture vibes)
var _OD_SCALE_FACTOR = 1.2;
var _OD_GROUP_NEIGHBORS = 1;     // grouping; 1 keeps it responsive
var _OD_STEP_SIZE = 2;           // bigger = faster, less accurate
var _OD_MIN_CONFIDENCE = 4;      // lecture mentioned using > 4

function initFaceDetection() {
  _faceBox = null;

  // Verify library availability (fails silently but keeps your app running)
  if (typeof objectdetect === "undefined") {
    console.warn("objectdetect library not found. Check index.html script paths.");
    return;
  }

  if (typeof objectdetect.detector === "undefined") {
    console.warn("objectdetect.detector not found. Library may not have loaded correctly.");
    return;
  }

  if (typeof objectdetect.frontalface === "undefined") {
    console.warn("objectdetect.frontalface not found. Classifier file may not have loaded.");
    return;
  }

  // Create an offscreen canvas that matches our processing resolution
  _odCanvas = document.createElement("canvas");
  _odCanvas.width = SRC_W;
  _odCanvas.height = SRC_H;
  _odCtx = _odCanvas.getContext("2d", { willReadFrequently: true });

  // Create the detector (Week 19 style)
  _odDetector = new objectdetect.detector(
    SRC_W,
    SRC_H,
    _OD_SCALE_FACTOR,
    objectdetect.frontalface
  );

  _odFrameCount = 0;
}

// snapshotImg is your un-mirrored snapshot (SRC_W x SRC_H)
function updateFaceDetection(snapshotImg) {
  if (_odDetector == null || _odCtx == null || snapshotImg == null) {
    return _faceBox;
  }

  // Run detection every 3 frames for speed
  _odFrameCount += 1;
  if ((_odFrameCount % 3) !== 0) {
    return _faceBox;
  }

  // Draw p5.Image into the offscreen canvas
  // p5.Image has .canvas in modern p5; if not, fall back to imageData route
  if (snapshotImg.canvas != null) {
    _odCtx.clearRect(0, 0, SRC_W, SRC_H);
    _odCtx.drawImage(snapshotImg.canvas, 0, 0, SRC_W, SRC_H);
  } else {
    // Fallback: build ImageData from pixels
    snapshotImg.loadPixels();
    var imgData = _odCtx.createImageData(SRC_W, SRC_H);
    for (var i = 0; i < imgData.data.length; i++) {
      imgData.data[i] = snapshotImg.pixels[i];
    }
    _odCtx.putImageData(imgData, 0, 0);
  }

  // Detect faces
  var rects = _odDetector.detect(_odCanvas, _OD_GROUP_NEIGHBORS, _OD_STEP_SIZE);
  if (!rects || rects.length === 0) {
    return _faceBox;
  }

  // rect format: [x, y, w, h, confidence]
  // Many builds return them sorted by confidence desc already
  var best = null;

  for (var i = 0; i < rects.length; i++) {
    var r = rects[i];
    if (r.length < 4) { continue; }

    var conf = 0;
    if (r.length >= 5) {
      conf = r[4];
    }

    if (conf >= _OD_MIN_CONFIDENCE) {
      best = r;
      break;
    }
  }

  // If none meet confidence threshold, keep previous (less jitter)
  if (best == null) {
    return _faceBox;
  }

  var x = Math.floor(best[0]);
  var y = Math.floor(best[1]);
  var w = Math.floor(best[2]);
  var h = Math.floor(best[3]);

  // Clamp to bounds
  if (x < 0) { x = 0; }
  if (y < 0) { y = 0; }
  if (x + w > SRC_W) { w = SRC_W - x; }
  if (y + h > SRC_H) { h = SRC_H - y; }

  // Reject tiny nonsense boxes
  if (w < 20 || h < 20) {
    return _faceBox;
  }

  _faceBox = { x: x, y: y, w: w, h: h };
  return _faceBox;
}
