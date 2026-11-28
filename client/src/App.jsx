import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';

function AppContent() {
  const { user, loading } = useAuth();
  const [authMode, setAuthMode] = useState('login');

  if (loading) {
    return (
      <div className="container">
        <p className="muted-text">Loading Sweety...</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Navbar />
      {user ? (
        <DashboardPage />
      ) : authMode === 'login' ? (
        <LoginPage onSwitchToRegister={() => setAuthMode('register')} />
      ) : (
        <RegisterPage onSwitchToLogin={() => setAuthMode('login')} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
