import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface Props {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const RoleBasedLayout: React.FC<Props> = ({ allowedRoles, children }) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role) && user.role !== 'admin') {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center max-w-xl mx-auto my-12">
        <h2 className="text-lg font-bold text-amber-900">Access Restricted</h2>
        <p className="text-sm text-amber-700 mt-2">
          This judicial section is restricted to: {allowedRoles.map((r) => r.replace('_', ' ')).join(', ')}.
        </p>
        <p className="text-xs text-amber-600 mt-1">
          Your active role is <strong className="capitalize">{user.role.replace('_', ' ')}</strong>.
          Use the role switcher in the navbar to test this screen.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
