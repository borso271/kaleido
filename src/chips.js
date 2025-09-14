const TAU = Math.PI * 2;

function pick(arr, rnd) { return arr[(rnd() * arr.length) | 0]; }

export function buildChips(state, palette, rnd, opts = {}) {
  const chips = [];
  const R = state.radius;
  const workR = Math.max(10, R - (state.ringThick + 4));
  const aMin = -state.theta/2 + 0.015;
  const aMax =  state.theta/2 - 0.015;
  const pieceCount = (opts.pieceCount ?? state.pieceCount) | 0;
  const minSize = opts.minSize ?? state.minSize;
  const maxSize = opts.maxSize ?? state.maxSize;
  const minGap = opts.minGap ?? state.minGap;
  const shapeMode = opts.shapeMode ?? state.shapeMode;

  const maxAttempts = 20000;
  let attempts = 0;

  while (chips.length < pieceCount && attempts < maxAttempts) {
    attempts++;
    const size = minSize + rnd() * (maxSize - minSize);
    const r = (state.innerHole + size + 4) + rnd() * (workR - (state.innerHole + size + 6));
    const a = aMin + rnd() * (aMax - aMin);

    const x = r * Math.cos(a), y = r * Math.sin(a);
    let ok = true;
    for (const c of chips) {
      const dx = x - c.x, dy = y - c.y;
      const d = Math.hypot(dx, dy);
      if (d < (c.size + size + minGap)) { ok = false; break; }
    }
    if (!ok) continue;

    const shapePick = (shapeMode === 'mix')
      ? (rnd() < 0.45 ? 'circle' : 'poly')
      : (shapeMode === 'circles' ? 'circle' : 'poly');

    const sides = 5 + (rnd()*4|0); // 5..8
    const jitter = Array.from({length: sides}, () => 0.65 + rnd()*0.6);
    const spin = (rnd()*2-1) * 0.6; // deg/s (converted later)
    const ca = pick(palette, rnd);

    chips.push({
      r, a, size, x, y,
      shape: shapePick,
      sides, jitter,
      col: ca,
      rot: rnd() * TAU,
      vA: (rnd()*2-1) * (0.0003 + state.drift*0.00002),
      vR: (rnd()*2-1) * (0.02 + state.drift*0.002),
      vRot: spin * Math.PI/180
    });
  }

  return chips;
}
