import { createRoot } from 'react-dom/client';
import vkBridge from '@vkontakte/vk-bridge';
import App from './App.tsx';
import './index.css';

// Гарантированный неблокирующий запуск VKWebAppInit до рендера интерфейса
try {
  vkBridge.send('VKWebAppInit').catch(() => {});
} catch (e) {
  // Безопасное игнорирование ошибок вне ВКонтакте
}

createRoot(document.getElementById('root')!).render(<App />);




