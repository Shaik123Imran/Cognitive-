import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { AnalyticsProvider } from './context/AnalyticsContext';
import { AdaptiveUXProvider } from './context/AdaptiveUXContext';
import { ExperimentProvider } from './context/ExperimentContext';
import { ConsentProvider } from './context/ConsentContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ConsentProvider>
          <ExperimentProvider>
            <AnalyticsProvider>
              <AdaptiveUXProvider>
                <App />
              </AdaptiveUXProvider>
            </AnalyticsProvider>
          </ExperimentProvider>
        </ConsentProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
