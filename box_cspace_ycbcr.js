// box_cspace_ycbcr.js
// Colour Space 1: YCbCr (BT.601)
// Display: false-colour composite where
//   R = Y   (0..255)
//   G = Cb  shifted to 0..255
//   B = Cr  shifted to 0..255

// function (v) {
//   if (v < 0) { return 0; }
//   if (v > 255) { return 255; }
//   return v;
// }

function rgbToYCbCr_BT601(r8, g8, b8) {
  var r = r8 / 255.0;
  var g = g8 / 255.0;
  var b = b8 / 255.0;

  // From the PDF (BT.601 Y'CbCr coding equations)
  var y  = (0.299 * r) + (0.587 * g) + (0.114 * b);
  var cb = (-0.169 * r) + (-0.331 * g) + (0.500 * b);
  var cr = (0.500 * r) + (-0.419 * g) + (-0.081 * b);

  // y is roughly 0..1
  // cb/cr are roughly about -0.5..+0.5, so shift them into 0..1 for display
  var y8  = y * 255.0;
  var cb8 = (cb + 0.5) * 255.0;
  var cr8 = (cr + 0.5) * 255.0;

  return {
    y: y,
    cb: cb,
    cr: cr,
    y8: clamp255(y8),
    cb8: clamp255(cb8),
    cr8: clamp255(cr8)
  };
}

function makeBoxYCbCrDisplay(srcImg) {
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

      var c = rgbToYCbCr_BT601(r, g, b);

      // False-colour composite for easier marking/debug:
      // R=Y, G=Cb, B=Cr
      out.pixels[i + 0] = c.y8;
      out.pixels[i + 1] = c.cb8;
      out.pixels[i + 2] = c.cr8;
      out.pixels[i + 3] = 255;
    }
  }

  out.updatePixels();
  return out;
}
