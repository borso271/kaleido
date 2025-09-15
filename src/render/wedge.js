import { adjustColorHex } from '../color/color.js';
const TAU = Math.PI * 2;

export function drawWedge(wedge, wctx, state, chips) {
  const R = state.radius;
  const size = Math.ceil(R*2+2);
  if (wedge.width !== size) { wedge.width = wedge.height = size; }

  wctx.setTransform(1,0,0,1,0,0);
  wctx.clearRect(0,0,wedge.width,wedge.height);
  wctx.translate(R, R);

  const sectorR = R - 0.5;
  wctx.save();
  wctx.beginPath();
  if ((state.wedgeClip||'sector') === 'triangle') {
    // Isosceles triangle with apex at origin and base at radius R across ±theta/2
    const a0 = -state.theta/2, a1 = state.theta/2;
    wctx.moveTo(0,0);
    wctx.lineTo(sectorR*Math.cos(a0), sectorR*Math.sin(a0));
    wctx.lineTo(sectorR*Math.cos(a1), sectorR*Math.sin(a1));
    wctx.closePath();
  } else {
    wctx.moveTo(0,0);
    wctx.arc(0,0, sectorR, -state.theta/2, state.theta/2, false);
    wctx.closePath();
  }
  wctx.clip();

  wctx.fillStyle = '#000';
  wctx.fillRect(-R,-R,2*R,2*R);

  for (const c of chips) {
    const repeats = Math.max(0, state.innerReps|0);
    const sstep = 1 + (state.innerScale||0)/100; // <1 shrinks inward
    const rstep = (state.innerRotate||0) * Math.PI/180;
    const astep = 1 + (state.innerOpacity||0)/100; // alpha multiplier per step
    for (let j=0; j<=repeats; j++){
      const scale = (j===0) ? 1 : Math.max(0.05, Math.pow(sstep, j));
      const rr = c.r * scale;
      const size = c.size * scale;
      if (rr - size < (state.innerHole||0) + 1) continue; // avoid hole
      const x = rr * Math.cos(c.a);
      const y = rr * Math.sin(c.a);
      wctx.save();
      wctx.translate(x, y);
      wctx.rotate(c.rot + j*rstep);
      const baseAlpha = 0.94;
      const alpha = Math.max(0, Math.min(1, baseAlpha * (j===0 ? 1 : Math.pow(astep, j))));
      wctx.globalAlpha = alpha;
      const fill = state && (state.hueShift || state.sat || state.light)
        ? adjustColorHex(c.col, { hueShift: state.hueShift||0, sat: state.sat||100, light: state.light||100 })
        : c.col;
      wctx.fillStyle = fill;

      if (c.shape === 'circle') {
        wctx.beginPath();
        wctx.arc(0,0, size, 0, TAU);
        wctx.fill();
      } else if (c.shape === 'star') {
        const points = Math.max(5, c.sides|0);
        const ir = size * (0.45 + (c.jitter[0]||0.7)*0.2);
        const or = size;
        wctx.beginPath();
        for (let i=0;i<points*2;i++){
          const ang = i/(points*2) * TAU;
          const rad = (i%2===0) ? or : ir;
          const px = rad*Math.cos(ang), py = rad*Math.sin(ang);
          if (i===0) wctx.moveTo(px,py); else wctx.lineTo(px,py);
        }
        wctx.closePath();
        wctx.fill();
      } else if (c.shape === 'petal') {
        const len = size * 1.8;
        const wid = size * 0.9;
        wctx.beginPath();
        wctx.moveTo(0, -len*0.1);
        wctx.bezierCurveTo(wid, -len*0.3, wid, len*0.3, 0, len*0.6);
        wctx.bezierCurveTo(-wid, len*0.3, -wid, -len*0.3, 0, -len*0.1);
        wctx.closePath();
        wctx.fill();
      } else {
        const N = c.sides;
        wctx.beginPath();
        for (let i=0;i<N;i++){
          const ang = i/N * TAU;
          const rad = size * c.jitter[i % c.jitter.length];
          const px = rad * Math.cos(ang);
          const py = rad * Math.sin(ang);
          if (i===0) wctx.moveTo(px,py); else wctx.lineTo(px,py);
        }
        wctx.closePath();
        wctx.fill();
      }
      wctx.restore();
    }
  }

  wctx.restore();
}

// Draw with multiple layers, each with { enabled, opacity, blend, chips[] }
export function drawWedgeLayers(wedge, wctx, state, layers) {
  const R = state.radius;
  const size = Math.ceil(R*2+2);
  if (wedge.width !== size) { wedge.width = wedge.height = size; }

  wctx.setTransform(1,0,0,1,0,0);
  wctx.clearRect(0,0,wedge.width,wedge.height);
  wctx.translate(R, R);

  const sectorR = R - 0.5;
  wctx.save();
  wctx.beginPath();
  if ((state.wedgeClip||'sector') === 'triangle') {
    const a0 = -state.theta/2, a1 = state.theta/2;
    wctx.moveTo(0,0);
    wctx.lineTo(sectorR*Math.cos(a0), sectorR*Math.sin(a0));
    wctx.lineTo(sectorR*Math.cos(a1), sectorR*Math.sin(a1));
    wctx.closePath();
  } else {
    wctx.moveTo(0,0);
    wctx.arc(0,0, sectorR, -state.theta/2, state.theta/2, false);
    wctx.closePath();
  }
  wctx.clip();

  wctx.fillStyle = '#000';
  wctx.fillRect(-R,-R,2*R,2*R);

  for (const layer of layers) {
    if (!layer.enabled) continue;
    const alpha = layer.opacity != null ? layer.opacity : 1;
    const blend = layer.blend || 'source-over';
    wctx.save();
    wctx.globalAlpha = alpha;
    wctx.globalCompositeOperation = blend;
    for (const c of layer.chips || []) {
      const x = c.r * Math.cos(c.a);
      const y = c.r * Math.sin(c.a);
      wctx.save();
      wctx.translate(x, y);
      wctx.rotate(c.rot);
      wctx.globalAlpha *= 0.94; // keep translucency feel
      const fill = state && (state.hueShift || state.sat || state.light)
        ? adjustColorHex(c.col, { hueShift: state.hueShift||0, sat: state.sat||100, light: state.light||100 })
        : c.col;
      wctx.fillStyle = fill;

      if (c.shape === 'circle') {
        wctx.beginPath();
        wctx.arc(0,0, c.size, 0, TAU);
        wctx.fill();
      } else {
        const N = c.sides;
        wctx.beginPath();
        for (let i=0;i<N;i++){
          const ang = i/N * TAU;
          const rr = c.size * c.jitter[i % c.jitter.length];
          const px = rr * Math.cos(ang);
          const py = rr * Math.sin(ang);
          if (i===0) wctx.moveTo(px,py); else wctx.lineTo(px,py);
        }
        wctx.closePath();
        wctx.fill();
      }
      wctx.restore();
    }
    wctx.restore();
  }

  wctx.restore();
}
