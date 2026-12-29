# Image Processing Dashboard

An interactive webcam-based image processing application developed using JavaScript and p5.js. The dashboard demonstrates digital image processing, face detection and interactive visual effects through a multi-panel interface.

## Features

- Real-time webcam capture and image snapshots
- Greyscale conversion and brightness adjustment
- RGB channel separation
- Adjustable image thresholding
- HSV and YCbCr colour-space conversions
- Face detection with greyscale, flip and pixelation filters
- Interactive face-controlled games
- Cartoon mosaic effects and background replacement

## Technologies Used

- JavaScript
- HTML and CSS
- p5.js
- ml5.js
- ObjectDetect

## Project Structure

- `index.html` - Application entry point and interface
- `sketch.js` - Main application logic
- `box_*.js` - Individual image processing and interactive feature modules
- `globals.js` - Shared application variables
- `utils_pixels.js` - Pixel processing utilities
- `canvas_slider.js` - Interactive slider controls
- `library/` - Third-party JavaScript dependencies

## Getting Started

1. Clone or download this repository.
2. Open the project folder in a terminal.
3. Start a local web server using:

       python3 -m http.server 8000

4. Open `http://localhost:8000` in your browser.
5. Allow webcam access when prompted.
6. Press `S` to capture an image and begin exploring the dashboard.

## Development Background

Developed as part of my Computer Science degree to explore digital image processing, modular JavaScript development and computer vision techniques.

## Acknowledgements

This project integrates third-party libraries found in the library folder.
