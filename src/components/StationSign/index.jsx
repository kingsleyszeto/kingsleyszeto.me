/* eslint-disable react/prop-types */
import React from 'react';
import './style.scss';

import StationStop from '../StationStop';
import MtrSign from '../Mtr/Sign';

function TrainLineCircle(color, letter, index) {
  if (color === 'FCCC0A' || color === 'F9E300' || color === '010203') {
    return (
      <div className="station-mark" style={{ backgroundColor: `#${color}` }} key={color + index.toString()}>
        <strong style={{ color: '#010203' }}>
          {letter}
        </strong>
      </div>
    );
  }
  return (
    <div className="station-mark" style={{ backgroundColor: `#${color}` }} key={color + index.toString()}>
      <strong>
        {letter}
      </strong>
    </div>
  );
}
// no more than 8 letters in right col
function StationSign(props) {
  const {
    name,
    nameSize,
    colors,
    letters,
    url,
    type,
    mtr,
  } = props;

  if (mtr) return <MtrSign code={mtr} name={name} url={url} />;

  return (
    <div className="subway-sign-container">
      <StationStop type={type} />
      <div className="subway-sign">
        <div className="station-name" style={{ '--name-size': nameSize }}>
          <a target="_blank" href={url} rel="noreferrer"><strong>{name}</strong></a>
        </div>
        <div className="station-marks">
          {colors.map((color, index) => (
            TrainLineCircle(color, letters[index], index)
          ))}
        </div>
      </div>
    </div>
  );
}

export default StationSign;
