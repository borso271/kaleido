// URL hash share: encode/decode selected state keys.
const SHARE_KEYS = [
  'seed','slices','mirror','ringThick','innerHole','seamW','rings',
  'pieceCount','minSize','maxSize','minGap','shapeMode','paletteName',
  'customColors','animate','rotSpeed','drift','seedLock',
  // creative extensions
  'symMode','skip','slicePeriod','sliceScaleAmp','sliceOpacityAmp','sliceHueAmp',
  'sampler','wedgeClip','spiralScale','spiralRotate',
  'innerReps','innerScale','innerRotate','innerOpacity'
];

function toParams(state) {
  const p = new URLSearchParams();
  for (const k of SHARE_KEYS) {
    let v = state[k];
    if (k === 'rotSpeed') {
      // store is rad/s; share as deg/s for readability
      v = Math.round((v * 180/Math.PI) * 100) / 100;
    }
    if (typeof v === 'boolean') v = v ? '1' : '0';
    if (v != null) p.set(k, String(v));
  }
  return p;
}

function fromParams(p) {
  const obj = {};
  const num = k => (p.has(k) ? Number(p.get(k)) : undefined);
  const str = k => (p.has(k) ? p.get(k) : undefined);

  const assignIf = (k, v) => { if (v !== undefined && v === v) obj[k] = v; };

  assignIf('seed', num('seed')|0);
  assignIf('slices', num('slices')|0);
  assignIf('mirror', p.has('mirror') ? p.get('mirror') === '1' : undefined);
  assignIf('ringThick', num('ringThick'));
  assignIf('innerHole', num('innerHole'));
  assignIf('seamW', num('seamW'));
  assignIf('rings', num('rings'));
  assignIf('pieceCount', num('pieceCount'));
  assignIf('minSize', num('minSize'));
  assignIf('maxSize', num('maxSize'));
  assignIf('minGap', num('minGap'));
  assignIf('shapeMode', str('shapeMode'));
  assignIf('paletteName', str('paletteName'));
  assignIf('customColors', str('customColors'));
  assignIf('animate', p.has('animate') ? p.get('animate') === '1' : undefined);
  if (p.has('rotSpeed')) {
    const deg = Number(p.get('rotSpeed'));
    if (deg === deg) obj.rotSpeed = deg * Math.PI/180;
  }
  assignIf('drift', num('drift'));
  assignIf('seedLock', p.has('seedLock') ? p.get('seedLock') === '1' : undefined);
  // creative extensions
  assignIf('symMode', str('symMode'));
  assignIf('skip', num('skip')|0);
  assignIf('slicePeriod', num('slicePeriod')|0);
  assignIf('sliceScaleAmp', num('sliceScaleAmp'));
  assignIf('sliceOpacityAmp', num('sliceOpacityAmp'));
  assignIf('sliceHueAmp', num('sliceHueAmp'));
  assignIf('sampler', str('sampler'));
  assignIf('wedgeClip', str('wedgeClip'));
  assignIf('spiralScale', num('spiralScale'));
  assignIf('spiralRotate', num('spiralRotate'));
  assignIf('innerReps', num('innerReps')|0);
  assignIf('innerScale', num('innerScale'));
  assignIf('innerRotate', num('innerRotate'));
  assignIf('innerOpacity', num('innerOpacity'));

  return obj;
}

export function applyHashToStore(store) {
  if (!location.hash || location.hash.length < 2) return null;
  const hash = location.hash.startsWith('#?') ? location.hash.slice(2) : location.hash.slice(1);
  const p = new URLSearchParams(hash);
  const partial = fromParams(p);
  if (Object.keys(partial).length) store.set(partial);
  return partial;
}

export function subscribeShare(store, { debounceMs = 200 } = {}) {
  let t = null;
  const onChange = () => {
    if (t) clearTimeout(t);
    t = setTimeout(() => {
      const state = store.get();
      const p = toParams(state);
      const newHash = '#' + p.toString();
      if (location.hash !== newHash) location.hash = newHash;
    }, debounceMs);
  };

  // Subscribe to all share keys
  return store.subscribeKeys(SHARE_KEYS, onChange);
}
