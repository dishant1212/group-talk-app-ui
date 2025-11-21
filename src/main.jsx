import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { SocketProvider } from './context/socketProvider.jsx';
import { CssBaseline } from '@mui/material';

createRoot(document.getElementById('root')).render(
  <SocketProvider>
    <CssBaseline />
    <App />
  </SocketProvider>
);
