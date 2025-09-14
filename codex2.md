
Geometry

- Slice jitter: small per-slice angle jitter for organic symmetry.
- Non-circular aperture: polygon, star, or image mask instead of ring.
- Radial bands: per-band piece density/size controls.
- Edge falloff: fade pieces near wedge edges to reduce seams.
- Inner spokes: draw N radial dividers with thickness/spacing controls.

Pieces & Placement

- Samplers: uniform, Poisson‑disc, blue‑noise, grid‑perturbed selection.
- Shape library: stars, rounded polys, petals, teardrops, capsules.
- Per‑shape params: sides, roundness, stroke width, corner jitter.
- Overlap modes: allow overlaps with z‑order, or strict no‑overlap.
- Force fields: radial/spiral attractors to bias positions and rotation.
- Layers: multiple chip layers with independent settings and blend.

Color & Appearance

- HSL sliders: global hue shift, saturation, brightness, contrast.
- Per‑ring palette: map colors by radius or angle.
- Gradients: radial/linear gradients inside pieces; multi‑stop palettes.
- Blend modes: normal, screen, multiply, overlay for richer mixing.
- Effects: glow/bloom, chromatic aberration, grain/paper texture.
- Palette tools: lock certain colors, shuffle order, avoid adjacency.

Motion & Animation

- Per‑layer animation: independent rotation speeds and drifts.
- Easing profiles: ease‑in/out or noise‑driven drift, pause on edges.
- Audio reactive: tie rotation/drift/size to microphone FFT bands.
- Keyframes: record parameter snapshots and tween between them.
- Physics: soft collisions or flocking among pieces within wedge.

Symmetry & Replication

- Symmetry modes: cyclic only, dihedral, kaleidoscopic n/m with per‑slice transform.
- Asymmetric slices: alternate scale/opacity/offset every k slices.
- Recursion: render mandala as a piece source for next iteration.

Workflow & UX

- Presets: curated styles; star favorites; random within preset bounds.
- Seed management: lock/unlock seed, seed history, copyable seed.
- Undo/redo: parameter and rebuild history with timeline scrubber.
- Tooltips + hotkeys: hover help and one‑key toggles (A animate, R rebuild).
- Responsive UI: compact mobile controls, draggable panel, fullscreen toggle.

Import/Export

- Config JSON: save/load full state; drag‑drop preset file.
- URL share: serialize state to URL hash for instant sharing.
- Batch export: render N random seeds at 4K with filename schema.
- SVG export: vectorize polygons/circles for print; optional outline strokes.
- Tileable output: enforce seamless tiling for wallpaper.

Performance & Quality

- High‑DPI render: upscale export factor and fit‑to‑print sizes.
- OffscreenCanvas/WebWorker: background wedge build and compositing.
- WebGL path: shader‑based replication and post‑effects for 60fps at high S.
- Caching: memoize wedges per seed/settings; partial redraw when only rotation changes.

Low‑effort, high‑impact first steps

- Add HSL sliders, blend modes, and per‑layer opacity.
- Presets + seed lock + URL share.
- Layers panel to stack 2–3 independent chip sets.
- SVG/4× PNG export with export size selector.

Want me to implement a first pass with layers, HSL controls, and shareable URLs?