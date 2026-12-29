// box_thresh_b.js
function makeBoxThreshold_B(srcImg, thresholdValue) {
  var out = createImage(srcImg.width, srcImg.height);

  srcImg.loadPixels();
  out.loadPixels();

  var w = srcImg.width;
  var h = srcImg.height;

  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var i = pxIndex(x, y, w);

      var r = srcImg.pixels[i + 0];
      var g = srcImg.pixels[i + 1];
      var b = srcImg.pixels[i + 2];

      var v = 0;
      if ("b" === "r") {
        v = r;
      } else if ("b" === "g") {
        v = g;
      } else if ("b" === "b") {
        v = b;
      }

      // Slider spec: 0 = black (left), 255 = white (right)
      // Keep the threshold logic visually normal: brighter values become white.
      // To make the slider direction match the coursework wording, invert the
      // slider value before applying the threshold comparison.
      var effectiveThreshold = 255 - thresholdValue;

      var outVal = 0;
      if (v >= effectiveThreshold) {
        outVal = 255;
      } else {
        outVal = 0;
      }

      out.pixels[i + 0] = outVal;
      out.pixels[i + 1] = outVal;
      out.pixels[i + 2] = outVal;
      out.pixels[i + 3] = 255;
    }
  }

  out.updatePixels();
  return out;
}

function drawBoxThreshold_B(x, y, srcImg, thresholdValue) {
  drawPanelFrame(x, y, panelW(), panelH(), "Threshold: Blue (slider)");
  var img = makeBoxThreshold_B(srcImg, thresholdValue);
  image(img, x, y + TITLE_H);
}
