// box_greyscale_dim.js
function makeBoxGreyscaleDim(srcImg, brightnessScale) {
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

      // SAME loop: greyscale + dim
      var grey = (r + g + b) / 3;
      var dim = grey * brightnessScale;

      dim = clamp255(dim);

      out.pixels[i + 0] = dim;
      out.pixels[i + 1] = dim;
      out.pixels[i + 2] = dim;
      out.pixels[i + 3] = 255;
    }
  }

  out.updatePixels();
  return out;
}

function drawBoxGreyscaleDim(x, y, srcImg) {
  drawPanelFrame(x, y, panelW(), panelH(), "Greyscale + Dim (-20%)");
  var img = makeBoxGreyscaleDim(srcImg, 0.8);
  image(img, x, y + TITLE_H);
}
