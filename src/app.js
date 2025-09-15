import { palettes, parseCustomColors } from './palettes.js';
import { createRng } from './rng.js';
import { buildChips } from './chips.js';
import { drawWedge } from './render/wedge.js';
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

  // Debug overlay
  const dbg = document.createElement('div');
  Object.assign(dbg.style, {
    position: 'fixed', top: '6px', left: '6px', padding: '6px 8px',
    background: 'rgba(0,0,0,0.6)', color: '#9aa0a6', border: '1px solid #262626',
    borderRadius: '6px', font: '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    zIndex: 9999
  });
  dbg.id = 'debug';
  document.body.appendChild(dbg);
  let lastChipCount = -1;
  function updateDebug(where = ''){
    const total = (state.chips?.length || 0);
    dbg.textContent = `dbg ${where} • chips:${total} R:${state.radius} θ:${(state.theta*180/Math.PI).toFixed(1)}°`;
    if (total !== lastChipCount) {
      lastChipCount = total;
      if (total === 0) {
        console.warn('[mandala] No chips to draw. radius=%d, innerHole=%d, ringThick=%d, minSize=%d, maxSize=%d, gap=%d', state.radius, state.innerHole, state.ringThick, state.minSize, state.maxSize, state.minGap);
      } else {
        console.log('[mandala] Chips:', total);
      }
    }
  }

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
    symMode: $('symMode'),
    skip: $('skip'),
    slicePeriod: $('slicePeriod'),
    sliceScaleAmp: $('sliceScaleAmp'),
    sliceOpacityAmp: $('sliceOpacityAmp'),
    sliceHueAmp: $('sliceHueAmp'),
    spiralScale: $('spiralScale'),
    spiralRotate: $('spiralRotate'),
    wedgeClip: $('wedgeClip'),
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
    sampler: ui.sampler ? ui.sampler.value : 'uniform',
    symMode: ui.symMode ? ui.symMode.value : 'dihedral',
    skip: +(ui.skip?.value || 1),
    slicePeriod: +(ui.slicePeriod?.value || 6),
    sliceScaleAmp: +(ui.sliceScaleAmp?.value || 0),
    sliceOpacityAmp: +(ui.sliceOpacityAmp?.value || 0),
    sliceHueAmp: +(ui.sliceHueAmp?.value || 0),
    paletteName: ui.palette.value,
    customColors: ui.customColors.value,
    animate: ui.animate.checked,
    rotSpeed: (+ui.rotSpeed.value) * Math.PI/180,
    drift: +ui.drift.value,
    seedLock: !!(ui.seedLock && ui.seedLock.checked),
    hueShift: +(ui.hueShift?.value || 0),
    sat: +(ui.sat?.value || 100),
    light: +(ui.light?.value || 100),
    symMode: ui.symMode ? ui.symMode.value : 'dihedral',
    skip: +(ui.skip?.value || 1),
    slicePeriod: +(ui.slicePeriod?.value || 6),
    sliceScaleAmp: +(ui.sliceScaleAmp?.value || 0),
    sliceOpacityAmp: +(ui.sliceOpacityAmp?.value || 0),
    sliceHueAmp: +(ui.sliceHueAmp?.value || 0),
    spiralScale: +(ui.spiralScale?.value || 0),
    spiralRotate: +(ui.spiralRotate?.value || 0),
    wedgeClip: ui.wedgeClip ? ui.wedgeClip.value : 'sector',
    innerReps: +(ui.innerReps?.value || 0),
    innerScale: +(ui.innerScale?.value || -25),
    innerRotate: +(ui.innerRotate?.value || 0),
    innerOpacity: +(ui.innerOpacity?.value || 0),
    baseRot: 0,
    radius: 0,
    theta: 0,
    chips: []
  };

  const store = createStore(initialState);
  const state = store.get();

  // Single layer mode: state.chips only

  let rnd = createRng(state.seed);
  let needsWedge = true;

  function currentPalette() {
    if (state.paletteName === 'custom') {
      const list = parseCustomColors(ui.customColors.value);
      if (list) return list;
    }
    return palettes[state.paletteName] || palettes.electric;
  }

  // No per-layer palette resolver (layers removed)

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
      sampler: ui.sampler ? ui.sampler.value : 'uniform',
      symMode: ui.symMode ? ui.symMode.value : 'dihedral',
      skip: +(ui.skip?.value || 1),
      slicePeriod: +(ui.slicePeriod?.value || 6),
      sliceScaleAmp: +(ui.sliceScaleAmp?.value || 0),
      sliceOpacityAmp: +(ui.sliceOpacityAmp?.value || 0),
      sliceHueAmp: +(ui.sliceHueAmp?.value || 0),
      paletteName: ui.palette.value,
      customColors: ui.customColors.value,
      animate: ui.animate.checked,
      rotSpeed: (+ui.rotSpeed.value) * Math.PI/180,
      drift: +ui.drift.value,
      seedLock: !!(ui.seedLock && ui.seedLock.checked),
      hueShift: +(ui.hueShift?.value || 0),
      sat: +(ui.sat?.value || 100),
      light: +(ui.light?.value || 100),
      symMode: ui.symMode ? ui.symMode.value : 'dihedral',
      skip: +(ui.skip?.value || 1),
      slicePeriod: +(ui.slicePeriod?.value || 6),
      sliceScaleAmp: +(ui.sliceScaleAmp?.value || 0),
      sliceOpacityAmp: +(ui.sliceOpacityAmp?.value || 0),
      sliceHueAmp: +(ui.sliceHueAmp?.value || 0),
      spiralScale: +(ui.spiralScale?.value || 0),
      spiralRotate: +(ui.spiralRotate?.value || 0),
      wedgeClip: ui.wedgeClip ? ui.wedgeClip.value : 'sector',
      innerReps: +(ui.innerReps?.value || 0),
      innerScale: +(ui.innerScale?.value || -25),
      innerRotate: +(ui.innerRotate?.value || 0),
      innerOpacity: +(ui.innerOpacity?.value || 0),
      theta: TAU / Math.max(1, slices)
    });
  }

  function rebuildChips() {
    rnd = createRng(state.seed);
    state.chips = buildChips(state, currentPalette(), rnd, { samplerMode: state.sampler || 'uniform' });
    needsWedge = true;
    updateDebug('rebuild');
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
    needsWedge = true;
    drawWedge(wedge, wctx, state, state.chips);
    replicate(ctx, canvas, wedge, state);
    updateDebug('resize');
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
      for (const c of state.chips) {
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

    if (state.animate) needsWedge = true;
    if (needsWedge) { drawWedge(wedge, wctx, state, state.chips); needsWedge = false; }
    replicate(ctx, canvas, wedge, state);
    updateDebug('tick');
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
    if (ui.sampler) ui.sampler.value = state.sampler || 'uniform';
    if (ui.symMode) ui.symMode.value = state.symMode || 'dihedral';
    if (ui.skip) ui.skip.value = String(state.skip||1);
    if (ui.slicePeriod) ui.slicePeriod.value = String(state.slicePeriod||6);
    if (ui.sliceScaleAmp) ui.sliceScaleAmp.value = String(state.sliceScaleAmp||0);
    if (ui.sliceOpacityAmp) ui.sliceOpacityAmp.value = String(state.sliceOpacityAmp||0);
    if (ui.sliceHueAmp) ui.sliceHueAmp.value = String(state.sliceHueAmp||0);
    ui.palette.value = state.paletteName;
    ui.customColors.value = state.customColors;
    ui.animate.checked = !!state.animate;
    ui.rotSpeed.value = String(Math.round((state.rotSpeed * 180/Math.PI))); // deg
    ui.drift.value = String(state.drift);
    if (ui.hueShift) ui.hueShift.value = String(state.hueShift || 0);
    if (ui.sat) ui.sat.value = String(state.sat || 100);
    if (ui.light) ui.light.value = String(state.light || 100);
    if (ui.symMode) ui.symMode.value = state.symMode || 'dihedral';
    if (ui.skip) ui.skip.value = String(state.skip || 1);
    if (ui.slicePeriod) ui.slicePeriod.value = String(state.slicePeriod || 6);
    if (ui.sliceScaleAmp) ui.sliceScaleAmp.value = String(state.sliceScaleAmp || 0);
    if (ui.sliceOpacityAmp) ui.sliceOpacityAmp.value = String(state.sliceOpacityAmp || 0);
    if (ui.sliceHueAmp) ui.sliceHueAmp.value = String(state.sliceHueAmp || 0);
    if (ui.spiralScale) ui.spiralScale.value = String(state.spiralScale || 0);
    if (ui.spiralRotate) ui.spiralRotate.value = String(state.spiralRotate || 0);
    if (ui.wedgeClip) ui.wedgeClip.value = state.wedgeClip || 'sector';
    if (ui.innerReps) ui.innerReps.value = String(state.innerReps || 0);
    if (ui.innerScale) ui.innerScale.value = String(state.innerScale ?? -25);
    if (ui.innerRotate) ui.innerRotate.value = String(state.innerRotate || 0);
    if (ui.innerOpacity) ui.innerOpacity.value = String(state.innerOpacity || 0);
  }

  function attach() {
    attachControls(ui, {
      onInputChange: (id) => {
        syncFromUI();
        if (['pieces','minSize','maxSize','gap','shapeMode','sampler','palette','customColors'].includes(id)) {
          rebuildChips();
        } else if (['hueShift','sat','light','innerReps','innerScale','innerRotate','innerOpacity','slices','wedgeClip','innerHole'].includes(id)) {
          needsWedge = true;
        }
        if (needsWedge) { drawWedge(wedge, wctx, state, state.chips); needsWedge = false; }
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
        ui.shapeMode.value = ['mix','mix+','circles','polys','stars','petals'][Math.random()*6|0];
        const keys = Object.keys(palettes);
        ui.palette.value = keys[Math.random()*keys.length|0];
        if (ui.sampler) ui.sampler.value = ['uniform','poisson','grid','spiral'][Math.random()*4|0];
        if (ui.symMode) ui.symMode.value = ['dihedral','cyclic','star','spiral'][Math.random()*4|0];
        if (ui.symMode && ui.symMode.value === 'star') ui.skip.value = String(2 + (Math.random()*Math.max(2, (+ui.slices.value/2|0)-2)|0));
        if (ui.slicePeriod) ui.slicePeriod.value = String(3 + (Math.random()*9|0));
        if (ui.sliceScaleAmp) ui.sliceScaleAmp.value = String((-20 + Math.random()*40)|0);
        if (ui.sliceOpacityAmp) ui.sliceOpacityAmp.value = String((Math.random()*30)|0);
        if (ui.sliceHueAmp) ui.sliceHueAmp.value = String((-90 + Math.random()*180)|0);
        if (ui.spiralScale) ui.spiralScale.value = String((-3 + Math.random()*6)|0);
        if (ui.spiralRotate) ui.spiralRotate.value = String((-8 + Math.random()*16)|0);
        if (ui.wedgeClip) ui.wedgeClip.value = Math.random()<0.25 ? 'triangle' : 'sector';
        ui.rotSpeed.value = (-40 + Math.random()*80).toFixed(0);
        ui.drift.value = (Math.random()*70|0);
        syncFromUI(); rebuildChips(); drawWedge(wedge, wctx, state, state.chips); replicate(ctx, canvas, wedge, state);
      },
      onRebuild: () => {
        if (!state.seedLock) state.seed = (Math.random()*1e9)|0;
        rebuildChips(); drawWedge(wedge, wctx, state, state.chips); replicate(ctx, canvas, wedge, state);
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
        drawWedge(wedge, wctx, state, state.chips);
        replicate(ctx, canvas, wedge, state);
      });
    }
    // Layers removed
  }

  function init() {
    // Import from URL if present, then reflect to UI
    applyHashToStore(store);
    setUIFromState();
    syncFromUI();
    window.addEventListener('resize', resize);
    attach();
    // Ensure radius/theta are set before generating chips
    resize();
    rebuildChips();
    drawWedge(wedge, wctx, state, state.chips);
    replicate(ctx, canvas, wedge, state);
    updateDebug('init');
    subscribeShare(store);
    requestAnimationFrame(tick);
  }

  init();
}
