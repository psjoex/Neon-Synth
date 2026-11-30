import { createRoot } from 'react-dom/client';
import vkBridge from '@vkontakte/vk-bridge';
import App from './App.tsx';
import './index.css';

// Инициализация VK Bridge при запуске игры (обязательно для модерации VK Игр)
(window as unknown as { vkBridge?: typeof vkBridge }).vkBridge = vkBridge;
vkBridge.send('VKWebAppInit').catch(() => {
  // Безопасное игнорирование при локальном запуске вне контейнера ВКонтакте
});

createRoot(document.getElementById('root')!).render(<App />);

