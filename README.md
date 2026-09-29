# TACFUSION · Multi-Sensor Image Fusion

A prototype that fuses images from several simulated sensors into one clearer view, to support situational awareness in defence operations.

## Features

- Upload an image and generate simulated thermal, infrared, SAR and multispectral views of it
- Five fusion methods: weighted average, maximum, PCA, Laplacian and wavelet-inspired multi-scale fusion
- Terrain analysis and threat markers on the fused image
- Mission log, fusion history and a summary dashboard

> The sensor views are simulated from the uploaded image, and the threat markers are randomly generated for demonstration. No real sensor data or trained detector is used.

## Tech stack

Python · Flask · NumPy · Pillow · scikit-image · HTML, CSS and JavaScript

## Run locally

```bash
pip install -r requirements.txt
python app.py
```

Open http://localhost:5000.
