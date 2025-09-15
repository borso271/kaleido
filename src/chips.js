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
  const sampler = opts.samplerMode ?? state.sampler ?? 'uniform';

  const maxAttempts = 20000;
  let attempts = 0;

  // spatial hash for speed
  const cell = Math.max(4, (minSize + minGap) * 0.75);
  const grid = new Map();
  const keyOf = (x,y) => ((x/cell|0) + ',' + (y/cell|0));
  const nearby = (x,y) => {
    const gx = x/cell|0, gy = y/cell|0; const res=[];
    for (let yy=gy-1; yy<=gy+1; yy++) for (let xx=gx-1; xx<=gx+1; xx++){
      const arr = grid.get(xx+','+yy); if (arr) res.push(...arr);
    }
    return res;
  };

  function placeCandidate(x,y,size) {
    let ok = true;
    for (const c of nearby(x,y)){
      const dx = x - c.x, dy = y - c.y;
      const d = Math.hypot(dx,dy);
      if (d < (c.size + size + minGap)) { ok=false; break; }
    }
    if (!ok) return false;
    const a = Math.atan2(y,x);
    if (a <= aMin || a >= aMax) return false;
    const r = Math.hypot(x,y);
    if (r < (state.innerHole + size + 3) || r > (workR - size)) return false;

    const shapePick = (shapeMode === 'mix+' || shapeMode === 'mix')
      ? (rnd()<0.35 ? 'circle' : (rnd()<0.5 ? 'poly' : (rnd()<0.5?'star':'petal')))
      : (shapeMode === 'circles' ? 'circle' : (shapeMode==='polys'?'poly':shapeMode));

    const sides = 5 + (rnd()*4|0);
    const jitter = Array.from({length: sides}, () => 0.65 + rnd()*0.6);
    const spin = (rnd()*2-1) * 0.6;
    const ca = palette[(rnd()*palette.length)|0];

    const chip = {
      r, a, size, x, y,
      shape: shapePick,
      sides, jitter,
      col: ca,
      rot: rnd() * Math.PI * 2,
      vA: (rnd()*2-1) * (0.0003 + state.drift*0.00002),
      vR: (rnd()*2-1) * (0.02 + state.drift*0.002),
      vRot: spin * Math.PI/180
    };
    const k = keyOf(x,y); if (!grid.get(k)) grid.set(k, []); grid.get(k).push(chip);
    chips.push(chip);
    return true;
  }

  if (sampler === 'grid') {
    const radialSteps = Math.max(4, Math.floor(Math.sqrt(pieceCount)));
    const angSteps = Math.max(6, Math.floor(pieceCount / radialSteps));
    for (let ri=0; ri<radialSteps && chips.length < pieceCount; ri++){
      const rr = state.innerHole + (ri+0.5)/radialSteps * (workR - state.innerHole);
      for (let ai=0; ai<angSteps && chips.length < pieceCount; ai++){
        const aa = aMin + (ai+0.5)/angSteps * (aMax - aMin);
        const size = minSize + rnd() * (maxSize - minSize);
        const rj = (rnd()-0.5) * size;
        const aj = (rnd()-0.5) * (state.theta/angSteps) * 2;
        const x = (rr + rj) * Math.cos(aa + aj);
        const y = (rr + rj) * Math.sin(aa + aj);
        placeCandidate(x,y,size);
      }
    }
  }

  // Proper Bridson Poisson-disc in bounding square with wedge/ring rejection
  if (sampler === 'poisson') {
    const minDist = Math.max(4, minSize + minGap);
    const cellSize = minDist / Math.SQRT2;
    const cols = Math.ceil((2*R) / cellSize);
    const rows = Math.ceil((2*R) / cellSize);
    const gridP = new Array(cols * rows).fill(-1);
    const samples = [];
    const active = [];

    function gridIndex(x, y) {
      const gx = ((x + R) / cellSize) | 0;
      const gy = ((y + R) / cellSize) | 0;
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return -1;
      return gy * cols + gx;
    }

    function inWedge(x, y) {
      const r = Math.hypot(x,y);
      if (r < state.innerHole + minDist*0.5 || r > workR - minDist*0.5) return false;
      const a = Math.atan2(y,x);
      return a > aMin && a < aMax;
    }

    function fits(x, y) {
      const gi = gridIndex(x,y);
      if (gi < 0) return false;
      const gx = ((x + R) / cellSize) | 0;
      const gy = ((y + R) / cellSize) | 0;
      for (let yy = Math.max(0, gy-2); yy <= Math.min(rows-1, gy+2); yy++){
        for (let xx = Math.max(0, gx-2); xx <= Math.min(cols-1, gx+2); xx++){
          const sidx = gridP[yy*cols + xx];
          if (sidx >= 0){
            const s = samples[sidx];
            const dx = x - s.x, dy = y - s.y;
            if (dx*dx + dy*dy < minDist*minDist) return false;
          }
        }
      }
      return true;
    }

    function addSample(x, y){
      const idx = samples.length;
      samples.push({ x, y });
      const gi = gridIndex(x,y);
      if (gi >= 0) gridP[gi] = idx;
      active.push(idx);
    }

    // seed with a random point inside the wedge annulus
    for (let tries=0; tries<50 && samples.length===0; tries++){
      const rr = (state.innerHole + minDist) + rnd() * (workR - state.innerHole - 2*minDist);
      const aa = aMin + rnd() * (aMax - aMin);
      const x = rr * Math.cos(aa), y = rr * Math.sin(aa);
      if (inWedge(x,y)) addSample(x,y);
    }

    const K = 30;
    while (active.length && samples.length < pieceCount*2) {
      const ridx = (rnd() * active.length) | 0;
      const s = samples[active[ridx]];
      let placed = false;
      for (let i=0;i<K;i++){
        const ang = rnd() * TAU;
        const rad = minDist * (1 + rnd());
        const x = s.x + rad * Math.cos(ang);
        const y = s.y + rad * Math.sin(ang);
        if (!inWedge(x,y)) continue;
        if (!fits(x,y)) continue;
        addSample(x,y);
        placed = true; break;
      }
      if (!placed) active.splice(ridx,1);
    }

    // Size fitting pass: shuffle samples, grow within neighbors and bounds
    for (let i=samples.length-1; i>0; i--){ const j = (rnd()* (i+1))|0; const t = samples[i]; samples[i]=samples[j]; samples[j]=t; }
    const placed = [];
    function maxSizeAt(x, y) {
      let maxR = Math.min(
        (workR - Math.hypot(x,y)) - minGap,
        (Math.hypot(x,y) - state.innerHole) - minGap
      );
      for (const c of placed){
        const d = Math.hypot(x - c.x, y - c.y);
        maxR = Math.min(maxR, d - c.size - minGap);
      }
      return Math.max(0, maxR);
    }
    for (const s of samples){
      const m = maxSizeAt(s.x, s.y);
      if (m < minSize) continue;
      const size = Math.min(m, minSize + rnd()*(maxSize - minSize));
      const a = Math.atan2(s.y, s.x);
      const r = Math.hypot(s.x, s.y);
      const shapePick = (shapeMode === 'mix+' || shapeMode === 'mix')
        ? (rnd()<0.35 ? 'circle' : (rnd()<0.5 ? 'poly' : (rnd()<0.5?'star':'petal')))
        : (shapeMode === 'circles' ? 'circle' : (shapeMode==='polys'?'poly':shapeMode));
      const sides = 5 + (rnd()*4|0);
      const jitter = Array.from({length: sides}, () => 0.65 + rnd()*0.6);
      const spin = (rnd()*2-1) * 0.6;
      const ca = palette[(rnd()*palette.length)|0];
      placed.push({
        r, a, size, x: s.x, y: s.y,
        shape: shapePick,
        sides, jitter, col: ca,
        rot: rnd()*TAU,
        vA: (rnd()*2-1) * (0.0003 + state.drift*0.00002),
        vR: (rnd()*2-1) * (0.02 + state.drift*0.002),
        vRot: spin * Math.PI/180
      });
      if (placed.length >= pieceCount) break;
    }
    return placed;
  }

  // Spiral sampler: place along an Archimedean spiral with jitter
  if (sampler === 'spiral') {
    const turns = Math.max(1, Math.min(6, Math.ceil(pieceCount / 40)));
    const total = pieceCount;
    for (let i=0; i<total && chips.length < pieceCount; i++){
      const t = i / total * turns * TAU;
      const rr = state.innerHole + 8 + (workR - state.innerHole - 12) * (i / total);
      const aa = -state.theta/2 + (i / total) * (state.theta);
      const size = minSize + rnd() * (maxSize - minSize);
      const x = rr * Math.cos(aa + 0.2*Math.sin(t));
      const y = rr * Math.sin(aa + 0.2*Math.cos(t));
      placeCandidate(x,y,size);
    }
  }

  while (chips.length < pieceCount && attempts < maxAttempts) {
    attempts++;
    const size = minSize + rnd() * (maxSize - minSize);
    const r = (state.innerHole + size + 4) + rnd() * (workR - (state.innerHole + size + 6));
    const a = aMin + rnd() * (aMax - aMin);
    const x = r * Math.cos(a), y = r * Math.sin(a);
    if (sampler === 'poisson' || sampler === 'grid') {
      placeCandidate(x,y,size);
    } else {
      // uniform rejection same as before
      let ok = true;
      for (const c of chips) {
        const dx = x - c.x, dy = y - c.y;
        const d = Math.hypot(dx, dy);
        if (d < (c.size + size + minGap)) { ok = false; break; }
      }
      if (!ok) continue;
      const shapePick = (shapeMode === 'mix+' || shapeMode === 'mix')
        ? (rnd()<0.35 ? 'circle' : (rnd()<0.5 ? 'poly' : (rnd()<0.5?'star':'petal')))
        : (shapeMode === 'circles' ? 'circle' : (shapeMode==='polys'?'poly':shapeMode));
      const sides = 5 + (rnd()*4|0);
      const jitter = Array.from({length: sides}, () => 0.65 + rnd()*0.6);
      const spin = (rnd()*2-1) * 0.6;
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
      const k = keyOf(x,y); if (!grid.get(k)) grid.set(k, []); grid.get(k).push(chips[chips.length-1]);
    }
  }

  return chips;
}
