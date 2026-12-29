// box_thresh_hsv.js
// Threshold image from colour space 2 (HSV)
// We threshold the V (value) channel.

// function (v) {
//   if (v < 0) { return 0; }
//   if (v > 255) { return 255; }
//   return v;
// }

function rgbToV_HSV(r8, g8, b8) {
  var r = r8 / 255.0;
  var g = g8 / 255.0;
  var b = b8 / 255.0;

  var maxV = r;
  if (g > maxV) { maxV = g; }
  if (b > maxV) { maxV = b; }

  return clamp255(maxV * 255.0);
}

function makeBoxThresholdFromHSV(srcImg, thresholdValue) {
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

      var v8 = rgbToV_HSV(r, g, b);

      // Slider spec: 0 = black (left), 255 = white (right)
      // Keep the threshold logic visually normal: brighter values become white.
      // To make the slider direction match the coursework wording, invert the
      // slider value before applying the threshold comparison.
      var effectiveThreshold = 255 - thresholdValue;

      var outV = 0;
      if (v8 >= effectiveThreshold) {
        outV = 255;
      }

      out.pixels[i + 0] = outV;
      out.pixels[i + 1] = outV;
      out.pixels[i + 2] = outV;
      out.pixels[i + 3] = 255;
    }
  }

  out.updatePixels();
  return out;
}
