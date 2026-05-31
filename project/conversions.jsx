// conversions.jsx — FPS (foot-pound-second) ↔ MKS (meter-kilogram-second) data + helpers
// Exported to window: QUANTITIES, QIcon, computeResult, fmt, plainNum, formulaText

// Each quantity pairs an FPS coherent unit with its MKS counterpart.
// factor = how many MKS units in ONE FPS unit (fps * factor = mks).
const QUANTITIES = [
  { id: 'length',      name: 'Length',      fps: { sym: 'ft',       full: 'Foot' },          mks: { sym: 'm',   full: 'Meter' },         factor: 0.3048 },
  { id: 'mass',        name: 'Mass',        fps: { sym: 'slug',     full: 'Slug' },          mks: { sym: 'kg',  full: 'Kilogram' },      factor: 14.5939029 },
  { id: 'force',       name: 'Force',       fps: { sym: 'lbf',      full: 'Pound-force' },   mks: { sym: 'N',   full: 'Newton' },        factor: 4.4482216 },
  { id: 'energy',      name: 'Energy',      fps: { sym: 'ft·lbf',   full: 'Foot-pound' },    mks: { sym: 'J',   full: 'Joule' },         factor: 1.3558179 },
  { id: 'power',       name: 'Power',       fps: { sym: 'ft·lbf/s', full: 'Foot-pound/s' },  mks: { sym: 'W',   full: 'Watt' },          factor: 1.3558179 },
  { id: 'pressure',    name: 'Pressure',    fps: { sym: 'lbf/ft²',  full: 'Pound/sq-foot' }, mks: { sym: 'Pa',  full: 'Pascal' },        factor: 47.880259 },
  { id: 'velocity',    name: 'Velocity',    fps: { sym: 'ft/s',     full: 'Foot/second' },   mks: { sym: 'm/s', full: 'Meter/second' },  factor: 0.3048 },
  { id: 'area',        name: 'Area',        fps: { sym: 'ft²',      full: 'Square foot' },   mks: { sym: 'm²',  full: 'Square meter' },  factor: 0.09290304 },
  { id: 'volume',      name: 'Volume',      fps: { sym: 'ft³',      full: 'Cubic foot' },    mks: { sym: 'm³',  full: 'Cubic meter' },   factor: 0.028316847 },
  { id: 'temperature', name: 'Temperature', fps: { sym: '°F',       full: 'Fahrenheit' },    mks: { sym: '°C',  full: 'Celsius' },       affine: true },
];

// ── core conversion ─────────────────────────────────────────
// src is the SOURCE system ('fps' | 'mks'); returns the value in the OTHER system.
function computeResult(q, src, value) {
  if (value == null || Number.isNaN(value)) return null;
  if (q.affine) {
    // Fahrenheit ↔ Celsius
    return src === 'fps' ? (value - 32) * 5 / 9 : value * 9 / 5 + 32;
  }
  return src === 'fps' ? value * q.factor : value / q.factor;
}

// ── number formatting (instrument style) ─────────────────────
const SUP = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻' };
function sup(s) { return String(s).split('').map(c => SUP[c] ?? c).join(''); }
function group(intStr) { return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

function fmt(x, sig = 6) {
  if (x == null || Number.isNaN(x)) return '';
  if (!isFinite(x)) return '∞';
  if (x === 0) return '0';
  const abs = Math.abs(x);
  if (abs >= 1e9 || abs < 1e-4) {
    const e = x.toExponential(Math.min(6, Math.max(0, sig - 1)));
    const [m, exp] = e.split('e');
    return Number(m).toString() + '×10' + sup(String(parseInt(exp, 10)));
  }
  let p = Number(x.toPrecision(sig));
  let s = p.toString();
  if (s.includes('e')) {
    const e = p.toExponential();
    const [m, exp] = e.split('e');
    return Number(m).toString() + '×10' + sup(String(parseInt(exp, 10)));
  }
  const neg = s.startsWith('-');
  if (neg) s = s.slice(1);
  let [i, f] = s.split('.');
  return (neg ? '-' : '') + group(i) + (f ? '.' + f : '');
}

// plain machine-readable number (for feeding back into the input on swap)
function plainNum(x, sig = 6) {
  if (x == null || Number.isNaN(x) || !isFinite(x)) return '0';
  return Number(x.toPrecision(sig)).toString();
}

// short formula / relationship line shown under the card
function formulaText(q, src) {
  const from = src === 'fps' ? q.fps : q.mks;
  const to = src === 'fps' ? q.mks : q.fps;
  if (q.affine) {
    return src === 'fps'
      ? '°C = (°F − 32) × 5⁄9'
      : '°F = °C × 9⁄5 + 32';
  }
  const k = src === 'fps' ? q.factor : 1 / q.factor;
  return `1 ${from.sym} = ${fmt(k, 7)} ${to.sym}`;
}

// ── icons (24×24, stroke = currentColor) ─────────────────────
function QIcon({ id, size = 22 }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const paths = {
    length: <g {...p}><path d="M3 8h18v8H3z"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/></g>,
    mass: <g {...p}><path d="M8 7h8l2.5 12H5.5L8 7z"/><path d="M9.5 7a2.5 2.5 0 0 1 5 0"/></g>,
    force: <g {...p}><path d="M4 12h13"/><path d="M12 6l6 6-6 6"/></g>,
    energy: <g {...p}><path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z"/></g>,
    power: <g {...p}><path d="M12 4a8 8 0 1 0 5.6 2.3"/><path d="M12 4v6"/></g>,
    pressure: <g {...p}><path d="M4 16a8 8 0 0 1 16 0"/><path d="M12 16l4.5-4"/><circle cx="12" cy="16" r="1.3" fill="currentColor" stroke="none"/></g>,
    velocity: <g {...p}><path d="M5 9h9M5 12h12M5 15h7"/><path d="M16 9l3 3-3 3"/></g>,
    area: <g {...p}><rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9h16M9 4v16" opacity="0.5"/></g>,
    volume: <g {...p}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9" opacity="0.7"/></g>,
    temperature: <g {...p}><path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><circle cx="12" cy="18" r="1.4" fill="currentColor" stroke="none"/></g>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>{paths[id]}</svg>;
}

Object.assign(window, { QUANTITIES, QIcon, computeResult, fmt, plainNum, formulaText });
