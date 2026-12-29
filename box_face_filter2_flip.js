// box_face_filter2_flip.js
function applyFaceFilter2_Flip(img, faceBox) {
  if (faceBox == null) { return; }

  img.loadPixels();
  var w = img.width;
  var srcPixels = img.pixels.slice();

  for (var y = faceBox.y; y < faceBox.y + faceBox.h; y++) {
    for (var x = faceBox.x; x < faceBox.x + faceBox.w; x++) {
      var srcX = x;
      var dstX = (faceBox.x + faceBox.w - 1) - (x - faceBox.x);

      var srcI = pxIndex(srcX, y, w);
      var dstI = pxIndex(dstX, y, w);

      img.pixels[dstI + 0] = srcPixels[srcI + 0];
      img.pixels[dstI + 1] = srcPixels[srcI + 1];
      img.pixels[dstI + 2] = srcPixels[srcI + 2];
      img.pixels[dstI + 3] = 255;
    }
  }

  img.updatePixels();
}
