import './App.scss';

import { Container, Row, Col } from 'react-bootstrap';
import React, { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Content from './components/Content';
import RightRail from './components/RightRail';
import ThemeToggle from './components/ThemeToggle';
import { spawnContent } from './components/helper';

function App() {
  const contentAnimationRef = useRef(null);
  const [city, setCity] = useState('sf');
  const [sceneVersion, setSceneVersion] = useState(0);

  const handleCitySwitch = (next) => {
    if (next === city) return;
    setCity(next);
    setSceneVersion((v) => v + 1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    spawnContent(contentAnimationRef, 'site');
  }, [city]);

  return (
    <div className="page-root">
      <Container fluid>
        <nav className="site-controls">
          <div className="city-toggle">
            <button type="button" className={city === 'ny' ? 'active' : ''} onClick={() => handleCitySwitch('ny')}>NY</button>
            <button type="button" className={city === 'sf' ? 'active' : ''} onClick={() => handleCitySwitch('sf')}>SF</button>
          </div>
          <Link to="/typing" className="typing-game-link">
            <span>Play the subway </span>
            typing game
          </Link>
          <ThemeToggle />
        </nav>
        <Row id="site" className={`city-${city}`} key={`scene-${city}-${sceneVersion}`}>
          <Col className="rail" aria-hidden="true" />
          <Content city={city} />
          <RightRail />
        </Row>
      </Container>
    </div>
  );
}

export default App;
