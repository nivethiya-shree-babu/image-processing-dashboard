// box_face_filter1_grey.js
function applyFaceFilter1_Greyscale(img, faceBox) {
  if (faceBox == null) { return; }

  img.loadPixels();
  var w = img.width;

  for (var y = faceBox.y; y < faceBox.y + faceBox.h; y++) {
    for (var x = faceBox.x; x < faceBox.x + faceBox.w; x++) {
      var i = pxIndex(x, y, w);
      var r = img.pixels[i + 0];
      var g = img.pixels[i + 1];
      var b = img.pixels[i + 2];

      var grey = 0.299*r + 0.587*g + 0.114*b;
      grey = clamp255(grey);

      img.pixels[i + 0] = grey;
      img.pixels[i + 1] = grey;
      img.pixels[i + 2] = grey;
      img.pixels[i + 3] = 255;
    }
  }

  img.updatePixels();
}
