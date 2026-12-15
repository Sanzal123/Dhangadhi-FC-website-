import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import { CartProvider } from './cart.jsx';
import { LanguageProvider } from './language.jsx';
import '../../public/css/style.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter><LanguageProvider><AuthProvider><CartProvider><App /></CartProvider></AuthProvider></LanguageProvider></BrowserRouter>,
);
