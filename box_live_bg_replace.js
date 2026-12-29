// box_live_bg_replace.js
// Extension 5: Live Background Replace
// - Keeps YOU (foreground) and replaces ONLY background with solid colour
// - Uses ml5 BodyPix segmentation if available
// - Robustly supports multiple ml5 output formats
// - Cleans mask (fills holes + reduces missing shoulders) + soft edges

var _stillImg = null;

// Selected background colour
var _bgRepR = 120;
var _bgRepG = 210;
var _bgRepB = 255;
var _bgRepName = "Sky";

// BodyPix model
var _bpModel = null;
var _bpReady = false;
var _bpLoading = false;

// Segmentation state
var _segBusy = false;
var _segReady = false;
var _segErr = "";
var _segStamp = 0;

// Alpha mask for person (0..255)
var _personAlpha = null;

// Cache output
var _lastOut = null;
var _lastOutKey = "";
var _lastOutStamp = -1;

function _clamp255(v) {
  if (v < 0) { return 0; }
  if (v > 255) { return 255; }
  return v;
}

function bgReplaceSetColor(r, g, b, name) {
  _bgRepR = _clamp255(r);
  _bgRepG = _clamp255(g);
  _bgRepB = _clamp255(b);
  if (name != null) { _bgRepName = "" + name; }

  _lastOut = null;
  _lastOutKey = "";
}

function bgReplaceHasBackground() {
  return _stillImg != null;
}

function bgReplaceInitModel() {
  if (_bpReady) { return; }
  if (_bpLoading) { return; }

  if (typeof ml5 === "undefined") {
    _segErr = "ml5 not found (check script include)";
    return;
  }
  if (typeof ml5.bodyPix !== "function") {
    _segErr = "BodyPix not available in this ml5 build/version";
    return;
  }

  _bpLoading = true;
  _segErr = "";

  var modelOpts = {
    multiplier: 0.75,
    outputStride: 16,
    quantBytes: 2
  };

  try {
    _bpModel = ml5.bodyPix(modelOpts, function () {
      _bpReady = true;
      _bpLoading = false;
    });
  } catch (e) {
    try {
      _bpModel = ml5.bodyPix(function () {
        _bpReady = true;
        _bpLoading = false;
      });
    } catch (e2) {
      _bpLoading = false;
      _segErr = "BodyPix init failed (see console)";
      try { console.error(e); } catch (z1) {}
      try { console.error(e2); } catch (z2) {}
    }
  }
}

// -------------------- Mask cleanup helpers --------------------

function _dilateBinary(src, W, H, radius) {
  var dst = new Uint8ClampedArray(W * H);

  for (var y = 0; y < H; y++) {
    for (var x = 0; x < W; x++) {
      var on = 0;

      for (var yy = y - radius; yy <= y + radius; yy++) {
        if (yy < 0 || yy >= H) { continue; }
        for (var xx = x - radius; xx <= x + radius; xx++) {
          if (xx < 0 || xx >= W) { continue; }
          if (src[yy * W + xx] === 1) {
            on = 1;
            break;
          }
        }
        if (on === 1) { break; }
      }

      dst[y * W + x] = on;
    }
  }

  return dst;
}

function _erodeBinary(src, W, H, radius) {
  var dst = new Uint8ClampedArray(W * H);

  for (var y = 0; y < H; y++) {
    for (var x = 0; x < W; x++) {
      var on = 1;

      for (var yy = y - radius; yy <= y + radius; yy++) {
        if (yy < 0 || yy >= H) { continue; }
        for (var xx = x - radius; xx <= x + radius; xx++) {
          if (xx < 0 || xx >= W) { continue; }
          if (src[yy * W + xx] === 0) {
            on = 0;
            break;
          }
        }
        if (on === 0) { break; }
      }

      dst[y * W + x] = on;
    }
  }

  return dst;
}

function _blurAlpha(src, W, H) {
  var dst = new Uint8ClampedArray(W * H);

  for (var y = 0; y < H; y++) {
    for (var x = 0; x < W; x++) {
      var sum = 0;
      var cnt = 0;

      for (var yy = y - 1; yy <= y + 1; yy++) {
        if (yy < 0 || yy >= H) { continue; }
        for (var xx = x - 1; xx <= x + 1; xx++) {
          if (xx < 0 || xx >= W) { continue; }
          sum += src[yy * W + xx];
          cnt += 1;
        }
      }

      dst[y * W + x] = Math.floor(sum / cnt);
    }
  }

  return dst;
}

function _buildCleanFeatherAlpha(binaryMask, W, H) {
  // Close holes (dilate then erode)
  var closed = _dilateBinary(binaryMask, W, H, 2);
  closed = _erodeBinary(closed, W, H, 2);

  // Convert to alpha
  var alpha = new Uint8ClampedArray(W * H);
  for (var i = 0; i < W * H; i++) {
    if (closed[i] === 1) { alpha[i] = 255; }
    else { alpha[i] = 0; }
  }

  // Feather edges
  var a1 = _blurAlpha(alpha, W, H);
  var a2 = _blurAlpha(a1, W, H);

  // Slight boost to semi-alpha so shoulders don’t vanish
  for (var j = 0; j < W * H; j++) {
    var v = a2[j];
    if (v > 0 && v < 255) {
      var boosted = v + 30;
      if (boosted > 255) { boosted = 255; }
      a2[j] = boosted;
    }
  }

  return a2;
}

// -------------------- NEW: robust result parsing --------------------

// Returns Uint8ClampedArray of length W*H with values 0(background) or 1(person), OR null
function _extractBinaryMask(result, W, H) {
  // Case 1: result.data (W*H)
  if (result != null && result.data != null && result.data.length === (W * H)) {
    return result.data;
  }

  // Case 2: result.segmentation.data (W*H)
  if (result != null && result.segmentation != null && result.segmentation.data != null) {
    if (result.segmentation.data.length === (W * H)) {
      return result.segmentation.data;
    }
  }

  // Case 3: ImageData-style mask (W*H*4) in different fields
  // We'll read alpha channel: alpha > 0 => person
  function fromImageData(imgDataObj) {
    if (imgDataObj == null) { return null; }
    if (imgDataObj.data == null) { return null; }
    if (imgDataObj.data.length !== (W * H * 4)) { return null; }

    var out = new Uint8ClampedArray(W * H);
    for (var i = 0; i < W * H; i++) {
      var a = imgDataObj.data[i * 4 + 3];
      if (a > 0) { out[i] = 1; }
      else { out[i] = 0; }
    }
    return out;
  }

  if (result != null && result.mask != null) {
    var m1 = fromImageData(result.mask);
    if (m1 != null) { return m1; }
  }

  if (result != null && result.personMask != null) {
    var m2 = fromImageData(result.personMask);
    if (m2 != null) { return m2; }
  }

  if (result != null && result.backgroundMask != null) {
    // backgroundMask is inverse; alpha>0 means background, so invert it
    var bg = fromImageData(result.backgroundMask);
    if (bg != null) {
      for (var k = 0; k < W * H; k++) {
        if (bg[k] === 1) { bg[k] = 0; }
        else { bg[k] = 1; }
      }
      return bg;
    }
  }

  // Nothing matched
  return null;
}

function _runSegmentationAsync() {
  if (_stillImg == null) { return; }
  if (!_bpReady) { return; }
  if (_segBusy) { return; }

  _segBusy = true;
  _segReady = false;
  _segErr = "";

  var W = _stillImg.width;
  var H = _stillImg.height;

  function onResult(err, result) {
    _segBusy = false;

    if (err != null) {
      _segErr = "Segmentation error (see console)";
      try { console.error(err); } catch (z) {}
      return;
    }

    var bin = _extractBinaryMask(result, W, H);
    if (bin == null) {
      _segErr = "Unexpected mask format";
      try { console.log("BodyPix result keys:", Object.keys(result || {})); } catch (z2) {}
      return;
    }

    _personAlpha = _buildCleanFeatherAlpha(bin, W, H);
    _segReady = true;
    _segStamp += 1;

    _lastOut = null;
    _lastOutKey = "";
    _lastOutStamp = -1;
  }

  var segOpts = {
    internalResolution: "medium",
    segmentationThreshold: 0.55,
    maxDetections: 1,
    scoreThreshold: 0.2,
    nmsRadius: 20,
    flipHorizontal: false
  };

  // Different ml5 versions support different signatures
  try {
    _bpModel.segment(_stillImg, segOpts, onResult);
  } catch (e1) {
    try {
      _bpModel.segment(_stillImg, onResult);
    } catch (e2) {
      _segBusy = false;
      _segErr = "Segment call failed (see console)";
      try { console.error(e1); } catch (z1) {}
      try { console.error(e2); } catch (z2) {}
    }
  }
}

function bgReplaceCapture(liveFrame) {
  if (liveFrame == null) { return; }

  _stillImg = liveFrame.get();
  _stillImg.loadPixels();

  _personAlpha = null;
  _segReady = false;
  _segErr = "";
  _segStamp += 1;

  _lastOut = null;
  _lastOutKey = "";
  _lastOutStamp = -1;

  if (!_bpReady) {
    bgReplaceInitModel();
  }

  if (_bpReady) {
    _runSegmentationAsync();
  }
}

function _buildOutputComposite() {
  if (_stillImg == null) { return null; }

  // If model finished loading after capture, start segmentation once
  if (_bpReady && !_segBusy && !_segReady && _personAlpha == null && _segErr === "") {
    _runSegmentationAsync();
  }

  if (!_segReady || _personAlpha == null) {
    return null;
  }

  var key = _bgRepR + "," + _bgRepG + "," + _bgRepB;
  if (_lastOut != null && _lastOutKey === key && _lastOutStamp === _segStamp) {
    return _lastOut;
  }

  var W = _stillImg.width;
  var H = _stillImg.height;

  _stillImg.loadPixels();

  var out = createImage(W, H);
  out.loadPixels();

  for (var i = 0; i < W * H; i++) {
    var p = i * 4;

    var a = _personAlpha[i];
    var invA = 255 - a;

    var fr = _stillImg.pixels[p];
    var fg = _stillImg.pixels[p + 1];
    var fb = _stillImg.pixels[p + 2];

    var br = _bgRepR;
    var bg = _bgRepG;
    var bb = _bgRepB;

    out.pixels[p]     = Math.floor((fr * a + br * invA) / 255);
    out.pixels[p + 1] = Math.floor((fg * a + bg * invA) / 255);
    out.pixels[p + 2] = Math.floor((fb * a + bb * invA) / 255);
    out.pixels[p + 3] = 255;
  }

  out.updatePixels();

  _lastOut = out;
  _lastOutKey = key;
  _lastOutStamp = _segStamp;

  return out;
}

function _drawStatusText(x, y, lines) {
  noStroke();
  fill(20);
  textSize(14);

  for (var i = 0; i < lines.length; i++) {
    text(lines[i], x + 12, y + 24 + i * 18);
  }
}

function drawLiveBgReplacePanel(liveFrame, x, y, w, h, scale) {

  var out = _buildOutputComposite();
  if (out != null) {
    image(out, x, y, w, h);
  } else {
    image(_stillImg, x, y, w, h);
  }


  if (_segBusy) {
    var m = frameCount % 45;
    var dots = ".";
    if (m >= 15 && m < 30) { dots = ".."; }
    if (m >= 30) { dots = "..."; }
    return;
  }
}