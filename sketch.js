/*
CM2030 Graphics Programming CW2 – Commentary (≈500 words)

This coursework is an “image processing dashboard” built in p5.js. The program captures frames from the webcam and presents multiple processed versions in a grid layout so that different pixel operations can be compared side-by-side. I used a snapshot interaction model: pressing S stores the current webcam frame as an image, and all processing tasks run on that stored image. This makes the outputs stable for inspection and prevents the display from constantly changing while experimenting with thresholds or face effects.

A key aim of my implementation was to work at the pixel level using nested loops. For example, the greyscale task converts RGB to intensity manually rather than using built-in filters. In the same nested loop, I also applied a brightness reduction (−20%) to match the specification and then clamped values so the output never drops below 0. This taught me that image operations are often simple arithmetic, but reliability comes from careful handling of ranges and edge cases.

For colour channel work, I created separate visualizations for the red, green, and blue channels. Each channel is displayed as a greyscale intensity image (e.g., red channel shown as (R,R,R)), which makes it easy to see how information is distributed across channels. I then implemented thresholding for each RGB channel and connected each threshold to an interactive slider (0–255). This demonstrates how a single numeric threshold can convert an image into a binary mask and how changing the threshold value shifts which pixels are considered “foreground”.

For colour space conversion, I implemented YCbCr (BT.601) and HSV using the provided conversion formulas. I chose these because they separate brightness-like information from chroma in different ways. For the thresholding requirement on the converted images, I applied the threshold to one channel only: Y for YCbCr and V for HSV. This highlights how a “luminance/brightness” channel often behaves differently from raw RGB channels, especially under different lighting.

For face detection, I used the objectdetect library’s frontal face detector to obtain a face bounding box. I then implemented three face replacement modes triggered by keys: (1) greyscale face (computed manually), (2) horizontal face flip (performed through pixel remapping rather than using p5 transforms), and (3) face pixelation using 5×5 blocks. For pixelation, each block’s average intensity is computed and drawn using circle() to create a stylized mosaic effect. This part improved my understanding of spatial sampling and how block size affects readability vs abstraction.

Finally, I explored creative extensions to go beyond the basic tasks. These extensions focus on playful visual effects driven by snapshots, face movement, or threshold masks (e.g., mosaic/glitch-like effects and interactive overlays). Overall, the project strengthened my confidence in low-level pixel manipulation, colour models, and designing interactive visual systems with clear UI feedback.
*/

// sketch.js
var sliderR, sliderG, sliderB;
var sliderCS1, sliderCS2;

var faceMode = 0;
var faceBlocks = [];

var cnv = null;

var slidersNeedLayout = true;
var _lastHadSnapshot = false;

var wrapR, wrapG, wrapB, wrapCS1, wrapCS2;
var sliderRLabel, sliderGLabel, sliderBLabel, sliderCS1Label, sliderCS2Label;

var _liveCacheFrameId = -1;
var _liveCacheImg = null;

// [MY CODE START] BG Replace Controls (DOM)
var bgCtlWrap = null;
// [MY CODE END] BG Replace Controls (DOM)

function getLiveFrameCorrected() {
  var v = getLiveVideo();
  if (v == null) { return null; }

  if (_liveCacheFrameId === frameCount && _liveCacheImg != null) {
    return _liveCacheImg;
  }

  var img = v.get();
  img.resize(SRC_W, SRC_H);
  img = flipImageHorizontal(img);

  _liveCacheFrameId = frameCount;
  _liveCacheImg = img;
  return _liveCacheImg;
}

// [MY CODE START] Pixelate draw helper
function drawFacePixelationCircles(blocks, panelX, panelY, scale) {
  if (blocks == null) { return; }
  if (blocks.length === 0) { return; }

  noStroke();
  for (var i = 0; i < blocks.length; i++) {
    var b = blocks[i];

    var cx = b.x + (b.size * 0.5);
    var cy = b.y + (b.size * 0.5);

    var dx = panelX + (cx * scale);
    var dy = panelY + (cy * scale);

    var d = b.size * scale;

    fill(b.intensity);
    circle(dx, dy, d);
  }
}
// [MY CODE END] Pixelate draw helper

// [MY CODE START] helper to build BG control UI
function initBgReplaceControlsUI() {
  if (bgCtlWrap != null) { return; }

  bgCtlWrap = createDiv("");
  bgCtlWrap.style("position", "absolute");
  bgCtlWrap.style("z-index", "1000");
  bgCtlWrap.style("pointer-events", "auto");

  // ✅ Make the panel content distribute nicely in the full slot height
  bgCtlWrap.style("display", "flex");
  bgCtlWrap.style("flex-direction", "column");
  bgCtlWrap.style("justify-content", "space-between"); // key for proportion
  bgCtlWrap.style("align-items", "stretch");

  // Visual styling
  bgCtlWrap.style("background", "rgba(255, 240, 246, 0.92)");
  bgCtlWrap.style("border", "2px solid rgb(58, 31, 45)");
  bgCtlWrap.style("border-radius", "14px");
  bgCtlWrap.style("padding", "10px");
  bgCtlWrap.style("box-sizing", "border-box");

  // Header block
  var header = createDiv("");
  header.parent(bgCtlWrap);

  var title = createDiv("Background Colour");
  title.parent(header);
  title.style("font-family", "system-ui");
  title.style("font-size", "13px");
  title.style("font-weight", "900");
  title.style("color", "rgb(58, 31, 45)");
  title.style("margin", "0px");
  title.style("line-height", "1.1");

  // Tiny helper text to fill space and look intentional
  var hint = createDiv("Press 'S' to capture, then pick a colour");
  hint.parent(header);
  hint.style("font-family", "system-ui");
  hint.style("font-size", "11px");
  hint.style("font-weight", "700");
  hint.style("color", "rgba(58, 31, 45, 0.55)");
  hint.style("margin-top", "4px");

  // Grid of colour buttons
  var grid = createDiv("");
  grid.parent(bgCtlWrap);

  // ✅ This makes the grid sit nicely and not hug the top
  grid.style("flex", "1");
  grid.style("display", "grid");
  grid.style("grid-template-columns", "1fr 1fr");
  grid.style("gap", "8px");
  grid.style("align-content", "center");  // key for vertical centering
  grid.style("padding", "6px 0px 4px 0px");

  // Keep references so we can highlight the selected button
  var bgBtns = [];

  function applyPinkButtonStyle(btn) {
    if (btn == null) { return; }

    var bg = "#fff5f9";
    var border = "#6b1f3a";
    var text = "#3a0f20";
    var hoverBg = "#ffe1ec";
    var activeBg = "#ffd0e1";
    var shadow = "0 2px 6px rgba(107, 31, 58, 0.12)";

    btn.style("width", "100%");

    // compact
    btn.style("padding", "7px 8px");
    btn.style("font-family", "system-ui");
    btn.style("font-weight", "900");
    btn.style("font-size", "12px");
    btn.style("line-height", "1.1");

    btn.style("background", bg);
    btn.style("color", text);
    btn.style("border", "2px solid " + border);
    btn.style("border-radius", "12px");
    btn.style("cursor", "pointer");
    btn.style("outline", "none");
    btn.style("box-shadow", shadow);

    btn.mouseOver(function () {
      btn.style("background", hoverBg);
    });

    btn.mouseOut(function () {
      btn.style("background", bg);
    });

    btn.mousePressed(function () {
      btn.style("background", activeBg);
      btn.style("box-shadow", "0 1px 4px rgba(107, 31, 58, 0.12)");
    });

    btn.mouseReleased(function () {
      btn.style("background", hoverBg);
      btn.style("box-shadow", shadow);
    });
  }

  function setSelectedPinkButton(btn, isSelected) {
    if (btn == null) { return; }

    if (isSelected) {
      btn.style("background", "#ffd0e1");
      btn.style("border", "2px solid #3a0f20");
      btn.style("box-shadow", "0 3px 8px rgba(58, 15, 32, 0.16)");
    } else {
      btn.style("background", "#fff5f9");
      btn.style("border", "2px solid #6b1f3a");
      btn.style("box-shadow", "0 2px 6px rgba(107, 31, 58, 0.12)");
    }
  }

  function refreshSelected(label) {
    for (var i = 0; i < bgBtns.length; i++) {
      var entry = bgBtns[i];
      if (entry != null && entry.btn != null) {
        if (entry.label === label) {
          setSelectedPinkButton(entry.btn, true);
        } else {
          setSelectedPinkButton(entry.btn, false);
        }
      }
    }
  }

  function addColorBtn(label, r, g, b) {
    var btn = createButton(label);
    btn.parent(grid);

    applyPinkButtonStyle(btn);
    bgBtns.push({ label: label, btn: btn });

    btn.mousePressed(function () {
      if (typeof bgReplaceSetColor === "function") {
        bgReplaceSetColor(r, g, b, label);
      }
      refreshSelected(label);
    });
  }

  addColorBtn("Sky",    120, 210, 255);
  addColorBtn("Mint",   120, 255, 200);
  addColorBtn("Lemon",  255, 245, 140);
  addColorBtn("Pink",   255, 170, 210);
  addColorBtn("Purple", 190, 150, 255);
  addColorBtn("Red",    255,  80,  80);
  addColorBtn("Green",   80, 255, 120);
  addColorBtn("Blue",    90, 150, 255);
  addColorBtn("Black",    0,   0,   0);
  addColorBtn("White",  255, 255, 255);

  refreshSelected("Sky");
  bgCtlWrap.hide();
}
// [MY CODE END] helper to build BG control UI

// ===== rest of your file unchanged from here =====

function setup() {
  cnv = createCanvas(CANVAS_W, CANVAS_H);
  textFont("system-ui");

  initSnapshotSystem();
  initFaceDetection();

  sliderR = createSlider(0, 255, 128, 1);
  sliderG = createSlider(0, 255, 128, 1);
  sliderB = createSlider(0, 255, 128, 1);

  sliderCS1 = createSlider(0, 255, 128, 1);
  sliderCS2 = createSlider(0, 255, 128, 1);

  var sliderW = panelW() - 50;
  if (sliderW < 140) { sliderW = 140; }
  sliderR.style("width", sliderW + "px");
  sliderG.style("width", sliderW + "px");
  sliderB.style("width", sliderW + "px");
  sliderCS1.style("width", sliderW + "px");
  sliderCS2.style("width", sliderW + "px");

  var all = [sliderR, sliderG, sliderB, sliderCS1, sliderCS2];
  for (var i = 0; i < all.length; i++) {
    all[i].style("z-index", "1000");
  }

  function makeSliderWrapper(slider) {
    var wrap = createDiv("");
    wrap.style("position", "absolute");
    wrap.style("z-index", "1000");
    wrap.style("display", "flex");
    wrap.style("align-items", "center");
    wrap.style("gap", "10px");
    wrap.style("pointer-events", "auto");

    slider.parent(wrap);

    var lab = createSpan("0");
    lab.parent(wrap);
    lab.style("font-family", "system-ui");
    lab.style("font-size", "12px");
    lab.style("font-weight", "700");
    lab.style("color", "rgb(58, 31, 45)");
    lab.style("min-width", "32px");
    lab.style("text-align", "left");

    return { wrap: wrap, label: lab };
  }

  var rPack = makeSliderWrapper(sliderR);
  wrapR = rPack.wrap; sliderRLabel = rPack.label;

  var gPack = makeSliderWrapper(sliderG);
  wrapG = gPack.wrap; sliderGLabel = gPack.label;

  var bPack = makeSliderWrapper(sliderB);
  wrapB = bPack.wrap; sliderBLabel = bPack.label;

  var cs1Pack = makeSliderWrapper(sliderCS1);
  wrapCS1 = cs1Pack.wrap; sliderCS1Label = cs1Pack.label;

  var cs2Pack = makeSliderWrapper(sliderCS2);
  wrapCS2 = cs2Pack.wrap; sliderCS2Label = cs2Pack.label;

  wrapR.hide(); wrapG.hide(); wrapB.hide(); wrapCS1.hide(); wrapCS2.hide();

  // [MY CODE START] init BG control panel UI
  initBgReplaceControlsUI();
  // [MY CODE END] init BG control panel UI

  // [MY CODE START] init BG Replace segmentation model (ml5 BodyPix)
  if (typeof bgReplaceInitModel === "function") {
    bgReplaceInitModel();
  }
  // [MY CODE END] init BG Replace segmentation model (ml5 BodyPix)

  slidersNeedLayout = true;

  window.addEventListener("scroll", function() {
    slidersNeedLayout = true;
  });
}

// (rest of your file continues exactly as you already have it)

function draw() {
  background(255, 240, 246);

  var cols = 3;

  var colStep = panelW() + PAD;
  var rowStep = panelH() + TITLE_H + 44;

  var gridW = (cols * panelW()) + ((cols - 1) * PAD);
  var startX = Math.floor((width - gridW) / 2);
  var startY = 18;

  var panels = buildPanelsList();

  for (var i = 0; i < panels.length; i++) {
    var c = i % cols;
    var r = Math.floor(i / cols);

    var x = startX + c * colStep;
    var y = startY + r * rowStep;

    drawPanelFrame(x, y, panelW(), panelH(), panels[i].title);
    panels[i].draw(x, y + TITLE_H, panelW(), panelH());
  }

  var hadSnap = hasSnapshot();
  if (hadSnap !== _lastHadSnapshot) {
    slidersNeedLayout = true;
    _lastHadSnapshot = hadSnap;
  }

  if (slidersNeedLayout) {
    positionSlidersUnderPanels(panels, startX, startY, colStep, rowStep);
    slidersNeedLayout = false;
  }

  sliderRLabel.html("" + sliderR.value());
  sliderGLabel.html("" + sliderG.value());
  sliderBLabel.html("" + sliderB.value());
  sliderCS1Label.html("" + sliderCS1.value());
  sliderCS2Label.html("" + sliderCS2.value());

  if (hasSnapshot()) {
    drawFaceInstructions(startX, startY, colStep, rowStep);
  }
}

function buildPanelsList() {
  var list = [];

  function makeLivePanel(titleText) {
    return {
      key: "live",
      title: titleText,
      draw: function(x, y, w, h) {
        var frame = getLiveFrameCorrected();
        if (frame != null) {
          image(frame, x, y, w, h);
        } else {
          noStroke();
          fill(58, 31, 45);
          textSize(12);
          text("Waiting for webcam...", x + 12, y + 24);
        }
      }
    };
  }

  function makeSnapshotPanel(titleText, snapImg) {
    return {
      key: "snap",
      title: titleText,
      draw: function(x, y, w, h) {
        if (snapImg != null) {
          image(snapImg, x, y, w, h);
        } else {
          noStroke();
          fill(58, 31, 45);
          textSize(12);
          text("Snapshot not ready...", x + 12, y + 24);
        }
      }
    };
  }

  if (!hasSnapshot()) {
    list.push(makeLivePanel("Webcam image"));

    list.push({
      key: "hint",
      title: "Snapshot Needed",
      draw: function(x, y, w, h) {
        noStroke();
        fill(58, 31, 45);
        textSize(14);
        text("Press 'S' to capture snapshot.", x + 12, y + 28);
      }
    });

    return list;
  }

  var snap = getSnapshot160();

  list.push(makeSnapshotPanel("Webcam image", snap));

  list.push({
    key: "greyDim",
    title: "Grayscale, brightness - 20%",
    draw: function(x, y, w, h) {
      image(makeBoxGreyscaleDim(snap, 0.8), x, y, w, h);
    }
  });

  list.push({ key: "blank", title: "", draw: function(){} });

  list.push({ key: "rgbR", title: "Red channel",   draw: function(x,y,w,h){ image(makeBoxRGB_R(snap), x,y,w,h); }});
  list.push({ key: "rgbG", title: "Green channel", draw: function(x,y,w,h){ image(makeBoxRGB_G(snap), x,y,w,h); }});
  list.push({ key: "rgbB", title: "Blue channel",  draw: function(x,y,w,h){ image(makeBoxRGB_B(snap), x,y,w,h); }});

  list.push({ key: "thrR", title: "Threshold image", draw: function(x,y,w,h){ image(makeBoxThreshold_R(snap, sliderR.value()), x,y,w,h); }});
  list.push({ key: "thrG", title: "Threshold image", draw: function(x,y,w,h){ image(makeBoxThreshold_G(snap, sliderG.value()), x,y,w,h); }});
  list.push({ key: "thrB", title: "Threshold image", draw: function(x,y,w,h){ image(makeBoxThreshold_B(snap, sliderB.value()), x,y,w,h); }});

  list.push(makeSnapshotPanel("Webcam image (repeat)", snap));

  list.push({ key: "cs1", title: "YCbCR colour spce", draw: function(x,y,w,h){ image(makeBoxYCbCrDisplay(snap), x,y,w,h); }});
  list.push({ key: "cs2", title: "HSV colour space",  draw: function(x,y,w,h){ image(makeBoxHSVDisplay(snap), x,y,w,h); }});

  list.push({
    key: "face",
    title: "Face detection and replaced face images",
    draw: function(x, y, w, h) {
      var frame = getLiveFrameCorrected();
      if (frame == null) {
        noStroke();
        fill(58, 31, 45);
        textSize(14);
        text("Webcam not ready yet...", x + 12, y + 28);
        return;
      }

      var faceFrame = frame.get();
      var faceBox = updateFaceDetection(frame);

      if (faceMode === 1) {
        applyFaceFilter1_Greyscale(faceFrame, faceBox);
        faceBlocks = [];
      } else if (faceMode === 2) {
        applyFaceFilter2_Flip(faceFrame, faceBox);
        faceBlocks = [];
      } else if (faceMode === 3) {
        applyFaceFilter1_Greyscale(faceFrame, faceBox);
        faceBlocks = computeFacePixelBlocks(faceFrame, faceBox, 5);
      } else {
        faceBlocks = [];
      }

      image(faceFrame, x, y, w, h);

      if (faceMode === 3 && faceBox != null) {
        drawFacePixelationCircles(faceBlocks, x, y, DISPLAY_SCALE);
      }

      if (faceBox != null) {
        noFill();
        stroke(255, 210, 0);
        rect(
          x + faceBox.x * DISPLAY_SCALE,
          y + faceBox.y * DISPLAY_SCALE,
          faceBox.w * DISPLAY_SCALE,
          faceBox.h * DISPLAY_SCALE
        );
        noStroke();
      }
    }
  });

  list.push({ key: "thrCS1", title: "Threshold image (YCbCR)", draw: function(x,y,w,h){ image(makeBoxThresholdFromYCbCr(snap, sliderCS1.value()), x,y,w,h); }});
  list.push({ key: "thrCS2", title: "Threshold image (HSV)",   draw: function(x,y,w,h){ image(makeBoxThresholdFromHSV(snap, sliderCS2.value()), x,y,w,h); }});

  list.push({
    key: "love",
    title: "Extension 1: Lovestruck",
    draw: function(x, y, w, h) {
      var frame = getLiveFrameCorrected();
      if (frame == null) { return; }
      var faceBox = updateFaceDetection(frame);
      drawLiveLovestruckPanel(frame, faceBox, x, y, w, h, DISPLAY_SCALE, 0.85);
    }
  });

  list.push({
    key: "star",
    title: "Extension 2: Star Catcher",
    draw: function (x, y, w, h) {
      var frame = getLiveFrameCorrected();
      if (frame == null) {
        noStroke();
        fill(58, 31, 45);
        textSize(14);
        text("Webcam not ready yet...", x + 12, y + 28);
        return;
      }

      var faceBox = null;
      if (typeof starCatcherIsActive === "function") {
        if (starCatcherIsActive()) {
          faceBox = updateFaceDetection(frame);
        }
      }

      drawLiveStarCatcherPanel(frame, faceBox, x, y, w, h, DISPLAY_SCALE);
    }
  });

  list.push({
    key: "faceDir",
    title: "Extension 3: Face Direction Arrow",
    draw: function (x, y, w, h) {
      var frame = getLiveFrameCorrected();
      if (frame == null) {
        noStroke();
        fill(58, 31, 45);
        textSize(14);
        text("Webcam not ready yet...", x + 12, y + 28);
        return;
      }

      var faceBox = updateFaceDetection(frame);
      if (typeof drawLiveFaceDirectionPanel === "function") {
        try {
          drawLiveFaceDirectionPanel(frame, faceBox, x, y, w, h, DISPLAY_SCALE);
        } catch (e) {
          image(frame, x, y, w, h);
          noStroke();
          fill(58, 31, 45);
          textSize(12);
          text("FaceDir error (see console)", x + 10, y + 18);
        }
      } else {
        image(frame, x, y, w, h);
        noStroke();
        fill(58, 31, 45);
        textSize(12);
        text("FaceDir: missing script", x + 10, y + 18);
      }
    }
  });

  // Extension 4 : cartoon Mosaic (LIVE) - now uses makeBoxCartoonMosaicLive
  list.push({
    key: "mosaicA",
    title: "Extension 4 : cartoon Mosaic",
    draw: function (x, y, w, h) {
      var frame = getLiveFrameCorrected();
      if (frame == null) { return; }

      if (typeof makeBoxCartoonMosaicLive === "function") {
        try {
          var out = makeBoxCartoonMosaicLive(frame, 4, 12, 55, 30, 3);
          if (out != null) {
            image(out, x, y, w, h);
          } else {
            image(frame, x, y, w, h);
          }
        } catch (e) {
          image(frame, x, y, w, h);
          noStroke();
          fill(58, 31, 45);
          textSize(12);
          text("Mosaic error (see console)", x + 10, y + 18);
        }
      } else {
        image(frame, x, y, w, h);
        noStroke();
        fill(58, 31, 45);
        textSize(12);
        text("Mosaic: missing script", x + 10, y + 18);
      }
    }
  });

  // Extension 5 unchanged (your bg replace)
  list.push({
    key: "bgReplace",
    title: "Extension 5: Live Background Replace",
    draw: function (x, y, w, h) {
      var frame = getLiveFrameCorrected();
      if (frame == null) { return; }

      if (typeof drawLiveBgReplacePanel === "function") {
        try {
          drawLiveBgReplacePanel(frame, x, y, w, h, DISPLAY_SCALE);
        } catch (e) {
          image(frame, x, y, w, h);
          noStroke();
          fill(58, 31, 45);
          textSize(12);
          text("BGReplace error (see console)", x + 10, y + 18);
        }
      } else {
        image(frame, x, y, w, h);
        noStroke();
        fill(58, 31, 45);
        textSize(12);
        text("BGReplace: missing script", x + 10, y + 18);
      }
    }
  });

  // [MY CODE START] replace blank with control panel slot (same-sized panel)
  list.push({
    key: "bgCtl",
    title: "BG Colour Controls",
    draw: function (x, y, w, h) {}
  });
  // [MY CODE END] replace blank with control panel slot

  return list;
}

function positionSlidersUnderPanels(panels, startX, startY, colStep, rowStep) {
  wrapR.hide();
  wrapG.hide();
  wrapB.hide();
  wrapCS1.hide();
  wrapCS2.hide();

  // [MY CODE START] hide bg controls by default
  if (bgCtlWrap != null) {
    bgCtlWrap.hide();
  }
  // [MY CODE END] hide bg controls by default

  var offX = 0;
  var offY = 0;

  if (cnv != null && cnv.elt != null) {
    var rect = cnv.elt.getBoundingClientRect();
    offX = rect.left + window.scrollX;
    offY = rect.top + window.scrollY;
  }

  for (var i = 0; i < panels.length; i++) {
    var p = panels[i];

    var c = i % 3;
    var r = Math.floor(i / 3);

    var px = startX + c * colStep;
    var py = startY + r * rowStep;

    var sliderY = py + TITLE_H + panelH() + 10;

    var domX = offX + px;
    var domY = offY + sliderY;

    if (p.key === "thrR") { wrapR.position(domX, domY); wrapR.show(); }
    else if (p.key === "thrG") { wrapG.position(domX, domY); wrapG.show(); }
    else if (p.key === "thrB") { wrapB.position(domX, domY); wrapB.show(); }
    else if (p.key === "thrCS1") { wrapCS1.position(domX, domY); wrapCS1.show(); }
    else if (p.key === "thrCS2") { wrapCS2.position(domX, domY); wrapCS2.show(); }

    // [MY CODE START] position bg controls inside the bgCtl panel itself
    else if (p.key === "bgCtl") {
      if (bgCtlWrap != null) {
        // Place UI inside panel content area (not in title area)
        var innerX = offX + px;
        var innerY = offY + (py + TITLE_H);

        bgCtlWrap.position(innerX, innerY);

        // Match the panel size so it "fits" perfectly in that slot
        bgCtlWrap.size(panelW(), panelH());

        bgCtlWrap.show();
      }
    }
    // [MY CODE END] position bg controls inside the bgCtl panel itself
  }
}

function keyPressed() {
  if (key === 'S' || key === 's') {
    captureSnapshot160();

    // [MY CODE START] also capture still for BG Replace panel
    var frame = getLiveFrameCorrected();
    if (typeof bgReplaceCapture === "function") {
      bgReplaceCapture(frame);
    }
    // [MY CODE END] also capture still for BG Replace panel

    slidersNeedLayout = true;
  }

  if (key === '1') { faceMode = 1; }
  else if (key === '2') { faceMode = 2; }
  else if (key === '3') { faceMode = 3; }
  else if (key === '0') { faceMode = 0; }
}

function mousePressed() {
  if (typeof starCatcherOnClickCanvas === "function") {
    starCatcherOnClickCanvas(mouseX, mouseY);
  }
}

function drawFaceInstructions(startX, startY, colStep, rowStep) {
  var faceRowIndex = 4;

  var facePanelTopY = startY + faceRowIndex * rowStep;
  var facePanelBottomY = facePanelTopY + TITLE_H + panelH();

  noStroke();
  fill(58, 31, 45);
  textSize(12);

  text(
    "Face keys: 0 none | 1 greyscale | 2 flip | 3 pixelate",
    startX,
    facePanelBottomY + 22
  );
}