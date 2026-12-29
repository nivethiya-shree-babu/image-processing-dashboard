// box_face_filter3_pixelate.js
function computeFacePixelBlocks(img, faceBox, blockSize) {
  var blocks = [];
  if (faceBox == null) { return blocks; }

  img.loadPixels();
  var w = img.width;

  for (var by = faceBox.y; by < faceBox.y + faceBox.h; by += blockSize) {
    for (var bx = faceBox.x; bx < faceBox.x + faceBox.w; bx += blockSize) {
      var sum = 0;
      var count = 0;

      for (var yy = by; yy < by + blockSize; yy++) {
        if (yy >= faceBox.y + faceBox.h) { break; }
        for (var xx = bx; xx < bx + blockSize; xx++) {
          if (xx >= faceBox.x + faceBox.w) { break; }
          var i = pxIndex(xx, yy, w);
          var r = img.pixels[i + 0];
          var g = img.pixels[i + 1];
          var b = img.pixels[i + 2];
          var grey = (r + g + b) / 3;
          sum += grey;
          count += 1;
        }
      }

      var avg = 0;
      if (count > 0) { avg = sum / count; }
      avg = clamp255(avg);

      blocks.push({ x: bx, y: by, size: blockSize, intensity: avg });
    }
  }

  return blocks;
}
