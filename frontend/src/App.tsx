import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/routes';
import { ThemeProvider } from './components/theme-provider';
import { useAuthStore } from './store/authStore';

function App() {
  const checkAuth = useAuthStore(state => state.checkAuth);
  
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <ThemeProvider defaultTheme="system" storageKey="f1-pitwall-ui-theme">
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}

export default App;
