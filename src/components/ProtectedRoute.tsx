import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSessionStore } from '../useSessionStore';

export function ProtectedRoute({ children, supervisorOnly = false }: { children: React.ReactNode, supervisorOnly?: boolean }) {
  const { currentUser, isLoading } = useSessionStore();
  const location = useLocation();

  if (isLoading) {
    return <div className="min-h-screen bg-zinc-900 flex items-center justify-center text-zinc-400">Loading...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (supervisorOnly && currentUser.role !== 'supervisor') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
