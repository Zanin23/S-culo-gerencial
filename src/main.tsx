import '@fontsource-variable/inter';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import './ui/theme/modern.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Elemento #root não encontrado. Verifique o index.html.');
}

createRoot(container).render(<App />);
