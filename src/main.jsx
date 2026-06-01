import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import ConfigurationScreen from './components/ConfigurationScreen.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { validateFrontendEnv } from './config/env.js';
import './styles/index.css';

const missingFrontendEnv = validateFrontendEnv();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      {missingFrontendEnv.length ? (
        <ConfigurationScreen missingVariables={missingFrontendEnv} />
      ) : (
        <BrowserRouter>
          <AuthProvider>
            <NotificationProvider>
              <App />
            </NotificationProvider>
          </AuthProvider>
        </BrowserRouter>
      )}
    </ErrorBoundary>
  </React.StrictMode>,
);
