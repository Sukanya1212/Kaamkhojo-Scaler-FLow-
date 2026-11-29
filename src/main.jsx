import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { WorkerProvider } from './context/WorkerContext.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <WorkerProvider>
        <App />
      </WorkerProvider>
    </BrowserRouter>
  </React.StrictMode>
);
