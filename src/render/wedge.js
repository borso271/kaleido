const TAU = Math.PI * 2;
import { adjustColorHex } from '../color/color.js';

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
  wctx.moveTo(0,0);
  wctx.arc(0,0, sectorR, -state.theta/2, state.theta/2, false);
  wctx.closePath();
  wctx.clip();

  wctx.fillStyle = '#000';
  wctx.fillRect(-R,-R,2*R,2*R);

  for (const c of chips) {
    const x = c.r * Math.cos(c.a);
    const y = c.r * Math.sin(c.a);
    wctx.save();
    wctx.translate(x, y);
    wctx.rotate(c.rot);
    wctx.globalAlpha = 0.94;
    wctx.fillStyle = c.col;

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
  wctx.moveTo(0,0);
  wctx.arc(0,0, sectorR, -state.theta/2, state.theta/2, false);
  wctx.closePath();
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
