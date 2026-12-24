/* eslint-disable react/prop-types */
import React, { useLayoutEffect, useRef, useState } from 'react';

const tsuenWanX = 156;
const eastRailColor = '#53b7e8';

function Marker({ code, y, index }) {
  // Parallel lines share a horizontal pill. Perpendicular transfers stay on one axis.
  const left = { WTS: 150, TST: tsuenWanX, MEF: tsuenWanX }[code] || 134;
  const right = { ADM: 166, CEN: tsuenWanX, MOK: tsuenWanX }[code] || left;
  const height = code === 'KOT' || code === 'MEF' ? 36 : 20;
  return (
    <rect
      data-stop={code}
      style={{ '--stop-index': index }}
      x={left - 10}
      y={y - height / 2}
      width={right - left + 20}
      height={height}
      rx="10"
      fill="white"
      stroke="#101820"
      strokeWidth="4"
    />
  );
}

// Each train follows the same path as its line, in both directions.
function Line({
  id, color, path, seconds,
}) {
  return (
    <g fill={color}>
      <path id={id} d={path} pathLength="1" fill="none" stroke={color} />
      {['0;1', '1;0'].map((points, index) => (
        <g className="mtr-train" key={points}>
          <rect x="-20" y="-8" width="40" height="16" rx="5" />
          <path fill="white" d="M-15 -4h6v8h-6z M-5 -4h10v8h-10z M9 -4h6v8h-6z" />
          <animateMotion
            dur={`${seconds}s`}
            begin={index ? '-1s' : '-4s'}
            calcMode="linear"
            keyPoints={points}
            keyTimes="0;1"
            rotate="auto"
            repeatCount="indefinite"
          >
            <mpath href={`#${id}`} />
          </animateMotion>
        </g>
      ))}
    </g>
  );
}

function MtrMap() {
  const anchor = useRef(null);
  const [stops, setStops] = useState(null);

  useLayoutEffect(() => {
    const origin = anchor.current;
    const content = origin.closest('.content');
    const signs = content.querySelectorAll('[data-mtr]');
    const measure = () => {
      const { top } = origin.getBoundingClientRect();
      const centers = {};
      let harbour;
      signs.forEach((sign) => {
        const rect = sign.getBoundingClientRect();
        centers[sign.dataset.mtr] = rect.top - top + rect.height / 2;
        if (sign.dataset.mtr === 'TST') {
          const gap = parseFloat(getComputedStyle(sign).marginTop);
          harbour = rect.top - top - gap / 2;
        }
      });
      setStops({ centers, harbour });
    };
    measure();
    // Text wrapping and font loading can move any interchange.
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    signs.forEach((sign) => observer.observe(sign));
    return () => observer.disconnect();
  }, []);

  const { centers, harbour } = stops || {};
  return (
    <div className="route-container" ref={anchor} aria-hidden="true">
      {stops && (
        <svg className="mtr-map" width="1" height="1">
          {/* Victoria Harbour sits behind the rail lines in the map coordinate system. */}
          <path
            className="mtr-harbour"
            transform={`translate(0 ${harbour})`}
            d="M -3000 -108 H -150 Q -115 -108 -92 -85 L -50 -43 Q -30 -23 0 -23
               H 176 Q 192 -23 200 -31 Q 208 -39 224 -39 H 313
               Q 327 -39 335 -31 Q 343 -23 359 -23 H 655
               Q 680 -23 699 -42 L 794 -137 Q 815 -158 845 -158 H 3000
               V 62 H 1010 Q 970 62 943 35 L 938 30 Q 919 11 894 11 H 605
               Q 581 11 568 24 Q 555 37 531 37 H 433
               Q 417 37 407 27 Q 397 17 381 17 H 170
               Q 148 17 132 33 L 20 145 Q -5 170 -40 170 H -3000 Z"
          />
          <Line
            id="tuen-ma"
            color="#9a3b26"
            path={`M 865 -200 V ${centers.MEF - 54} q 0 54 -54 54 H -1000`}
            seconds={14}
          />
          <Line
            id="east-rail"
            color={eastRailColor}
            path={`M 845 -200 V ${centers.ADM - 54} q 0 54 -54 54 H 166`}
            seconds={6}
          />
          <Line
            id="island"
            color="#0075c2"
            path={`M -600 ${centers.SKW - 48} H 86 q 48 0 48 48 V ${centers.CEN} q 0 48 -48 48 H -650`}
            seconds={9}
          />
          <Line
            id="tseung-kwan-o"
            color="#7d499d"
            path={`M 128 -250 V ${centers.WTS + 15} q 0 26 -26 26 H -1050 V ${centers.POA - 56} H 78 q 56 0 56 56`}
            seconds={13}
          />
          <Line
            id="kwun-tong"
            color="#00a040"
            path={`M 150 -250 V ${centers.WTS + 15} q 0 48 -48 48 H -1100 V ${centers.MOK - 58} H 76 q 58 0 58 58 V ${centers.CHH} q 0 58 -58 58 H -1050`}
            seconds={15}
          />
          <Line
            id="tsuen-wan"
            color="#ed1c24"
            path={`M ${tsuenWanX} ${centers.ADM} V ${centers.MEF + 600}`}
            seconds={11}
          />
          {/* East Rail crosses the red and brown tracks without changing lines there. */}
          <path
            className="mtr-overpass"
            d={`M ${tsuenWanX - 9} ${centers.KOT} h 18 M 856 ${centers.KOT} h 18`}
            strokeWidth="15"
          />
          <Line
            id="east-rail-kot"
            color={eastRailColor}
            path={`M -1000 ${centers.KOT} H 2000`}
            seconds={10}
          />
          {Object.entries(centers).map(([code, y], index) => (
            <Marker key={code} code={code} y={y} index={index} />
          ))}
        </svg>
      )}
    </div>
  );
}

export default MtrMap;
