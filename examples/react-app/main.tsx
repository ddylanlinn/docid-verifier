import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import AutoTest from './AutoTest';

// 根據環境變數決定使用哪個組件
// VITE_APP_MODE=auto 時使用 AutoTest，否則使用 App
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const USE_AUTO_TEST = (import.meta as any).env?.VITE_APP_MODE === 'auto';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{USE_AUTO_TEST ? <AutoTest /> : <App />}</React.StrictMode>
);
