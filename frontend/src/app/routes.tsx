import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AuthLayout } from '../features/auth/AuthLayout';
import { LoginForm } from '../features/auth/LoginForm';
import { RegisterForm } from '../features/auth/RegisterForm';
import { AppLayout } from '../components/layout/AppLayout';
import { SchedulePage } from '../features/schedule/SchedulePage';
import DashboardShell from '../components/dashboard/DashboardShell';
import { useAuthStore } from '../store/authStore';

// A simple wrapper to protect routes
function ProtectedRoute() {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const isLoading = useAuthStore(state => state.isLoading);
  
  if (isLoading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      {
        path: '/login',
        element: <LoginForm />,
      },
      {
        path: '/register',
        element: <RegisterForm />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: '/',
            element: <Navigate to="/schedule" replace />,
          },
          {
            path: '/schedule',
            element: <SchedulePage />,
          },
          {
            path: '/race/:id',
            element: <DashboardShell />,
          },
          {
            path: '/methodology',
            element: <div className="p-8"><h2>Expert Rules Methodology</h2><p>Coming soon...</p></div>,
          }
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/login" replace />,
  }
]);
