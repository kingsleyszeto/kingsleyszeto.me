/* eslint-disable react/prop-types */
import React from 'react';
import stations from './stations';
import './style.scss';

function MtrSign({ code, name, url }) {
  const [chinese, english, tile, date, ink] = stations[code];
  const Panel = url ? 'a' : 'div';
  return (
    <div className="subway-sign-container" data-mtr={code}>
      <Panel
        className={`mtr-sign${ink === 'dark' ? ' dark-ink' : ''}`}
        style={{ '--tile': tile }}
        href={url}
        target={url ? '_blank' : undefined}
        rel={url ? 'noreferrer' : undefined}
      >
        <div className="mtr-station">
          <div lang="zh-HK">{chinese}</div>
          {english}
        </div>
        {url ? (
          <div className="mtr-destination">
            <div>{name}</div>
            {date}
          </div>
        ) : (
          <div className="mtr-destination">
            Hey, I&apos;m
            <h1>{name}</h1>
          </div>
        )}
      </Panel>
    </div>
  );
}

export default MtrSign;
