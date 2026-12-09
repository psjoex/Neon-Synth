import vkBridge from '@vkontakte/vk-bridge';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Безопасное получение экземпляра VK Bridge и немедленная отправка VKWebAppInit до рендера React
const vkBridgeInstance = (vkBridge as any)?.default || vkBridge;
try {
  if (vkBridgeInstance && typeof vkBridgeInstance.send === 'function') {
    vkBridgeInstance
      .send('VKWebAppInit')
      .then(() => console.log('[VK] Init OK'))
      .catch((e: any) => console.warn('[VK] Init ERR', e));
  }
} catch (e) {
  console.warn('[VK] Init Exception', e);
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorText: string;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  declare state: ErrorBoundaryState;
  declare props: { children: React.ReactNode };

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorText: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorText: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('[App ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            backgroundColor: '#070913',
            color: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#f43f5e', marginBottom: '8px' }}>
            Ошибка запуска игры
          </h2>
          <pre
            style={{
              fontSize: '12px',
              color: '#94a3b8',
              maxWidth: '100%',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {this.state.errorText}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
