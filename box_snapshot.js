// box_snapshot.js
var _cw2_video = null;
var _cw2_snapshot160 = null;

function initSnapshotSystem() {
  _cw2_video = createCapture(VIDEO);
  _cw2_video.size(SRC_W, SRC_H);
  _cw2_video.hide();
}

function getLiveVideo() { return _cw2_video; }
function hasSnapshot() { return _cw2_snapshot160 != null; }
function getSnapshot160() { return _cw2_snapshot160; }

// Flip an image horizontally
function flipImageHorizontal(srcImg) {
  var dst = createImage(srcImg.width, srcImg.height);

  srcImg.loadPixels();
  dst.loadPixels();

  var w = srcImg.width;
  var h = srcImg.height;

  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var srcX = w - 1 - x;

      var srcIndex = (y * w + srcX) * 4;
      var dstIndex = (y * w + x) * 4;

      dst.pixels[dstIndex + 0] = srcImg.pixels[srcIndex + 0];
      dst.pixels[dstIndex + 1] = srcImg.pixels[srcIndex + 1];
      dst.pixels[dstIndex + 2] = srcImg.pixels[srcIndex + 2];
      dst.pixels[dstIndex + 3] = srcImg.pixels[srcIndex + 3];
    }
  }

  dst.updatePixels();
  return dst;
}

function captureSnapshot160() {
  if (_cw2_video == null) { return; }

  var img = _cw2_video.get();
  img.resize(SRC_W, SRC_H);

  // FIX: Flip snapshot so it matches real-world orientation
  var corrected = flipImageHorizontal(img);

  _cw2_snapshot160 = corrected;
}