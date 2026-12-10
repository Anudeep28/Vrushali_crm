import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import LabApp from './LabApp';
import './lab.css';

const root = document.getElementById('lab-root');

if (!root) {
  throw new Error('3D lab root element was not found.');
}

createRoot(root).render(
  <StrictMode>
    <LabApp />
  </StrictMode>,
);
