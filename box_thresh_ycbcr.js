// box_thresh_ycbcr.js
// Threshold image from colour space 1 (YCbCr)
// We threshold the Y (luma) channel.

function rgbToY_BT601(r8, g8, b8) {
  var r = r8 / 255.0;
  var g = g8 / 255.0;
  var b = b8 / 255.0;

  var y = (0.299 * r) + (0.587 * g) + (0.114 * b);
  return clamp255(y * 255.0);
}

function makeBoxThresholdFromYCbCr(srcImg, thresholdValue) {
  var out = createImage(srcImg.width, srcImg.height);

  srcImg.loadPixels();
  out.loadPixels();

  var w = srcImg.width;
  var h = srcImg.height;

  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var i = (y * w + x) * 4;

      var r = srcImg.pixels[i + 0];
      var g = srcImg.pixels[i + 1];
      var b = srcImg.pixels[i + 2];

      var y8 = rgbToY_BT601(r, g, b);

      // Slider spec: 0 = black (left), 255 = white (right)
      // Keep the threshold logic visually normal: brighter values become white.
      // To make the slider direction match the coursework wording, invert the
      // slider value before applying the threshold comparison.
      var effectiveThreshold = 255 - thresholdValue;

      var v = 0;
      if (y8 >= effectiveThreshold) {
        v = 255;
      }

      out.pixels[i + 0] = v;
      out.pixels[i + 1] = v;
      out.pixels[i + 2] = v;
      out.pixels[i + 3] = 255;
    }
  }

  out.updatePixels();
  return out;
}
