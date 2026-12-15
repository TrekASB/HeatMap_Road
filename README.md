# HeatMap Road v0.1.0

Prototype for Trimble Connect project extensions. Enable GitHub Pages from main / root, then register https://trekasb.github.io/HeatMap_Road/manifest.json in Project Settings → Extensions. Open extension, select a local IFC file and choose Pset, property and value. Default: IFC_RIVeg / Overbygningslag / Slitelag if present.

Analysis: total triangle slope in percent or relative elevation in metres. Automatic mode uses upward-facing triangles for detected solids and nonvertical triangles for surfaces. This is a normal-based approximation, not a guaranteed upper-envelope extraction. CSV contains per-face statistics and IFC IDs. Uses separate Three.js viewport in extension, not native Trimble mesh coloring. IFC is processed locally in the browser; dependencies loaded from CDN. No project file download or crossfall/longitudinal separation yet. Browser/Trimble integration and geometry output require acceptance testing. Sample IFC is not included.


## v0.1.4 — runoff and project rules

Priority Flood with slope-weighted multi-direction routing on welded triangle graph, rainfall scenario, potential inflow, area balance and mesh diagnostics. Open mesh edges are assumed outlets; no hydraulic time model, drain capacities or external catchments. Use the top road surface only. Project rule JSON template is available in UI. Only approved, versioned, class-matched N100 rules with references and numeric limits are evaluated. No official numeric limits are bundled. Directional checks require user-confirmed straight segment and local reference direction; they do not replace alignment-based checks. IFC design geometry does not establish as-built compliance. Synthetic depression, flat and high-point tests passed for depth, area conservation and effective rain volume; live integration and production model validation remain outstanding.
