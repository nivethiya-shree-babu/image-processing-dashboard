// box_rgb_g.js
function makeBoxRGB_G(srcImg) {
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

      var rr = 0, gg = 0, bb = 0;

      if ("g" === "r") {
        rr = r;
      } else if ("g" === "g") {
        gg = g;
      } else if ("g" === "b") {
        bb = b;
      }

      out.pixels[i + 0] = rr;
      out.pixels[i + 1] = gg;
      out.pixels[i + 2] = bb;
      out.pixels[i + 3] = 255;
    }
  }

  out.updatePixels();
  return out;
}

function drawBoxRGB_G(x, y, srcImg) {
  drawPanelFrame(x, y, panelW(), panelH(), "RGB Channel: Green");
  var img = makeBoxRGB_G(srcImg);
  image(img, x, y + TITLE_H);
}
