import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { storage } from '../lib/storage';
import { apiClient } from '../api/client';
import { UserDto, RoleType } from '../types';

interface AuthContextType {
  user: UserDto | null;
  role: RoleType | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, expectedRole?: RoleType) => Promise<void>;
  register: (payload: {
    email: string;
    password?: string;
    firstName: string;
    lastName: string;
    role?: RoleType;
    organizationName?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  token: null,
  isLoading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDto | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await storage.getItem('smart_attendance_access_token');
      const storedUser = await storage.getItem('smart_attendance_user');

      if (storedToken && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          if (parsedUser && parsedUser.role) {
            setToken(storedToken);
            setUser(parsedUser);
          } else {
            await storage.removeItem('smart_attendance_access_token');
            await storage.removeItem('smart_attendance_user');
            setToken(null);
            setUser(null);
          }
        } catch {
          await storage.removeItem('smart_attendance_access_token');
          await storage.removeItem('smart_attendance_user');
          setToken(null);
          setUser(null);
        }
      } else {
        setToken(null);
        setUser(null);
      }
    } catch (e) {
      console.error('Failed to restore session:', e);
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string, expectedRole?: RoleType) => {
    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail) throw new Error('Please enter your email address');

    const res = await apiClient.post('/auth/login', { email: cleanEmail, password });
    const authData = res.data?.data;
    if (!authData?.accessToken || !authData?.user) {
      throw new Error(res.data?.message || 'Authentication failed');
    }

    const backendUser: UserDto = authData.user;
    if (expectedRole && backendUser.role !== expectedRole) {
      throw new Error(`Role Mismatch: This account belongs to ${backendUser.role}.`);
    }

    await storage.setItem('smart_attendance_access_token', authData.accessToken);
    if (authData.refreshToken) {
      await storage.setItem('smart_attendance_refresh_token', authData.refreshToken);
    }
    await storage.setItem('smart_attendance_user', JSON.stringify(backendUser));
    setToken(authData.accessToken);
    setUser(backendUser);
    navigateByRole(backendUser.role);
  };

  const register = async (payload: {
    email: string;
    password?: string;
    firstName: string;
    lastName: string;
    role?: RoleType;
    organizationName?: string;
  }) => {
    const cleanEmail = payload.email.toLowerCase().trim();
    if (!payload.password || !payload.password.trim()) {
      throw new Error('Password is required for registration.');
    }

    const res = await apiClient.post('/auth/register', {
      email: cleanEmail,
      password: payload.password,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      organizationName: payload.organizationName?.trim(),
    });

    const authData = res.data?.data;
    if (!authData?.accessToken || !authData?.user) {
      throw new Error(res.data?.message || 'Registration failed');
    }

    await storage.setItem('smart_attendance_access_token', authData.accessToken);
    if (authData.refreshToken) {
      await storage.setItem('smart_attendance_refresh_token', authData.refreshToken);
    }
    await storage.setItem('smart_attendance_user', JSON.stringify(authData.user));
    setToken(authData.accessToken);
    setUser(authData.user);
    navigateByRole(authData.user.role);
  };

  const logout = async () => {
    await storage.removeItem('smart_attendance_access_token');
    await storage.removeItem('smart_attendance_refresh_token');
    await storage.removeItem('smart_attendance_user');
    setToken(null);
    setUser(null);
    router.replace('/(auth)/login');
  };

  const refreshUser = async () => {
    if (!token) return;
    try {
      const res = await apiClient.get('/auth/me');
      const updatedUser = res.data.data;
      setUser(updatedUser);
      await storage.setItem('smart_attendance_user', JSON.stringify(updatedUser));
    } catch (e) {
      console.error('Failed to refresh user:', e);
    }
  };

  const navigateByRole = (userRole: RoleType) => {
    switch (userRole) {
      case 'ORGANIZATION_ADMIN':
        router.replace('/(admin)/dashboard');
        break;
      case 'FACULTY':
        router.replace('/(faculty)/dashboard');
        break;
      case 'STUDENT':
        router.replace('/(student)/dashboard');
        break;
      default:
        router.replace('/(auth)/login');
    }
  };

  // Route protection
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const atRoot = !segments[0] || (segments[0] as string) === 'index';

    if (!token && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (token && (inAuthGroup || atRoot) && user) {
      navigateByRole(user.role);
    }
  }, [token, segments, isLoading, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        token,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
