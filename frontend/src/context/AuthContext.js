import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Demo accounts
export const DEMO_ACCOUNTS = {
  admin: {
    id: 1,
    name: 'Admin User',
    email: 'admin@disasterrelief.org',
    role: 'admin',
    password: 'admin123'
  },
  donor: {
    id: 2,
    name: 'Sarah Johnson',
    email: 'sarah.johnson@donor.org',
    role: 'donor',
    password: 'donor123'
  },
  donor2: {
    id: 3,
    name: 'Michael Chen',
    email: 'michael.chen@donor.org',
    role: 'donor',
    password: 'donor123'
  },
  victim: {
    id: 4,
    name: 'John Doe',
    email: 'john.doe@victim.org',
    role: 'victim',
    password: 'victim123'
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in (from localStorage)
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = (email, password) => {
    // Find user in demo accounts
    const demoUser = Object.values(DEMO_ACCOUNTS).find(
      account => account.email === email && account.password === password
    );

    if (demoUser) {
      const { password: _, ...userWithoutPassword } = demoUser;
      setUser(userWithoutPassword);
      localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
      return { success: true, user: userWithoutPassword };
    }

    return { success: false, message: 'Invalid email or password' };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('currentUser');
  };

  const value = {
    user,
    login,
    logout,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isDonor: user?.role === 'donor',
    isVictim: user?.role === 'victim'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
