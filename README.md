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


## Technical Implementation

### Pixel Manipulation

Webcam images are processed at pixel level using their red, green, blue and alpha (RGBA) values. Individual colour components are manipulated to produce greyscale images, brightness adjustments and RGB channel separation.

### Image Thresholding

Pixel intensity values are compared against adjustable thresholds to separate image regions. Independent threshold controls allow users to observe how different intensity levels affect the resulting binary images.

### Colour-Space Conversion

Images are converted from RGB into HSV and YCbCr colour spaces. HSV represents hue, saturation and value, while YCbCr separates luminance from chrominance. These transformations allow image components to be processed independently of their original RGB representation.

### Face Detection and Filtering

Face detection identifies facial regions within captured images. The detected region is used to apply localised visual transformations, including greyscale conversion, horizontal flipping and pixelation, while retaining the surrounding image.

### Interactive Face-Based Extensions

Face tracking is used as an alternative input mechanism for interactive features. Facial movement controls elements within the application, including a star-catching game and a face-direction indicator.

### Modular Architecture

The application separates image processing, visual effects, interface controls and shared utilities into individual JavaScript modules. This improves code readability, maintainability and feature extensibility.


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
