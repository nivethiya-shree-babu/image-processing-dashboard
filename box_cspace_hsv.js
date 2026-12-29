// box_cspace_hsv.js
// Colour Space 2: HSV (Travis style from the PDF)
// Display: false-colour composite where
//   R = H mapped to 0..255 (H in degrees 0..360)
//   G = S mapped to 0..255 (0..1)
//   B = V mapped to 0..255 (0..1)


function rgbToHSV_Travis(r8, g8, b8) {
  var r = r8 / 255.0;
  var g = g8 / 255.0;
  var b = b8 / 255.0;

  var maxV = r;
  if (g > maxV) { maxV = g; }
  if (b > maxV) { maxV = b; }

  var minV = r;
  if (g < minV) { minV = g; }
  if (b < minV) { minV = b; }

  var v = maxV;
  var delta = maxV - minV;

  var s = 0.0;
  if (maxV > 0.0) {
    s = delta / maxV;
  }

  var hDeg = 0.0;

  // If saturation is 0, hue is undefined; we keep it 0 for display stability
  if (s > 0.0) {
    // r', g', b' from the PDF (computed using max-min)
    var rp = (maxV - r) / delta;
    var gp = (maxV - g) / delta;
    var bp = (maxV - b) / delta;

    // PDF branch logic:
    // We'll implement equivalent cases using max channel checks.
    if (r === maxV) {
      if (g === minV) {
        hDeg = (5.0 + bp) * 60.0;
      } else {
        hDeg = (1.0 - gp) * 60.0;
      }
    } else if (g === maxV) {
      if (b === minV) {
        hDeg = (rp + 1.0) * 60.0;
      } else {
        hDeg = (3.0 - bp) * 60.0;
      }
    } else {
      // b is max
      if (r === minV) {
        hDeg = (3.0 + gp) * 60.0;
      } else {
        hDeg = (5.0 - rp) * 60.0;
      }
    }

    // Keep hue in 0..360
    while (hDeg < 0.0) { hDeg = hDeg + 360.0; }
    while (hDeg >= 360.0) { hDeg = hDeg - 360.0; }
  }

  return { h: hDeg, s: s, v: v };
}

function makeBoxHSVDisplay(srcImg) {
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

      var hsv = rgbToHSV_Travis(r, g, b);

      var h8 = clamp255((hsv.h / 360.0) * 255.0);
      var s8 = clamp255(hsv.s * 255.0);
      var v8 = clamp255(hsv.v * 255.0);

      // False-colour composite: R=H, G=S, B=V
      out.pixels[i + 0] = h8;
      out.pixels[i + 1] = s8;
      out.pixels[i + 2] = v8;
      out.pixels[i + 3] = 255;
    }
  }

  out.updatePixels();
  return out;
}
