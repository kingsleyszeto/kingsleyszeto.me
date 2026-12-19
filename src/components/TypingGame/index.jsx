/* eslint-disable react/prop-types */
/* eslint-disable jsx-a11y/no-autofocus */
import React, {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { Link } from 'react-router-dom';
import { anime } from 'react-anime';
import ThemeToggle from '../ThemeToggle';
import subwayData from '../../data/subwayLines.json';
import './style.scss';

// A backgrounded/inactive tab shouldn't freeze a train mid-hop — keep the engine
// ticking so a hop that started before a tab switch still completes correctly.
anime.suspendWhenDocumentHidden = false;

const ROUTE_ORDER = ['1', '2', '3', '4', '5', '6', '7', 'A', 'C', 'E', 'B', 'D', 'F', 'M', 'G', 'J', 'Z', 'L', 'N', 'Q', 'R', 'W'];
const PAD = 40;
const MIN_HOP_MS = 350;
const MAX_HOP_MS = 1800;

function normalize(str) {
  return str.trim().toLowerCase();
}

function segmentLength(points) {
  let len = 0;
  for (let i = 1; i < points.length; i += 1) {
    len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return len;
}

function formatTime(ms) {
  const totalTenths = Math.floor(ms / 100);
  const minutes = Math.floor(totalTenths / 600);
  const seconds = Math.floor((totalTenths % 600) / 10);
  const tenths = totalTenths % 10;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

function boundsOf(points) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  points.forEach(([x, y]) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  });
  return {
    minX: minX - PAD,
    minY: minY - PAD,
    width: (maxX - minX) + PAD * 2,
    height: (maxY - minY) + PAD * 2,
  };
}

function LineBullet({ route, onClick }) {
  return (
    <button
      type="button"
      className="line-bullet"
      style={{ background: route.color, color: route.textColor }}
      onClick={() => onClick(route.id)}
      aria-label={`Play the ${route.id} line: ${route.longName}`}
    >
      {route.id}
    </button>
  );
}

function TypedTarget({ target, typed }) {
  const chars = target.split('');
  return (
    <div className="typed-target">
      {chars.map((char, i) => {
        let className = 'pending';
        if (i < typed.length) {
          className = typed[i].toLowerCase() === char.toLowerCase() ? 'correct' : 'incorrect';
        }
        return (
          // eslint-disable-next-line react/no-array-index-key
          <span key={i} className={className}>{char}</span>
        );
      })}
    </div>
  );
}

function stationClass(i, currentIndex) {
  if (i <= currentIndex) return 'station visited';
  if (i === currentIndex + 1) return 'station next';
  return 'station';
}

function TypingGame() {
  const [status, setStatus] = useState('select'); // 'select' | 'playing' | 'finished'
  const [routeId, setRouteId] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [elapsedMs, setElapsedMs] = useState(0);

  const startTimeRef = useRef(null);
  const animatingRef = useRef(false);
  const inputRef = useRef(null);
  const trainRef = useRef(null);
  const segPathRef = useRef(null);

  const route = routeId ? subwayData.routes[routeId] : null;
  const fullNetworkPaths = useMemo(() => Object.values(subwayData.routes).map((r) => ({
    id: r.id,
    d: `M ${r.shape.map((p) => p.join(',')).join(' L ')}`,
  })), []);

  // The viewBox always starts at (0, 0) — even though we're cropped to this route's own
  // bounds — because anime.js's path-position helper assumes a zero-origin viewBox and
  // silently subtracts a non-zero one. The crop/zoom is instead done via a wrapping <g>
  // translate below, which is visually equivalent but keeps anime's math correct.
  const bounds = useMemo(() => (route ? boundsOf(route.shape) : null), [route]);
  const viewBox = bounds ? `0 0 ${bounds.width} ${bounds.height}` : null;

  const routeD = useMemo(() => {
    if (!route) return '';
    return `M ${route.shape.map((p) => p.join(',')).join(' L ')}`;
  }, [route]);

  useEffect(() => {
    if (status !== 'playing') return undefined;
    const id = setInterval(() => {
      if (startTimeRef.current != null) {
        setElapsedMs(Date.now() - startTimeRef.current);
      }
    }, 50);
    return () => clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === 'playing' && trainRef.current && route) {
      const station = route.stations[currentIndex];
      // Seed the position through anime.set (not a raw style write) so anime's
      // internal transform cache recognizes translateX/translateY as already-set,
      // rather than appending a second, compounding transform on the first hop.
      anime.set(trainRef.current, { translateX: station.x, translateY: station.y, rotate: 0 });
    }
    // Only run this on line select / restart, not on every currentIndex change
    // (currentIndex changes are driven by the animation itself thereafter).
  }, [routeId]);

  const handleSelectLine = (id) => {
    setRouteId(id);
    setCurrentIndex(0);
    setTyped('');
    setElapsedMs(0);
    startTimeRef.current = null;
    animatingRef.current = false;
    setStatus('playing');
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const animateTrain = useCallback((fromIdx, toIdx, onComplete) => {
    const from = route.stations[fromIdx];
    const to = route.stations[toIdx];
    const points = route.shape.slice(from.shapeIndex, to.shapeIndex + 1);
    const segPoints = points.length >= 2 ? points : [[from.x, from.y], [to.x, to.y]];
    const d = `M ${segPoints.map((p) => p.join(',')).join(' L ')}`;
    segPathRef.current.setAttribute('d', d);

    const pathFn = anime.path(segPathRef.current);
    const duration = Math.min(MAX_HOP_MS, Math.max(MIN_HOP_MS, segmentLength(segPoints) * 15));

    anime({
      targets: trainRef.current,
      translateX: pathFn('x'),
      translateY: pathFn('y'),
      rotate: pathFn('angle'),
      duration,
      easing: 'linear',
      complete: onComplete,
    });
  }, [route]);

  const handleChange = (e) => {
    const { value } = e.target;
    if (animatingRef.current || status !== 'playing') return;

    if (startTimeRef.current == null && value.length > 0) {
      startTimeRef.current = Date.now();
    }
    setTyped(value);

    const target = route.stations[currentIndex + 1]?.name;
    if (target && normalize(value) === normalize(target)) {
      const nextIndex = currentIndex + 1;
      const isLast = nextIndex === route.stations.length - 1;
      animatingRef.current = true;
      animateTrain(currentIndex, nextIndex, () => {
        animatingRef.current = false;
        setCurrentIndex(nextIndex);
        setTyped('');
        if (isLast) {
          setElapsedMs(Date.now() - startTimeRef.current);
          setStatus('finished');
        } else {
          inputRef.current?.focus();
        }
      });
    }
  };

  const handleChangeLine = () => {
    setStatus('select');
    setRouteId(null);
    startTimeRef.current = null;
  };

  const handlePlayAgain = () => handleSelectLine(routeId);

  return (
    <div className="typing-game-root">
      <div className="typing-game-header">
        <Link to="/" className="back-link">&larr; Kingsley Szeto</Link>
        <h1>NYC Subway Typing</h1>
        <ThemeToggle />
      </div>

      {status === 'select' && (
        <div className="line-select-screen">
          <svg className="network-preview" viewBox={`0 0 ${subwayData.viewBox.width} ${subwayData.viewBox.height}`} aria-hidden="true">
            {fullNetworkPaths.map((p) => (
              <path key={p.id} d={p.d} className="network-line" />
            ))}
          </svg>
          <div className="line-select-panel">
            <p className="instructions">Pick a line, then type each station name to send the train down the real route.</p>
            <div className="line-grid">
              {ROUTE_ORDER.map((id) => (
                <LineBullet key={id} route={subwayData.routes[id]} onClick={handleSelectLine} />
              ))}
            </div>
          </div>
        </div>
      )}

      {(status === 'playing' || status === 'finished') && route && (
        <div className="game-screen">
          <div className="game-hud">
            <span className="hud-line-bullet" style={{ background: route.color, color: route.textColor }}>{route.id}</span>
            <span className="hud-progress">
              Station
              {' '}
              {currentIndex + 1}
              {' '}
              /
              {route.stations.length}
            </span>
            <span className="hud-timer">{formatTime(elapsedMs)}</span>
            <button type="button" className="change-line-btn" onClick={handleChangeLine}>Change line</button>
          </div>

          <div className="map-container">
            <svg viewBox={viewBox} className="game-map">
              <g transform={`translate(${-bounds.minX}, ${-bounds.minY})`}>
                {fullNetworkPaths.map((p) => (
                  <path key={p.id} d={p.d} className="network-line dim" />
                ))}
                <path d={routeD} stroke={route.color} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" className="active-route" />
                <path ref={segPathRef} stroke="none" fill="none" />
                {route.stations.map((s, i) => (
                  <circle
                    key={s.id}
                    cx={s.x}
                    cy={s.y}
                    r={i === currentIndex + 1 ? 9 : 5}
                    className={stationClass(i, currentIndex)}
                    fill={i <= currentIndex ? route.color : '#fff'}
                    stroke={route.color}
                    strokeWidth="2.5"
                  />
                ))}
                <g ref={trainRef} className="train-marker">
                  <circle r="11" fill={route.color} stroke="#fff" strokeWidth="2.5" />
                </g>
              </g>
            </svg>
          </div>

          {status === 'playing' && (
            <div className="typing-panel">
              <div className="typing-panel-label">Next stop</div>
              <TypedTarget target={route.stations[currentIndex + 1].name} typed={typed} />
              <input
                ref={inputRef}
                type="text"
                value={typed}
                onChange={handleChange}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                placeholder="Type the station name..."
                className="typing-input"
              />
            </div>
          )}

          {status === 'finished' && (
            <div className="finished-panel">
              <h2>
                You made it to
                {' '}
                {route.stations[route.stations.length - 1].name}
                !
              </h2>
              <p className="final-time">{formatTime(elapsedMs)}</p>
              <div className="finished-actions">
                <button type="button" onClick={handlePlayAgain}>Play again</button>
                <button type="button" onClick={handleChangeLine}>Choose another line</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default TypingGame;
