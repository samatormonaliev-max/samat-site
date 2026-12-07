import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { io, Socket } from 'socket.io-client';
import { API_BASE_URL, mobileRequest } from '../api/client';

export interface MobileUser {
  id: string;
  name: string;
  email: string;
  city: string;
  university: string | null;
  isStudentVerified: boolean;
  role: 'USER' | 'ADMIN';
}

interface MobileAuthContextValue {
  user: MobileUser | null;
  token: string | null;
  socket: Socket | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    city: string;
    university?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<MobileAuthContextValue | null>(null);

export function MobileAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    SecureStore.getItemAsync('smkg_token')
      .then(async (saved) => {
        if (saved) {
          const me = await mobileRequest<{ user: MobileUser }>('/api/auth/me', { token: saved });
          setUser(me.user);
          setToken(saved);
        }
      })
      .catch(() => SecureStore.deleteItemAsync('smkg_token'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!token) {
      socket?.disconnect();
      setSocket(null);
      return;
    }

    const sock = io(API_BASE_URL, { auth: { token } });
    setSocket(sock);

    registerPushNotifications(token).catch(() => undefined);

    return () => {
      sock.disconnect();
    };
  }, [token]);

  const signIn = async (email: string, password: string) => {
    const res = await mobileRequest<{ user: MobileUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    await SecureStore.setItemAsync('smkg_token', res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    city: string;
    university?: string;
  }) => {
    const res = await mobileRequest<{ user: MobileUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: { ...payload, requestStudentVerification: Boolean(payload.university) },
    });
    await SecureStore.setItemAsync('smkg_token', res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const signOut = async () => {
    await SecureStore.deleteItemAsync('smkg_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, socket, loading, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

async function registerPushNotifications(token: string) {
  if (Platform.OS === 'web') return;
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return;
  const expoPush = await Notifications.getExpoPushTokenAsync();
  if (expoPush.data) {
    await mobileRequest('/api/auth/push-token', {
      method: 'POST',
      token,
      body: { token: expoPush.data },
    });
  }
}

export function useMobileAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useMobileAuth must be used inside MobileAuthProvider');
  return ctx;
}
