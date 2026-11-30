import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Безопасная инициализация VK Bridge через глобальный объект window.vkBridge
try {
  const win = window as any;
  if (win.vkBridge && typeof win.vkBridge.send === 'function') {
    win.vkBridge.send('VKWebAppInit').catch(() => {});
  }
} catch (e) {
  // Безопасное игнорирование вне ВКонтакте
}

createRoot(document.getElementById('root')!).render(<App />);



