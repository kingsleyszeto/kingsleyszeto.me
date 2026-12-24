/* eslint-disable react/jsx-filename-extension */
import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { recordView } from './traffic';

ReactDOM.render(
  <React.StrictMode>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Oxygen" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Open+Sans" />
    {/* <script src="https://unpkg.com/react/umd/react.production.min.js" crossOrigin />
    <script
      src="https://unpkg.com/react-dom/umd/react-dom.production.min.js"
      crossOrigin
    />
    <script
      src="https://unpkg.com/react-bootstrap@next/dist/react-bootstrap.min.js"
      crossOrigin
    /> */}
    <script>var Alert = ReactBootstrap.Alert;</script>

    <App />
  </React.StrictMode>,
  document.getElementById('root'),
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();

recordView(process.env.REACT_APP_TRAFFIC_ORIGIN).catch(() => {
  // Analytics is optional. A blocked request must never affect the portfolio.
});
