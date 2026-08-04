import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Handle background Firestore assertion/quota errors gracefully
window.addEventListener('unhandledrejection', (event) => {
  const reasonStr = event.reason ? String(event.reason) : '';
  if (
    reasonStr.includes('FIRESTORE') ||
    reasonStr.includes('INTERNAL ASSERTION FAILED') ||
    reasonStr.includes('Quota limit exceeded') ||
    reasonStr.includes('Unexpected state')
  ) {
    event.preventDefault();
    console.warn("Handled background Firestore notice:", reasonStr);
  }
});

window.addEventListener('error', (event) => {
  const msg = event.message || '';
  if (
    msg.includes('FIRESTORE') ||
    msg.includes('INTERNAL ASSERTION FAILED') ||
    msg.includes('Quota limit exceeded') ||
    msg.includes('Unexpected state')
  ) {
    event.preventDefault();
    console.warn("Handled runtime Firestore error:", msg);
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

