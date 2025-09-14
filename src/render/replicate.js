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

  for (let i=0; i<state.slices; i++) {
    ctx.save();
    ctx.rotate(i * state.theta);
    if (state.mirror && (i % 2 === 1)) ctx.scale(1,-1);
    ctx.drawImage(wedge, -R, -R);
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

