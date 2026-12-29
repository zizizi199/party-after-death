import '@fontsource/baloo-2/vietnamese-600.css';
import '@fontsource/baloo-2/latin-ext-600.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/vietnamese-800.css';
import '@fontsource/baloo-2/latin-ext-800.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/grandstander/vietnamese-900.css';
import '@fontsource/grandstander/latin-ext-900.css';
import '@fontsource/grandstander/latin-900.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
