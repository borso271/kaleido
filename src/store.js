// Minimal reactive store with in-place mutation and key-based subscriptions
export function createStore(initial) {
  const state = { ...initial };
  const subs = new Set(); // each sub: { keys: Set<string>|null, fn }

  function get() { return state; }

  function set(partial) {
    let changed = [];
    for (const k in partial) {
      const nv = partial[k];
      if (state[k] !== nv) {
        state[k] = nv;
        changed.push(k);
      }
    }
    if (changed.length === 0) return;
    // notify subscribers interested in any changed key, or all
    for (const sub of subs) {
      if (!sub.keys) { sub.fn(state, changed); continue; }
      for (const k of changed) { if (sub.keys.has(k)) { sub.fn(state, changed); break; } }
    }
  }

  function patch(updater) {
    const next = updater({ ...state });
    if (next && typeof next === 'object') set(next);
  }

  function subscribeKeys(keys, fn) {
    const rec = { keys: new Set(keys), fn };
    subs.add(rec);
    return () => subs.delete(rec);
  }

  function subscribeAll(fn) {
    const rec = { keys: null, fn };
    subs.add(rec);
    return () => subs.delete(rec);
  }

  return { get, set, patch, subscribeKeys, subscribeAll };
}

