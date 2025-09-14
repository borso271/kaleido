// Named presets as partial state overrides (do not touch seed/baseRot/radius/theta/chips)
export const PRESETS = {
  none: { label: '— None —', values: {} },
  electric_bloom: {
    label: 'Electric Bloom',
    values: {
      slices: 36, mirror: true, rings: 3, seamW: 2,
      ringThick: 14, innerHole: 18,
      pieceCount: 140, minSize: 6, maxSize: 20, minGap: 6,
      shapeMode: 'mix', paletteName: 'electric', animate: false,
      rotSpeed: 10 * Math.PI/180, drift: 25
    }
  },
  fire_burst: {
    label: 'Fire Burst',
    values: {
      slices: 24, mirror: true, rings: 2, seamW: 2,
      ringThick: 10, innerHole: 10,
      pieceCount: 180, minSize: 5, maxSize: 28, minGap: 4,
      shapeMode: 'polys', paletteName: 'fire', animate: true,
      rotSpeed: 20 * Math.PI/180, drift: 35
    }
  },
  ice_calm: {
    label: 'Icy Calm',
    values: {
      slices: 48, mirror: true, rings: 4, seamW: 1,
      ringThick: 18, innerHole: 24,
      pieceCount: 120, minSize: 8, maxSize: 22, minGap: 8,
      shapeMode: 'circles', paletteName: 'ice', animate: false,
      rotSpeed: 0, drift: 5
    }
  },
  pastel_petals: {
    label: 'Pastel Petals',
    values: {
      slices: 30, mirror: true, rings: 3, seamW: 1,
      ringThick: 12, innerHole: 12,
      pieceCount: 160, minSize: 6, maxSize: 26, minGap: 5,
      shapeMode: 'polys', paletteName: 'pastel', animate: true,
      rotSpeed: 8 * Math.PI/180, drift: 18
    }
  },
  mono_minimal: {
    label: 'Mono Minimal',
    values: {
      slices: 18, mirror: true, rings: 1, seamW: 2,
      ringThick: 8, innerHole: 8,
      pieceCount: 90, minSize: 10, maxSize: 24, minGap: 10,
      shapeMode: 'circles', paletteName: 'mono', animate: false,
      rotSpeed: -6 * Math.PI/180, drift: 10
    }
  }
};

export function listPresets() {
  return Object.entries(PRESETS).map(([id, {label}]) => ({ id, label }));
}

export function applyPreset(name, store) {
  const p = PRESETS[name];
  if (!p) return;
  store.set({ ...p.values });
}

