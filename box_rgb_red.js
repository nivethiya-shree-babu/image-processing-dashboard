// box_rgb_r.js
function makeBoxRGB_R(srcImg) {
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

      if ("r" === "r") {
        rr = r;
      } else if ("r" === "g") {
        gg = g;
      } else if ("r" === "b") {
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

function drawBoxRGB_R(x, y, srcImg) {
  drawPanelFrame(x, y, panelW(), panelH(), "RGB Channel: Red");
  var img = makeBoxRGB_R(srcImg);
  image(img, x, y + TITLE_H);
}
