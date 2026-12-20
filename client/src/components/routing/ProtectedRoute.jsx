import React from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Spinner } from '../ui/Feedback.jsx';
import { getHomePathForRole } from '../../constants/roles.js';

export function ProtectedRoute({ children, allowedRoles = null }) {
  const { isAuthenticated, isBootstrapped, user } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!isBootstrapped) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Spinner label="Restoring secure session..." />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}

export function ModuleRouteGuard({ children }) {
  const { moduleKey } = useParams();
  const activeModules = useSelector((state) => state.modules.activeModules);
  const user = useSelector((state) => state.auth.user);

  const isEnabled = activeModules.some((m) => m.key === moduleKey);
  if (!isEnabled) {
    return <Navigate to={`/module-disabled?module=${encodeURIComponent(moduleKey || '')}`} replace />;
  }

  // Always let SUPERADMIN pass once enabled
  if (user?.role === 'SUPERADMIN') return children;
  return children;
}

export function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isBootstrapped, user } = useSelector((state) => state.auth);

  if (!isBootstrapped) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Spinner label="Loading Dysonway HMS..." />
      </div>
    );
  }

  if (isAuthenticated && user) {
    if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return children;
}
