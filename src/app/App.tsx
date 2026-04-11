import { BrowserRouter } from 'react-router-dom';
import { Providers } from './Providers';
import { AppRouter } from './Router';
import { ToastContainer } from '@/components/feedback/Toast';

export default function App() {
  return (
    <BrowserRouter>
      <Providers>
        <div className="flex flex-col min-h-dvh" style={{ backgroundColor: 'var(--color-bg)' }}>
          <main className="flex-1">
            <AppRouter />
          </main>
        </div>
        <ToastContainer />
      </Providers>
    </BrowserRouter>
  );
}
