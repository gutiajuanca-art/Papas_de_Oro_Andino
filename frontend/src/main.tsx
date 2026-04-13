import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 3000,
        style: {
          background: '#292524',
          color: '#fafaf9',
          border: '1px solid #44403c',
          borderRadius: '12px',
          fontFamily: 'DM Sans, sans-serif',
        },
        success: { iconTheme: { primary: '#f59e0b', secondary: '#1c1917' } },
        error:   { iconTheme: { primary: '#ef4444', secondary: '#1c1917' } },
      }}
    />
  </React.StrictMode>,
);
