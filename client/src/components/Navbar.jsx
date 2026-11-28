import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <span className="brand-title">Sweety</span>
          <span className="brand-sub">Blood Glucose Tracker</span>
        </div>
        {user && (
          <div className="nav-user">
            <span className="user-badge">
              {user.name} ({user.role})
            </span>
            <button type="button" className="btn btn-secondary" onClick={logout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
