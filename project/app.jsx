// app.jsx — UnitBridge: FPS ⇄ MKS converter screen
const { useState, useEffect, useRef } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "#3ddc97",
  "precision": 6,
  "showFormula": true
}/*EDITMODE-END*/;

const LS_KEY = 'unitbridge_state_v1';
function loadState() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
}

// ── small helpers ────────────────────────────────────────────
function hexToRgb(hex) {
  const m = hex.replace('#', '');
  const n = parseInt(m.length === 3 ? m.split('').map(c => c + c).join('') : m, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }

const C = {
  bg: '#0b0d12',
  surface: '#13161e',
  surfaceHi: '#191d27',
  line: 'rgba(255,255,255,0.07)',
  lineHi: 'rgba(255,255,255,0.12)',
  text: '#eef1f5',
  mut: '#7c8492',
  mut2: '#565d6b',
};

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const accent = t.accent || '#3ddc97';
  const sig = Math.round(t.precision || 6);

  const saved = loadState();
  const [qid, setQid] = useState(saved.qid || 'length');
  const [src, setSrc] = useState(saved.src || 'fps'); // source system
  const [input, setInput] = useState(saved.input || '1');
  const [swapping, setSwapping] = useState(false);

  const q = QUANTITIES.find(x => x.id === qid);
  const fromU = src === 'fps' ? q.fps : q.mks;
  const toU = src === 'fps' ? q.mks : q.fps;
  const fromSys = src === 'fps' ? 'FPS' : 'MKS';
  const toSys = src === 'fps' ? 'MKS' : 'FPS';

  const val = input === '' || input === '-' || input === '.' ? null : parseFloat(input);
  const result = computeResult(q, src, val);
  const resultStr = result == null ? '—' : fmt(result, sig);

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify({ qid, src, input }));
  }, [qid, src, input]);

  // ── keypad ─────────────────────────────────────────────────
  const press = (k) => {
    setInput(prev => {
      if (k === 'C') return '0';
      if (k === 'del') { const n = prev.slice(0, -1); return n === '' || n === '-' ? '0' : n; }
      if (k === '±') {
        if (prev === '0' || prev === '') return prev;
        return prev.startsWith('-') ? prev.slice(1) : '-' + prev;
      }
      if (k === '.') return prev.includes('.') ? prev : (prev === '' ? '0.' : prev + '.');
      // digit
      const digits = prev.replace('-', '').replace('.', '').length;
      if (digits >= 12) return prev;
      if (prev === '0') return k;
      if (prev === '-0') return '-' + k;
      return prev + k;
    });
  };

  const swap = () => {
    setSwapping(true);
    setTimeout(() => setSwapping(false), 360);
    setInput(result == null ? '0' : plainNum(result, sig));
    setSrc(s => (s === 'fps' ? 'mks' : 'fps'));
  };

  const copy = () => {
    if (result == null) return;
    try { navigator.clipboard.writeText(`${plainNum(result, sig)} ${toU.sym}`); } catch {}
  };

  const valFont = (s) => (s.length > 11 ? 30 : s.length > 8 ? 38 : s.length > 5 ? 46 : 54);

  // ── panel (FROM / TO) ──────────────────────────────────────
  const Panel = ({ role, sys, unit, value, active }) => (
    <div style={{
      position: 'relative', padding: '16px 20px 18px',
      background: active ? rgba(accent, 0.05) : 'transparent',
      transition: 'background .25s',
    }}>
      {active && <div style={{ position: 'absolute', left: 0, top: 14, bottom: 14, width: 3, borderRadius: 3, background: accent }} />}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, letterSpacing: 1.5, fontWeight: 600, color: C.mut2 }}>{role}</span>
          <span style={{
            fontSize: 11, fontWeight: 700, letterSpacing: 0.5, padding: '3px 8px', borderRadius: 6,
            color: active ? accent : C.mut, background: active ? rgba(accent, 0.12) : 'rgba(255,255,255,0.05)',
          }}>{sys}</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 19, fontWeight: 600, color: C.text, lineHeight: 1 }}>{unit.sym}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <div style={{
          fontFamily: "'JetBrains Mono', monospace", fontWeight: 500,
          fontSize: valFont(value), color: active ? C.text : accent,
          lineHeight: 1.05, letterSpacing: -1, wordBreak: 'break-all',
          transition: 'color .25s',
        }}>
          {value}
          {active && <span className="ub-caret" style={{ color: accent }}>|</span>}
        </div>
        <div style={{ fontSize: 13, color: C.mut, whiteSpace: 'nowrap', flexShrink: 0 }}>{unit.full}</div>
      </div>
    </div>
  );

  // ── keypad button ──────────────────────────────────────────
  const Key = ({ label, k, span, tone }) => {
    const isAccent = tone === 'accent';
    return (
      <button
        onClick={() => k === 'copy' ? copy() : press(k)}
        className="ub-key"
        style={{
          gridColumn: span ? `span ${span}` : undefined,
          border: 'none', cursor: 'pointer', borderRadius: 16,
          fontFamily: tone === 'fn' ? "'Space Grotesk', sans-serif" : "'JetBrains Mono', monospace",
          fontSize: tone === 'fn' ? 17 : 24, fontWeight: 500,
          color: isAccent ? '#06120c' : (tone === 'fn' ? C.mut : C.text),
          background: isAccent ? accent : (tone === 'fn' ? 'rgba(255,255,255,0.04)' : C.surfaceHi),
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
          height: 52, WebkitTapHighlightColor: 'transparent',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04)',
        }}
      >{label}</button>
    );
  };

  return (
    <div style={{
      height: '100%', boxSizing: 'border-box', background: C.bg,
      display: 'flex', flexDirection: 'column',
      paddingTop: 56, paddingBottom: 26,
      fontFamily: "'Space Grotesk', sans-serif", color: C.text,
    }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 22px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div style={{ position: 'relative', width: 30, height: 30 }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 9, background: rgba(accent, 0.14), border: `1px solid ${rgba(accent, 0.4)}` }} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent, fontSize: 15, fontWeight: 700 }}>⇄</div>
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: -0.2, lineHeight: 1 }}>UnitBridge</div>
            <div style={{ fontSize: 10.5, letterSpacing: 1.2, color: C.mut2, fontWeight: 600, marginTop: 3, whiteSpace: 'nowrap' }}>FPS ⇄ MKS CONVERTER</div>
          </div>
        </div>
      </div>

      {/* quantity chips */}
      <div className="ub-chips" style={{ display: 'flex', gap: 9, overflowX: 'auto', padding: '2px 22px 4px', flexShrink: 0 }}>
        {QUANTITIES.map(item => {
          const on = item.id === qid;
          return (
            <button key={item.id} onClick={() => setQid(item.id)} className="ub-chip" style={{
              display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0,
              padding: '8px 14px 8px 11px', borderRadius: 12, cursor: 'pointer',
              border: `1px solid ${on ? rgba(accent, 0.5) : C.line}`,
              background: on ? rgba(accent, 0.12) : C.surface,
              color: on ? accent : C.mut, transition: 'all .2s',
              fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5, fontWeight: 600,
              WebkitTapHighlightColor: 'transparent',
            }}>
              <QIcon id={item.id} size={18} />
              {item.name}
            </button>
          );
        })}
      </div>

      {/* conversion card */}
      <div style={{ padding: '16px 18px 0', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{
          position: 'relative', borderRadius: 22, background: C.surface,
          border: `1px solid ${C.line}`, overflow: 'hidden',
          transform: swapping ? 'scale(0.985)' : 'scale(1)', transition: 'transform .2s',
        }}>
          <Panel role="FROM" sys={fromSys} unit={fromU} value={input || '0'} active={true} />
          {/* divider + swap */}
          <div style={{ position: 'relative', height: 1, background: C.line, margin: '0 0' }}>
            <button onClick={swap} className="ub-swap" style={{
              position: 'absolute', right: 22, top: '50%', transform: `translateY(-50%) rotate(${swapping ? 180 : 0}deg)`,
              width: 46, height: 46, borderRadius: 14, cursor: 'pointer',
              background: accent, border: `4px solid ${C.surface}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 6px 18px ${rgba(accent, 0.35)}`, transition: 'transform .36s cubic-bezier(.5,1.6,.4,1)',
              WebkitTapHighlightColor: 'transparent',
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#06120c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 4v16M7 4L3 8M7 4l4 4" /><path d="M17 20V4M17 20l4-4M17 20l-4-4" />
              </svg>
            </button>
          </div>
          <Panel role="TO" sys={toSys} unit={toU} value={resultStr} active={false} />
        </div>

        {/* formula */}
        {t.showFormula && (
          <div style={{
            marginTop: 12, padding: '11px 16px', borderRadius: 13,
            background: 'rgba(255,255,255,0.025)', border: `1px solid ${C.line}`,
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1, color: accent }}>EQ</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: C.mut, letterSpacing: -0.2 }}>
              {formulaText(q, src)}
            </span>
          </div>
        )}

        <div style={{ flex: 1, minHeight: 8 }} />

        {/* keypad */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 9, paddingBottom: 4 }}>
          <Key label="7" k="7" /><Key label="8" k="8" /><Key label="9" k="9" /><Key label="⌫" k="del" tone="fn" />
          <Key label="4" k="4" /><Key label="5" k="5" /><Key label="6" k="6" /><Key label="C" k="C" tone="fn" />
          <Key label="1" k="1" /><Key label="2" k="2" /><Key label="3" k="3" /><Key label="±" k="±" tone="fn" />
          <Key label="." k="." /><Key label="0" k="0" />
          <Key label={<span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#06120c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>
            Copy</span>} k="copy" span={2} tone="accent" />
        </div>
      </div>

      {/* tweaks */}
      <TweaksPanel>
        <TweakSection label="Appearance" />
        <TweakColor label="Accent" value={t.accent} options={['#3ddc97', '#5b8cff', '#ff7a45', '#b48cff']} onChange={(v) => setTweak('accent', v)} />
        <TweakSection label="Numbers" />
        <TweakSlider label="Precision" value={t.precision} min={3} max={9} step={1} unit=" sig figs" onChange={(v) => setTweak('precision', v)} />
        <TweakToggle label="Show formula" value={t.showFormula} onChange={(v) => setTweak('showFormula', v)} />
      </TweaksPanel>
    </div>
  );
}

function Root() {
  return (
    <div style={{ transform: 'scale(var(--ub-scale,1))', transformOrigin: 'center center' }}>
      <IOSDevice dark>
        <App />
      </IOSDevice>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Root />);
