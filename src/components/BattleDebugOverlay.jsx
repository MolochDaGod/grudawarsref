import React, { useState, useEffect, useRef, useCallback } from 'react';
import useGameStore from '@stores/gameStore';

const GRID_COLOR = 'rgba(255,255,255,0.12)';
const GRID_LABEL_COLOR = 'rgba(255,255,255,0.5)';
const PLAYER_COLOR = '#60a5fa';
const ENEMY_COLOR = '#f87171';
const CURSOR_COLOR = '#fbbf24';
const RULER_BG = 'rgba(10,10,20,0.75)';
const RULER_H = 20;
const RULER_W = 20;

function EntityMarker({ unit, containerRect }) {
  if (!unit?.position) return null;
  const { x, y } = unit.position;
  const isPlayer = unit.team === 'player';
  const color = isPlayer ? PLAYER_COLOR : ENEMY_COLOR;
  const alive = unit.alive !== false;
  const hp = unit.maxHealth > 0 ? Math.round((unit.health / unit.maxHealth) * 100) : 0;

  return (
    <div style={{
      position: 'absolute',
      left: `${x}%`,
      top: `${y}%`,
      transform: 'translate(-50%, -50%)',
      pointerEvents: 'none',
      zIndex: 99000,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 1,
    }}>
      <div style={{
        background: 'rgba(0,0,0,0.85)',
        border: `1.5px solid ${color}`,
        borderRadius: 3,
        padding: '1px 5px',
        fontSize: 9,
        fontFamily: 'monospace',
        color,
        whiteSpace: 'nowrap',
        textShadow: 'none',
        lineHeight: 1.4,
      }}>
        <div style={{ fontWeight: 'bold', color: alive ? color : '#666' }}>
          {unit.name?.slice(0, 12) || unit.id?.slice(0, 12)}{alive ? '' : ' ✕'}
        </div>
        <div style={{ color: '#94a3b8' }}>
          x:{x.toFixed(1)}% y:{y.toFixed(1)}%
        </div>
        <div style={{ color: alive ? (hp > 50 ? '#22c55e' : hp > 25 ? '#f59e0b' : '#ef4444') : '#555' }}>
          HP:{hp}% | {unit.row || '?'} | {unit.classId || '?'}
        </div>
      </div>
      <div style={{
        width: 6, height: 6,
        borderRadius: '50%',
        background: alive ? color : '#444',
        border: `1px solid ${alive ? color : '#333'}`,
        boxShadow: alive ? `0 0 4px ${color}` : 'none',
      }} />
    </div>
  );
}

function GridOverlay({ containerRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    ctx.fillStyle = GRID_LABEL_COLOR;
    ctx.font = '9px monospace';

    for (let gx = 0; gx <= 100; gx += 10) {
      const px = (gx / 100) * w;
      ctx.beginPath();
      ctx.setLineDash(gx % 50 === 0 ? [] : [3, 3]);
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
      if (gx > 0 && gx < 100) {
        ctx.fillText(`${gx}`, px + 2, 12);
      }
    }
    for (let gy = 0; gy <= 100; gy += 10) {
      const py = (gy / 100) * h;
      ctx.beginPath();
      ctx.setLineDash(gy % 50 === 0 ? [] : [3, 3]);
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
      if (gy > 0 && gy < 100) {
        ctx.fillText(`${gy}`, 2, py - 2);
      }
    }
    ctx.setLineDash([]);
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute', top: 0, left: 0,
        width: '100%', height: '100%',
        pointerEvents: 'none', zIndex: 98000,
      }}
    />
  );
}

function RulerH({ width }) {
  const ticks = [];
  for (let i = 0; i <= 100; i += 5) {
    const isMajor = i % 10 === 0;
    ticks.push(
      <div key={i} style={{
        position: 'absolute',
        left: `${i}%`,
        top: 0, width: 1,
        height: isMajor ? RULER_H : RULER_H / 2,
        background: isMajor ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.25)',
        transform: 'translateX(-50%)',
      }}>
        {isMajor && i > 0 && i < 100 && (
          <span style={{ position: 'absolute', top: 2, left: 2, fontSize: 8, color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace', userSelect: 'none' }}>{i}</span>
        )}
      </div>
    );
  }
  return (
    <div style={{
      position: 'absolute', top: 0, left: RULER_W, right: 0, height: RULER_H,
      background: RULER_BG, borderBottom: '1px solid rgba(255,255,255,0.15)',
      pointerEvents: 'none', zIndex: 99500,
    }}>
      {ticks}
    </div>
  );
}

function RulerV({ height }) {
  const ticks = [];
  for (let i = 0; i <= 100; i += 5) {
    const isMajor = i % 10 === 0;
    ticks.push(
      <div key={i} style={{
        position: 'absolute',
        top: `${i}%`,
        left: 0, height: 1,
        width: isMajor ? RULER_W : RULER_W / 2,
        background: isMajor ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.25)',
        transform: 'translateY(-50%)',
      }}>
        {isMajor && i > 0 && i < 100 && (
          <span style={{ position: 'absolute', left: 1, top: 1, fontSize: 8, color: 'rgba(255,255,255,0.7)', fontFamily: 'monospace', userSelect: 'none', writingMode: 'vertical-rl' }}>{i}</span>
        )}
      </div>
    );
  }
  return (
    <div style={{
      position: 'absolute', top: RULER_H, left: 0, bottom: 0, width: RULER_W,
      background: RULER_BG, borderRight: '1px solid rgba(255,255,255,0.15)',
      pointerEvents: 'none', zIndex: 99500,
    }}>
      {ticks}
    </div>
  );
}

export default function BattleDebugOverlay({ containerRef }) {
  const [enabled, setEnabled] = useState(false);
  const [mousePos, setMousePos] = useState(null);
  const [markers, setMarkers] = useState([]);
  const [showGrid, setShowGrid] = useState(true);
  const [showRulers, setShowRulers] = useState(true);
  const [showEntities, setShowEntities] = useState(true);
  const [showPanel, setShowPanel] = useState(true);
  const [pinnedMarkers, setPinnedMarkers] = useState([]);

  const battleUnits = useGameStore(s => s.battleUnits || []);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'F9') { e.preventDefault(); setEnabled(v => !v); }
      if (e.key === 'F8') { e.preventDefault(); setShowPanel(v => !v); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!containerRef.current || !enabled) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  }, [containerRef, enabled]);

  const handleClick = useCallback((e) => {
    if (!containerRef.current || !enabled || e.ctrlKey) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const id = Date.now();
    setPinnedMarkers(prev => [...prev.slice(-9), { id, x: parseFloat(x.toFixed(2)), y: parseFloat(y.toFixed(2)) }]);
  }, [containerRef, enabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('click', handleClick);
    return () => {
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('click', handleClick);
    };
  }, [containerRef, handleMouseMove, handleClick]);

  const playerTeam = battleUnits.filter(u => u.team === 'player');
  const enemyTeam = battleUnits.filter(u => u.team === 'enemy');

  return (
    <>
      <div style={{
        position: 'absolute', top: 8, right: 8,
        zIndex: 99900, display: 'flex', gap: 4, alignItems: 'center',
      }}>
        <button
          onClick={() => setEnabled(v => !v)}
          style={{
            background: enabled ? 'rgba(251,191,36,0.25)' : 'rgba(0,0,0,0.6)',
            border: `1px solid ${enabled ? '#fbbf24' : 'rgba(255,255,255,0.2)'}`,
            color: enabled ? '#fbbf24' : '#94a3b8',
            borderRadius: 4, padding: '3px 8px', fontSize: 10,
            fontFamily: 'monospace', cursor: 'pointer',
          }}
          title="Toggle Battle Debug Overlay (F9)"
        >
          {enabled ? '⬛ DBG ON' : '◻ DBG'}
        </button>
      </div>

      {enabled && (
        <>
          {showRulers && <RulerH />}
          {showRulers && <RulerV />}
          {showGrid && <GridOverlay containerRef={containerRef} />}

          {mousePos && (
            <>
              <div style={{
                position: 'absolute',
                left: `${mousePos.x}%`, top: 0, bottom: 0,
                width: 1, background: CURSOR_COLOR, opacity: 0.7,
                pointerEvents: 'none', zIndex: 99200,
              }} />
              <div style={{
                position: 'absolute',
                top: `${mousePos.y}%`, left: 0, right: 0,
                height: 1, background: CURSOR_COLOR, opacity: 0.7,
                pointerEvents: 'none', zIndex: 99200,
              }} />
              <div style={{
                position: 'absolute',
                left: `${mousePos.x}%`,
                top: `${mousePos.y}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none', zIndex: 99300,
              }}>
                <div style={{
                  background: 'rgba(0,0,0,0.85)',
                  border: `1px solid ${CURSOR_COLOR}`,
                  color: CURSOR_COLOR,
                  padding: '2px 6px',
                  borderRadius: 3,
                  fontSize: 10,
                  fontFamily: 'monospace',
                  whiteSpace: 'nowrap',
                  transform: `translate(${mousePos.x > 80 ? '-110%' : '8px'}, ${mousePos.y > 80 ? '-120%' : '4px'})`,
                }}>
                  x:{mousePos.x.toFixed(2)}% y:{mousePos.y.toFixed(2)}%
                </div>
              </div>
            </>
          )}

          {pinnedMarkers.map((m, i) => (
            <div key={m.id} style={{
              position: 'absolute',
              left: `${m.x}%`, top: `${m.y}%`,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none', zIndex: 99400,
            }}>
              <div style={{
                width: 10, height: 10,
                border: '2px solid #a78bfa',
                borderRadius: 2,
                transform: 'rotate(45deg)',
                background: 'rgba(167,139,250,0.3)',
              }} />
              <div style={{
                position: 'absolute', top: -18, left: '50%', transform: 'translateX(-50%)',
                background: 'rgba(0,0,0,0.85)', border: '1px solid #a78bfa',
                color: '#a78bfa', padding: '1px 5px', borderRadius: 2,
                fontSize: 9, fontFamily: 'monospace', whiteSpace: 'nowrap',
              }}>
                📌 {m.x.toFixed(1)},{m.y.toFixed(1)}
              </div>
            </div>
          ))}

          {showEntities && battleUnits.map(unit => (
            <EntityMarker key={unit.id} unit={unit} containerRef={containerRef} />
          ))}

          {showPanel && (
            <div style={{
              position: 'absolute',
              bottom: 8, left: 8,
              zIndex: 99800,
              background: 'rgba(0,0,10,0.9)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 6,
              padding: 8,
              fontFamily: 'monospace',
              fontSize: 10,
              color: '#e2e8f0',
              maxWidth: 260,
              maxHeight: '45vh',
              overflowY: 'auto',
              userSelect: 'text',
            }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 6, flexWrap: 'wrap' }}>
                {[
                  ['Grid', showGrid, setShowGrid],
                  ['Rulers', showRulers, setShowRulers],
                  ['Entities', showEntities, setShowEntities],
                ].map(([label, val, setter]) => (
                  <button key={label} onClick={() => setter(v => !v)} style={{
                    background: val ? 'rgba(59,130,246,0.3)' : 'rgba(255,255,255,0.05)',
                    border: `1px solid ${val ? '#3b82f6' : 'rgba(255,255,255,0.15)'}`,
                    color: val ? '#93c5fd' : '#64748b',
                    borderRadius: 3, padding: '1px 6px', fontSize: 9, cursor: 'pointer',
                  }}>{label}</button>
                ))}
                <button onClick={() => setPinnedMarkers([])} style={{
                  background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
                  color: '#f87171', borderRadius: 3, padding: '1px 6px', fontSize: 9, cursor: 'pointer',
                }}>Clear Pins</button>
              </div>

              {mousePos && (
                <div style={{ marginBottom: 6, color: CURSOR_COLOR, background: 'rgba(251,191,36,0.08)', padding: '2px 6px', borderRadius: 3 }}>
                  Cursor: x:{mousePos.x.toFixed(2)}% y:{mousePos.y.toFixed(2)}%
                </div>
              )}

              {pinnedMarkers.length > 0 && (
                <div style={{ marginBottom: 6 }}>
                  <div style={{ color: '#a78bfa', marginBottom: 2 }}>📌 Pinned ({pinnedMarkers.length})</div>
                  {pinnedMarkers.map((m, i) => (
                    <div key={m.id} style={{ color: '#c4b5fd', paddingLeft: 4 }}>
                      #{i + 1} x:{m.x}% y:{m.y}%
                    </div>
                  ))}
                </div>
              )}

              {playerTeam.length > 0 && (
                <div style={{ marginBottom: 4 }}>
                  <div style={{ color: PLAYER_COLOR, marginBottom: 2, borderBottom: '1px solid rgba(96,165,250,0.2)', paddingBottom: 2 }}>
                    ⚔ PLAYER ({playerTeam.length})
                  </div>
                  {playerTeam.map(u => (
                    <div key={u.id} style={{ paddingLeft: 4, marginBottom: 2, opacity: u.alive === false ? 0.4 : 1 }}>
                      <span style={{ color: '#93c5fd' }}>{u.name?.slice(0, 14)}</span>
                      {' '}
                      <span style={{ color: '#60a5fa' }}>
                        x:{u.position?.x?.toFixed(1)}% y:{u.position?.y?.toFixed(1)}%
                      </span>
                      <span style={{ color: '#64748b' }}> [{u.row || '?'}]</span>
                    </div>
                  ))}
                </div>
              )}

              {enemyTeam.length > 0 && (
                <div>
                  <div style={{ color: ENEMY_COLOR, marginBottom: 2, borderBottom: '1px solid rgba(248,113,113,0.2)', paddingBottom: 2 }}>
                    ☠ ENEMIES ({enemyTeam.length})
                  </div>
                  {enemyTeam.map(u => (
                    <div key={u.id} style={{ paddingLeft: 4, marginBottom: 2, opacity: u.alive === false ? 0.4 : 1 }}>
                      <span style={{ color: '#fca5a5' }}>{u.name?.slice(0, 14)}</span>
                      {' '}
                      <span style={{ color: '#f87171' }}>
                        x:{u.position?.x?.toFixed(1)}% y:{u.position?.y?.toFixed(1)}%
                      </span>
                      <span style={{ color: '#64748b' }}> [{u.row || '?'}] {u.isBoss ? '👑' : ''}</span>
                    </div>
                  ))}
                </div>
              )}

              {battleUnits.length === 0 && (
                <div style={{ color: '#475569', textAlign: 'center', padding: 8 }}>
                  No active battle.<br />Start a battle to see entities.
                </div>
              )}

              <div style={{ marginTop: 6, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 4, color: '#475569', fontSize: 9 }}>
                Click anywhere → pin marker<br />
                F9 toggle overlay · F8 toggle panel
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
