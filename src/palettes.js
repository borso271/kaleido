export const palettes = {
  electric: ['#ef2d72','#e91e63','#8e24aa','#5e35b1','#3949ab','#1e88e5','#1976d2','#00a0ff'],
  fire: ['#ff5722','#ff7043','#f44336','#ff9800','#ffc107','#ff3d00'],
  ice: ['#e0f7fa','#b2ebf2','#80deea','#4dd0e1','#26c6da','#03a9f4','#0288d1'],
  pastel: ['#ffd1dc','#ffd9a3','#fff1a8','#dff7a6','#a3f7bf','#a6e3ff','#c7b8ff'],
  rainbow: ['#f44336','#ff9800','#ffeb3b','#4caf50','#2196f3','#3f51b5','#9c27b0'],
  mono: ['#f5f5f5','#d0d0d0','#a8a8a8','#808080','#595959','#3b3b3b']
};

export function parseCustomColors(input) {
  const raw = (input || '').trim();
  const list = raw.split(/\s*,\s*/).filter(Boolean);
  return list.length ? list : null;
}

