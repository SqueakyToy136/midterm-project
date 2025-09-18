import React from 'react';
import { createRoot } from 'react-dom/client';
import AswangHunter from './AswangHunter.jsx';
import './index.css';

const container = document.getElementById('root');

if (!container) throw new Error('Root container missing in index.html');

createRoot(container).render(
  <React.StrictMode>
    <AswangHunter />
  </React.StrictMode>
);