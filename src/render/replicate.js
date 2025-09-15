const TAU = Math.PI * 2;

export function replicate(ctx, canvas, wedge, state) {
  const W = canvas.width, H = canvas.height;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0,0,W,H);

  const R = state.radius;
  const cx = W/2, cy = H/2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.baseRot);

  const mode = state.symMode || 'dihedral';
  const skip = Math.max(1, (state.skip|0) || 1);
  const period = Math.max(1, (state.slicePeriod|0) || 1);
  const ampScale = (state.sliceScaleAmp||0) / 100;
  const ampAlpha = (state.sliceOpacityAmp||0) / 100;
  const ampHue = state.sliceHueAmp || 0; // degrees
  const spiralScale = 1 + ((state.spiralScale||0) / 100);
  const spiralRot = ((state.spiralRotate||0) * Math.PI/180) || 0; // rad per slice

  for (let i=0; i<state.slices; i++) {
    ctx.save();
    const idx = (mode === 'star') ? ((i * skip) % state.slices) : i;
    const baseRot = (mode === 'spiral') ? (idx * state.theta + i * spiralRot) : (idx * state.theta);
    ctx.rotate(baseRot);
    const doMirror = (mode === 'dihedral') && state.mirror && (idx % 2 === 1);
    if (doMirror) ctx.scale(1,-1);

    // Per-slice transforms
    const phase = (i % period) / period * TAU;
    let scale = Math.max(0.2, 1 + ampScale * Math.sin(phase));
    if (mode === 'spiral' && spiralScale !== 1) {
      scale *= Math.pow(spiralScale, i);
    }
    const alphaPrev = ctx.globalAlpha;
    const alphaMul = Math.max(0, 1 + ampAlpha * Math.sin(phase));
    ctx.scale(scale, scale);
    ctx.globalAlpha = alphaPrev * alphaMul;

    // Per-slice hue via canvas filter
    const prevFilter = ctx.filter || 'none';
    const h = ampHue * Math.sin(phase);
    if (h !== 0) ctx.filter = `hue-rotate(${h}deg)`;

    ctx.drawImage(wedge, -R, -R);

    // Reset
    if (h !== 0) ctx.filter = prevFilter;
    ctx.globalAlpha = alphaPrev;
    ctx.restore();
  }

  if (state.seamW > 0) {
    ctx.strokeStyle = '#000';
    ctx.lineWidth = state.seamW;
    ctx.beginPath();
    for (let i=0; i<state.slices; i++){
      const a = (i + 0.5) * state.theta;
      ctx.moveTo(0,0);
      ctx.lineTo(R*Math.cos(a), R*Math.sin(a));
    }
    ctx.stroke();
  }

  if (state.rings > 0) {
    ctx.strokeStyle = '#000';
    ctx.lineWidth = Math.max(1, state.seamW);
    for (let i=1; i<=state.rings; i++){
      const rr = R * (i/(state.rings+1));
      ctx.beginPath();
      ctx.arc(0,0, rr, 0, TAU);
      ctx.stroke();
    }
  }

  if (state.ringThick > 0) {
    ctx.strokeStyle = '#000';
    ctx.lineWidth = state.ringThick * 2;
    ctx.beginPath();
    ctx.arc(0,0, R - state.ringThick, 0, TAU);
    ctx.stroke();
  }
  if (state.innerHole > 0) {
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(0,0, state.innerHole, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}
