// Attach DOM controls to callback hooks. Keeps UI logic isolated.
export function attachControls(ui, hooks) {
  const { onInputChange, onReseed, onRebuild, onSave } = hooks;

  const inputs = [
    'slices','mirrorAlt','ringThick','innerHole','seamW','rings',
    'pieces','minSize','maxSize','gap','shapeMode','palette','customColors',
    'animate','rotSpeed','drift','preset','seedLock','hueShift','sat','light',
    'layer1Enabled','layer1Opacity','layer1Blend','layer1Pieces','layer1Shape','layer1Palette',
    'layer2Enabled','layer2Opacity','layer2Blend','layer2Pieces','layer2Shape','layer2Palette',
    'layer3Enabled','layer3Opacity','layer3Blend','layer3Pieces','layer3Shape','layer3Palette'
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
