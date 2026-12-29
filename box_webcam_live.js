// box_webcam_live.js
function drawBoxWebcamLive(x, y) {
  var v = getLiveVideo();
  drawPanelFrame(x, y, panelW(), panelH(), "Webcam (Live)");
  if (v != null) {
    image(v, x, y + TITLE_H);
  }
}
