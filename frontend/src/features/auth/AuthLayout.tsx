import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="mx-auto flex justify-center mb-6">
            <img src="/f1-official.svg" alt="F1 Logo" className="h-12 w-auto" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">
            F1 Pit Wall
          </h2>
          <p className="text-muted-foreground mt-2">
            AI Race Engineer & Simulation Platform
          </p>
        </div>
        
        <Outlet />
        
        <div className="text-center text-sm text-muted-foreground mt-8">
          This is an unofficial, non-commercial fan/educational project.
        </div>
      </div>
    </div>
  );
}
