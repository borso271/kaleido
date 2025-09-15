// Attach DOM controls to callback hooks. Keeps UI logic isolated.
export function attachControls(ui, hooks) {
  const { onInputChange, onReseed, onRebuild, onSave } = hooks;

  const inputs = [
    'slices','mirrorAlt','ringThick','innerHole','seamW','rings',
    'pieces','minSize','maxSize','gap','shapeMode','sampler','palette','customColors',
    'animate','rotSpeed','drift','preset','seedLock','hueShift','sat','light',
    'symMode','skip','slicePeriod','sliceScaleAmp','sliceOpacityAmp','sliceHueAmp','spiralScale','spiralRotate','wedgeClip',
    'innerReps','innerScale','innerRotate','innerOpacity',
    // layers removed
  ];

  inputs.forEach(id => {
    const el = ui[id];
    if (!el) return;
    el.addEventListener('input', () => onInputChange && onInputChange(id));
  });

  ui.reseed?.addEventListener('click', () => onReseed && onReseed());
  ui.rebuild?.addEventListener('click', () => onRebuild && onRebuild());
  ui.save?.addEventListener('click', () => onSave && onSave());
}
