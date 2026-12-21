import './App.scss';

import { Container, Row, Col } from 'react-bootstrap';
import React, { useRef, useLayoutEffect, useState } from 'react';
import Content from './components/Content';
import RightRail from './components/RightRail';
import ThemeToggle from './components/ThemeToggle';

function App() {
  const site = useRef(null);
  const previousCity = useRef(null);
  const [city, setCity] = useState('sf');

  useLayoutEffect(() => {
    // Set the reveal order on the new map before its first paint.
    ['.subway-sign-container', '.social-link', '.job-desc'].forEach((selector) => {
      site.current.querySelectorAll(selector).forEach((element, index) => {
        element.style.setProperty('--stop-index', index);
      });
    });
    if (previousCity.current && previousCity.current !== city) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    previousCity.current = city;
  }, [city]);

  return (
    <div className="page-root">
      <Container fluid>
        <nav className="site-controls">
          <div className="city-toggle" role="group" aria-label="Transit map">
            {['ny', 'sf', 'hk'].map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={city === code}
                className={city === code ? 'active' : ''}
                onClick={() => setCity(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <ThemeToggle />
        </nav>
        <Row id="site" ref={site} className={`city-${city}`} key={city}>
          <Col className="rail" aria-hidden="true" />
          <Content city={city} />
          <RightRail />
        </Row>
      </Container>
    </div>
  );
}

export default App;
