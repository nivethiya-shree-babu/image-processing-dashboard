// box_cartoon.js
// Cartoon Mosaic (Edge-aware adaptive mosaic)
// - Computes Sobel-like edge magnitude
// - Uses small blocks near edges, large blocks in flat regions
// - Optional tile outlines
// - CACHED for snapshot usage
// - LIVE wrapper provided (recompute every N frames to avoid freezing)
//
// Public functions:
//   makeBoxCartoonMosaic(img, smallBlock, bigBlock, edgeThr, outlineStrength)
//   makeBoxCartoonMosaicLive(img, smallBlock, bigBlock, edgeThr, outlineStrength, updateEveryNFrames)
//
// Backwards compatibility (optional):
//   makeBoxAdaptiveMosaic(...) -> calls makeBoxCartoonMosaic(...)

var _cmCacheImgRef = null;
var _cmCacheKey = "";
var _cmCacheOut = null;

// Live cache (so it doesn't recompute every frame)
var _cmLiveKey = "";
var _cmLiveOut = null;
var _cmLiveLastFrameDone = -999;

function _cmClampInt(v, lo, hi) {
  if (v < lo) { return lo; }
  if (v > hi) { return hi; }
  return v;
}

function _cmClamp255(v) {
  if (v < 0) { return 0; }
  if (v > 255) { return 255; }
  return v;
}

function _cmAbs(v) {
  if (v < 0) { return -v; }
  return v;
}

function _cmComputeIntensity(img, W, H) {
  var I = new Array(W * H);
  img.loadPixels();

  for (var y = 0; y < H; y++) {
    for (var x = 0; x < W; x++) {
      var idx = (y * W + x) * 4;
      var r = img.pixels[idx];
      var g = img.pixels[idx + 1];
      var b = img.pixels[idx + 2];
      I[y * W + x] = (0.299 * r) + (0.587 * g) + (0.114 * b);
    }
  }
  return I;
}

function _cmGetI(I, W, H, x, y) {
  if (x < 0) { x = 0; }
  if (y < 0) { y = 0; }
  if (x >= W) { x = W - 1; }
  if (y >= H) { y = H - 1; }
  return I[y * W + x];
}

function _cmComputeEdgeMag(I, W, H) {
  var E = new Array(W * H);

  for (var y = 0; y < H; y++) {
    for (var x = 0; x < W; x++) {
      var gx =
        (-1 * _cmGetI(I, W, H, x - 1, y - 1)) + (0 * _cmGetI(I, W, H, x, y - 1)) + (1 * _cmGetI(I, W, H, x + 1, y - 1)) +
        (-2 * _cmGetI(I, W, H, x - 1, y))     + (0 * _cmGetI(I, W, H, x, y))     + (2 * _cmGetI(I, W, H, x + 1, y)) +
        (-1 * _cmGetI(I, W, H, x - 1, y + 1)) + (0 * _cmGetI(I, W, H, x, y + 1)) + (1 * _cmGetI(I, W, H, x + 1, y + 1));

      var gy =
        (-1 * _cmGetI(I, W, H, x - 1, y - 1)) + (-2 * _cmGetI(I, W, H, x, y - 1)) + (-1 * _cmGetI(I, W, H, x + 1, y - 1)) +
        (0 * _cmGetI(I, W, H, x - 1, y))      + (0 * _cmGetI(I, W, H, x, y))      + (0 * _cmGetI(I, W, H, x + 1, y)) +
        (1 * _cmGetI(I, W, H, x - 1, y + 1))  + (2 * _cmGetI(I, W, H, x, y + 1))  + (1 * _cmGetI(I, W, H, x + 1, y + 1));

      var mag = _cmAbs(gx) + _cmAbs(gy);

      // Scale into ~0..255
      mag = mag / 8.0;
      if (mag > 255) { mag = 255; }
      if (mag < 0) { mag = 0; }

      E[y * W + x] = mag;
    }
  }

  return E;
}

// Core compute (one-shot)
function _cmComputeCartoonMosaicOnce(img, smallBlock, bigBlock, edgeThr, outlineStrength) {
  if (img == null) { return null; }

  if (smallBlock == null) { smallBlock = 4; }
  if (bigBlock == null) { bigBlock = 12; }
  if (edgeThr == null) { edgeThr = 55; }
  if (outlineStrength == null) { outlineStrength = 30; }

  if (smallBlock < 2) { smallBlock = 2; }
  if (bigBlock < smallBlock) { bigBlock = smallBlock; }
  if (bigBlock > 40) { bigBlock = 40; }

  if (edgeThr < 0) { edgeThr = 0; }
  if (edgeThr > 255) { edgeThr = 255; }

  if (outlineStrength < 0) { outlineStrength = 0; }
  if (outlineStrength > 255) { outlineStrength = 255; }

  var W = img.width;
  var H = img.height;

  var I = _cmComputeIntensity(img, W, H);
  var E = _cmComputeEdgeMag(I, W, H);

  img.loadPixels();

  var out = createImage(W, H);
  out.loadPixels();

  var filled = new Array(W * H);
  for (var i = 0; i < filled.length; i++) { filled[i] = 0; }

  function blockHasEdge(x0, y0, x1, y1) {
    for (var yy = y0; yy < y1; yy++) {
      for (var xx = x0; xx < x1; xx++) {
        if (E[yy * W + xx] >= edgeThr) {
          return true;
        }
      }
    }
    return false;
  }

  function blockAvgRGB(x0, y0, x1, y1) {
    var sumR = 0;
    var sumG = 0;
    var sumB = 0;
    var n = 0;

    for (var yy = y0; yy < y1; yy++) {
      var row = yy * W * 4;
      for (var xx = x0; xx < x1; xx++) {
        var idx = row + xx * 4;
        sumR += img.pixels[idx];
        sumG += img.pixels[idx + 1];
        sumB += img.pixels[idx + 2];
        n++;
      }
    }

    if (n <= 0) { n = 1; }
    return {
      r: Math.round(sumR / n),
      g: Math.round(sumG / n),
      b: Math.round(sumB / n)
    };
  }

  function paintBlock(x0, y0, x1, y1, rgb, doOutline) {
    for (var yy = y0; yy < y1; yy++) {
      var row = yy * W * 4;
      for (var xx = x0; xx < x1; xx++) {
        filled[yy * W + xx] = 1;

        var idx = row + xx * 4;
        out.pixels[idx] = rgb.r;
        out.pixels[idx + 1] = rgb.g;
        out.pixels[idx + 2] = rgb.b;
        out.pixels[idx + 3] = 255;
      }
    }

    if (!doOutline) { return; }

    var or = _cmClamp255(rgb.r - outlineStrength);
    var og = _cmClamp255(rgb.g - outlineStrength);
    var ob = _cmClamp255(rgb.b - outlineStrength);

    // top + bottom
    for (var xx2 = x0; xx2 < x1; xx2++) {
      var idxT = (y0 * W + xx2) * 4;
      var idxB = ((y1 - 1) * W + xx2) * 4;
      out.pixels[idxT] = or; out.pixels[idxT + 1] = og; out.pixels[idxT + 2] = ob; out.pixels[idxT + 3] = 255;
      out.pixels[idxB] = or; out.pixels[idxB + 1] = og; out.pixels[idxB + 2] = ob; out.pixels[idxB + 3] = 255;
    }

    // left + right
    for (var yy2 = y0; yy2 < y1; yy2++) {
      var idxL = (yy2 * W + x0) * 4;
      var idxR = (yy2 * W + (x1 - 1)) * 4;
      out.pixels[idxL] = or; out.pixels[idxL + 1] = og; out.pixels[idxL + 2] = ob; out.pixels[idxL + 3] = 255;
      out.pixels[idxR] = or; out.pixels[idxR + 1] = og; out.pixels[idxR + 2] = ob; out.pixels[idxR + 3] = 255;
    }
  }

  for (var y = 0; y < H; y++) {
    for (var x = 0; x < W; x++) {
      if (filled[y * W + x] === 1) { continue; }

      var bs = bigBlock;

      var x1b = _cmClampInt(x + bs, 0, W);
      var y1b = _cmClampInt(y + bs, 0, H);

      if (blockHasEdge(x, y, x1b, y1b)) {
        bs = smallBlock;
      }

      var x1 = _cmClampInt(x + bs, 0, W);
      var y1 = _cmClampInt(y + bs, 0, H);

      var rgb = blockAvgRGB(x, y, x1, y1);
      paintBlock(x, y, x1, y1, rgb, outlineStrength > 0);
    }
  }

  out.updatePixels();
  return out;
}

// Snapshot/cached version
function makeBoxCartoonMosaic(img, smallBlock, bigBlock, edgeThr, outlineStrength) {
  if (img == null) { return null; }

  var W = img.width;
  var H = img.height;

  if (smallBlock == null) { smallBlock = 4; }
  if (bigBlock == null) { bigBlock = 12; }
  if (edgeThr == null) { edgeThr = 55; }
  if (outlineStrength == null) { outlineStrength = 30; }

  var key = W + "x" + H + "|" + smallBlock + "|" + bigBlock + "|" + edgeThr + "|" + outlineStrength;

  if (_cmCacheImgRef === img && _cmCacheKey === key && _cmCacheOut != null) {
    return _cmCacheOut;
  }

  var out = _cmComputeCartoonMosaicOnce(img, smallBlock, bigBlock, edgeThr, outlineStrength);

  _cmCacheImgRef = img;
  _cmCacheKey = key;
  _cmCacheOut = out;

  return out;
}

// Live version: recompute every N frames to prevent freezing
function makeBoxCartoonMosaicLive(img, smallBlock, bigBlock, edgeThr, outlineStrength, updateEveryNFrames) {
  if (img == null) { return null; }

  if (updateEveryNFrames == null) { updateEveryNFrames = 3; }
  if (updateEveryNFrames < 1) { updateEveryNFrames = 1; }
  if (updateEveryNFrames > 10) { updateEveryNFrames = 10; }

  if (smallBlock == null) { smallBlock = 4; }
  if (bigBlock == null) { bigBlock = 12; }
  if (edgeThr == null) { edgeThr = 55; }
  if (outlineStrength == null) { outlineStrength = 30; }

  var key = img.width + "x" + img.height + "|" + smallBlock + "|" + bigBlock + "|" + edgeThr + "|" + outlineStrength + "|" + updateEveryNFrames;

  var shouldCompute = false;

  if (_cmLiveOut == null) { shouldCompute = true; }
  else if (_cmLiveKey !== key) { shouldCompute = true; }
  else if ((frameCount - _cmLiveLastFrameDone) >= updateEveryNFrames) { shouldCompute = true; }

  if (shouldCompute) {
    _cmLiveOut = _cmComputeCartoonMosaicOnce(img, smallBlock, bigBlock, edgeThr, outlineStrength);
    _cmLiveKey = key;
    _cmLiveLastFrameDone = frameCount;
  }

  return _cmLiveOut;
}

// Backwards compatibility: keep this name so old calls don't crash
function makeBoxAdaptiveMosaic(img, smallBlock, bigBlock, edgeThr, outlineStrength) {
  return makeBoxCartoonMosaic(img, smallBlock, bigBlock, edgeThr, outlineStrength);
}