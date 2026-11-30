import vkBridge from '@vkontakte/vk-bridge';

// Безопасное получение экземпляра VK Bridge (защита от различий ESM/CJS в Vite)
export const bridge = (vkBridge as any)?.default || vkBridge;

// Немедленная отправка VKWebAppInit при загрузке модуля (строго до рендера React)
try {
  if (bridge && typeof bridge.send === 'function') {
    bridge
      .send('VKWebAppInit')
      .then(() => console.log('[VK] Init OK'))
      .catch((e: any) => console.warn('[VK] Init ERR', e));
  }
} catch (e) {
  console.warn('[VK] Init Exception', e);
}
