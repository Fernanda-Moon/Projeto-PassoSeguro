import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem('@passo:user');
      if (raw) setUser(JSON.parse(raw));
      setLoading(false);
    })();
  }, []);

  async function login(email, senha) {
    const { data } = await api.post('/auth/login', { email, senha });
    await AsyncStorage.setItem('@passo:token', data.token);
    await AsyncStorage.setItem('@passo:user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    await AsyncStorage.multiRemove(['@passo:token', '@passo:user']);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);