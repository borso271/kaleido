import { palettes, parseCustomColors } from './palettes.js';
import { createRng } from './rng.js';
import { buildChips } from './chips.js';
import { drawWedge, drawWedgeLayers } from './render/wedge.js';
import { replicate } from './render/replicate.js';
import { createStore } from './store.js';
import { attachControls } from './ui/controls.js';
import { applyHashToStore, subscribeShare } from './ui/share.js';
import { applyPreset } from './ui/presets.js';

const TAU = Math.PI * 2;

const $ = id => document.getElementById(id);

export function startApp() {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  // Offscreen wedge canvas
  const wedge = document.createElement('canvas');
  const wctx = wedge.getContext('2d');

  // UI elements
  const ui = {
    slices: $('slices'),
    mirrorAlt: $('mirrorAlt'),
    ringThick: $('ringThick'),
    innerHole: $('innerHole'),
    seamW: $('seamW'),
    rings: $('rings'),
    pieces: $('pieces'),
    minSize: $('minSize'),
    maxSize: $('maxSize'),
    gap: $('gap'),
    shapeMode: $('shapeMode'),
    palette: $('palette'),
    customColors: $('customColors'),
    animate: $('animate'),
    rotSpeed: $('rotSpeed'),
    drift: $('drift'),
    preset: $('preset'),
    seedLock: $('seedLock'),
    hueShift: $('hueShift'),
    sat: $('sat'),
    light: $('light'),
    // layer controls
    layer1Enabled: $('layer1Enabled'), layer1Opacity: $('layer1Opacity'), layer1Blend: $('layer1Blend'), layer1Pieces: $('layer1Pieces'), layer1Shape: $('layer1Shape'), layer1Palette: $('layer1Palette'),
    layer2Enabled: $('layer2Enabled'), layer2Opacity: $('layer2Opacity'), layer2Blend: $('layer2Blend'), layer2Pieces: $('layer2Pieces'), layer2Shape: $('layer2Shape'), layer2Palette: $('layer2Palette'),
    layer3Enabled: $('layer3Enabled'), layer3Opacity: $('layer3Opacity'), layer3Blend: $('layer3Blend'), layer3Pieces: $('layer3Pieces'), layer3Shape: $('layer3Shape'), layer3Palette: $('layer3Palette'),
    reseed: $('reseed'),
    rebuild: $('rebuild'),
    save: $('save'),
  };

  // State (managed by tiny store; in-place mutation)
  const initialState = {
    seed: Math.random()*1e9|0,
    slices: +ui.slices.value,
    mirror: ui.mirrorAlt.checked,
    ringThick: +ui.ringThick.value,
    innerHole: +ui.innerHole.value,
    seamW: +ui.seamW.value,
    rings: +ui.rings.value,
    pieceCount: +ui.pieces.value,
    minSize: +ui.minSize.value,
    maxSize: +ui.maxSize.value,
    minGap: +ui.gap.value,
    shapeMode: ui.shapeMode.value,
    paletteName: ui.palette.value,
    customColors: ui.customColors.value,
    animate: ui.animate.checked,
    rotSpeed: (+ui.rotSpeed.value) * Math.PI/180,
    drift: +ui.drift.value,
    seedLock: !!(ui.seedLock && ui.seedLock.checked),
    hueShift: +(ui.hueShift?.value || 0),
    sat: +(ui.sat?.value || 100),
    light: +(ui.light?.value || 100),
    baseRot: 0,
    radius: 0,
    theta: 0,
    chips: []
  };

  const store = createStore(initialState);
  const state = store.get();

  // Initialize layers (3 layers default)
  if (!state.layers) {
    state.layers = [
      { enabled: true,  opacity: 1.0, blend: 'source-over', pieceCount: state.pieceCount, shapeMode: 'inherit', paletteName: 'inherit', chips: [] },
      { enabled: false, opacity: 0.8, blend: 'screen',      pieceCount: Math.max(20, Math.round(state.pieceCount * 0.7)), shapeMode: 'inherit', paletteName: 'inherit', chips: [] },
      { enabled: false, opacity: 0.6, blend: 'multiply',    pieceCount: Math.max(15, Math.round(state.pieceCount * 0.5)), shapeMode: 'inherit', paletteName: 'inherit', chips: [] }
    ];
  }

  let rnd = createRng(state.seed);

  function currentPalette() {
    if (state.paletteName === 'custom') {
      const list = parseCustomColors(ui.customColors.value);
      if (list) return list;
    }
    return palettes[state.paletteName] || palettes.electric;
  }

  function paletteForLayer(layer) {
    const name = layer.paletteName || 'inherit';
    if (name === 'inherit') return currentPalette();
    if (name === 'custom') {
      const list = parseCustomColors(ui.customColors.value);
      if (list) return list;
      return palettes.electric;
    }
    return palettes[name] || currentPalette();
  }

  function syncFromUI() {
    const slices = (+ui.slices.value)|0;
    const minSize = +ui.minSize.value;
    const maxSize = Math.max(+ui.maxSize.value, minSize+1);
    store.set({
      slices,
      mirror: ui.mirrorAlt.checked,
      ringThick: +ui.ringThick.value,
      innerHole: +ui.innerHole.value,
      seamW: +ui.seamW.value,
      rings: +ui.rings.value,
      pieceCount: +ui.pieces.value,
      minSize,
      maxSize,
      minGap: +ui.gap.value,
      shapeMode: ui.shapeMode.value,
      paletteName: ui.palette.value,
      customColors: ui.customColors.value,
      animate: ui.animate.checked,
      rotSpeed: (+ui.rotSpeed.value) * Math.PI/180,
      drift: +ui.drift.value,
      seedLock: !!(ui.seedLock && ui.seedLock.checked),
      hueShift: +(ui.hueShift?.value || 0),
      sat: +(ui.sat?.value || 100),
      light: +(ui.light?.value || 100),
      theta: TAU / Math.max(1, slices)
    });
  }

  function rebuildChips() {
    // Build chips per layer with derived seeds for determinism
    state.layers.forEach((layer, idx) => {
      if (!layer.enabled) { layer.chips = []; return; }
      const lseed = (state.seed ^ ((idx+1) * 0x9e3779b9)) >>> 0;
      const lrnd = createRng(lseed);
      const opts = {
        pieceCount: layer.pieceCount ?? state.pieceCount,
        shapeMode: layer.shapeMode && layer.shapeMode !== 'inherit' ? layer.shapeMode : state.shapeMode,
        minSize: state.minSize,
        maxSize: state.maxSize,
        minGap: state.minGap
      };
      layer.chips = buildChips(state, paletteForLayer(layer), lrnd, opts);
    });
  }

  function resize() {
    const rect = document.getElementById('stage').getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.floor(rect.width * dpr);
    const H = Math.floor(rect.height * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    state.radius = Math.floor(Math.min(W, H) * 0.48);
    state.theta = TAU / Math.max(1, state.slices);
    drawWedgeLayers(wedge, wctx, state, state.layers);
    replicate(ctx, canvas, wedge, state);
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last)/1000);
    last = now;

    state.baseRot += state.rotSpeed * dt;

    if (state.animate) {
      const aMin = -state.theta/2 + 0.01;
      const aMax =  state.theta/2 - 0.01;
      const workR = Math.max(10, state.radius - (state.ringThick + 4));
      for (const layer of state.layers) {
        if (!layer.enabled) continue;
        for (const c of layer.chips) {
          c.a += c.vA * dt;
          c.r += c.vR * dt;
          c.rot += c.vRot * dt;
  
          c.vA *= 0.999;
          c.vR *= 0.999;
  
          const minR = state.innerHole + c.size + 3;
          const maxR = workR - c.size;
          if (c.a < aMin){ c.a = aMin + (aMin - c.a); c.vA = -c.vA; }
          if (c.a > aMax){ c.a = aMax - (c.a - aMax); c.vA = -c.vA; }
          if (c.r < minR){ c.r = minR + (minR - c.r); c.vR = -c.vR; }
          if (c.r > maxR){ c.r = maxR - (c.r - maxR); c.vR = -c.vR; }
        }
      }
    }

    drawWedgeLayers(wedge, wctx, state, state.layers);
    replicate(ctx, canvas, wedge, state);
    requestAnimationFrame(tick);
  }

  function setUIFromState() {
    ui.slices.value = String(state.slices);
    ui.mirrorAlt.checked = !!state.mirror;
    ui.ringThick.value = String(state.ringThick);
    ui.innerHole.value = String(state.innerHole);
    ui.seamW.value = String(state.seamW);
    ui.rings.value = String(state.rings);
    ui.pieces.value = String(state.pieceCount);
    ui.minSize.value = String(state.minSize);
    ui.maxSize.value = String(state.maxSize);
    ui.gap.value = String(state.minGap);
    ui.shapeMode.value = state.shapeMode;
    ui.palette.value = state.paletteName;
    ui.customColors.value = state.customColors;
    ui.animate.checked = !!state.animate;
    ui.rotSpeed.value = String(Math.round((state.rotSpeed * 180/Math.PI))); // deg
    ui.drift.value = String(state.drift);
    if (ui.hueShift) ui.hueShift.value = String(state.hueShift || 0);
    if (ui.sat) ui.sat.value = String(state.sat || 100);
    if (ui.light) ui.light.value = String(state.light || 100);
    // Reflect layers
    const L = state.layers;
    if (L) {
      const setVal = (i, key, val) => { const el = ui[`layer${i}${key}`]; if (el) el.value = String(val); };
      const setChk = (i, key, val) => { const el = ui[`layer${i}${key}`]; if (el) el.checked = !!val; };
      for (let i=1;i<=Math.min(3, L.length); i++){
        const layer = L[i-1];
        setChk(i, 'Enabled', layer.enabled);
        setVal(i, 'Opacity', Math.round((layer.opacity??1)*100));
        setVal(i, 'Blend', layer.blend || 'source-over');
        setVal(i, 'Pieces', layer.pieceCount ?? state.pieceCount);
        setVal(i, 'Shape', layer.shapeMode || 'inherit');
        setVal(i, 'Palette', layer.paletteName || 'inherit');
      }
    }
  }

  function attach() {
    attachControls(ui, {
      onInputChange: (id) => {
        syncFromUI();
        if (['pieces','minSize','maxSize','gap','shapeMode','palette','customColors'].includes(id)) {
          rebuildChips();
        }
        drawWedgeLayers(wedge, wctx, state, state.layers);
        replicate(ctx, canvas, wedge, state);
      },
      onReseed: () => {
        if (!state.seedLock) state.seed = (Math.random()*1e9)|0;
        ui.slices.value = 8 + (Math.random()*68|0);
        ui.ringThick.value = Math.random() < 0.8 ? (8 + Math.random()*28|0) : 0;
        ui.rings.value = Math.random()*8|0;
        ui.seamW.value = (Math.random()*6|0)+1;
        ui.innerHole.value = Math.random()*80|0;
        ui.pieces.value = 60 + (Math.random()*220|0);
        ui.minSize.value = 4 + (Math.random()*14|0);
        ui.maxSize.value = (+ui.minSize.value) + 10 + (Math.random()*40|0);
        ui.gap.value = Math.random()*12|0;
        ui.shapeMode.value = ['mix','circles','polys'][Math.random()*3|0];
        const keys = Object.keys(palettes);
        ui.palette.value = keys[Math.random()*keys.length|0];
        ui.rotSpeed.value = (-40 + Math.random()*80).toFixed(0);
        ui.drift.value = (Math.random()*70|0);
        syncFromUI(); rebuildChips(); drawWedgeLayers(wedge, wctx, state, state.layers); replicate(ctx, canvas, wedge, state);
      },
      onRebuild: () => {
        if (!state.seedLock) state.seed = (Math.random()*1e9)|0;
        rebuildChips(); drawWedgeLayers(wedge, wctx, state, state.layers); replicate(ctx, canvas, wedge, state);
      },
      onSave: () => {
        const a = document.createElement('a');
        a.download = `kaleidoscope_${state.slices}slices_${Date.now()}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
      }
    });

    // Handle preset selection
    if (ui.preset) {
      ui.preset.addEventListener('input', () => {
        const name = ui.preset.value;
        if (!name || name === 'none') return; // keep None as neutral
        applyPreset(name, store);
        setUIFromState();
        rebuildChips();
        drawWedgeLayers(wedge, wctx, state, state.layers);
        replicate(ctx, canvas, wedge, state);
      });
    }

    // Layer handlers
    function rebuildLayer(index) {
      const layer = state.layers[index];
      if (!layer.enabled) { layer.chips = []; return; }
      const lseed = (state.seed ^ ((index+1) * 0x9e3779b9)) >>> 0;
      const lrnd = createRng(lseed);
      const opts = {
        pieceCount: layer.pieceCount ?? state.pieceCount,
        shapeMode: layer.shapeMode && layer.shapeMode !== 'inherit' ? layer.shapeMode : state.shapeMode,
        minSize: state.minSize,
        maxSize: state.maxSize,
        minGap: state.minGap
      };
      layer.chips = buildChips(state, paletteForLayer(layer), lrnd, opts);
    }

    function updateLayer(index, patch, needsRebuild) {
      Object.assign(state.layers[index], patch);
      if (needsRebuild) rebuildLayer(index);
      drawWedgeLayers(wedge, wctx, state, state.layers);
      replicate(ctx, canvas, wedge, state);
    }

    [1,2,3].forEach(i => {
      const idx = i-1;
      ui[`layer${i}Enabled`]?.addEventListener('input', () => {
        updateLayer(idx, { enabled: ui[`layer${i}Enabled`].checked }, true);
      });
      ui[`layer${i}Opacity`]?.addEventListener('input', () => {
        updateLayer(idx, { opacity: (+ui[`layer${i}Opacity`].value)/100 }, false);
      });
      ui[`layer${i}Blend`]?.addEventListener('input', () => {
        updateLayer(idx, { blend: ui[`layer${i}Blend`].value }, false);
      });
      ui[`layer${i}Pieces`]?.addEventListener('input', () => {
        updateLayer(idx, { pieceCount: (+ui[`layer${i}Pieces`].value)|0 }, true);
      });
      ui[`layer${i}Shape`]?.addEventListener('input', () => {
        updateLayer(idx, { shapeMode: ui[`layer${i}Shape`].value }, true);
      });
      ui[`layer${i}Palette`]?.addEventListener('input', () => {
        updateLayer(idx, { paletteName: ui[`layer${i}Palette`].value }, true);
      });
    });
  }

  function init() {
    // Import from URL if present, then reflect to UI
    applyHashToStore(store);
    setUIFromState();
    syncFromUI();
    window.addEventListener('resize', resize);
    attach();
    rebuildChips();
    resize();
    subscribeShare(store);
    requestAnimationFrame(tick);
  }

  init();
}
