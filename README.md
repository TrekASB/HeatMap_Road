# HeatMap Road v0.1.0

Prototype for Trimble Connect project extensions. Enable GitHub Pages from main / root, then register https://trekasb.github.io/HeatMap_Road/manifest.json in Project Settings → Extensions. Open extension, select a local IFC file and choose Pset, property and value. Default: IFC_RIVeg / Overbygningslag / Slitelag if present.

Analysis: total triangle slope in percent or relative elevation in metres. Automatic mode uses upward-facing triangles for detected solids and nonvertical triangles for surfaces. This is a normal-based approximation, not a guaranteed upper-envelope extraction. CSV contains per-face statistics and IFC IDs. Uses separate Three.js viewport in extension, not native Trimble mesh coloring. IFC is processed locally in the browser; dependencies loaded from CDN. No project file download or crossfall/longitudinal separation yet. Browser/Trimble integration and geometry output require acceptance testing. Sample IFC is not included.
