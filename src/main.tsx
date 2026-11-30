import { createRoot } from 'react-dom/client';
import vkBridge from '@vkontakte/vk-bridge';
import App from './App.tsx';
import './index.css';

// Безопасная инициализация VK Bridge при запуске игры
try {
  const win = window as unknown as { vkBridge?: typeof vkBridge };
  if (!win.vkBridge) {
    win.vkBridge = vkBridge;
  }
  if (win.vkBridge) {
    win.vkBridge.send('VKWebAppInit').catch(() => {});
  }
} catch (e) {
  // Безопасное игнорирование вне контейнера ВКонтакте
}

createRoot(document.getElementById('root')!).render(<App />);


