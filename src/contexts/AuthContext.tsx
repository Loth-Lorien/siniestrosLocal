'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authService } from '../lib/services';
import { LoginCredentials, LoginResponse } from '../types/api';

interface User {
  id: number;
  usuario: string;
  nombre: string;
  rol: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<LoginResponse>;
  logout: () => void;
  checkAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    console.error('useAuth: AuthContext no está disponible. Asegúrate de usar AuthProvider.');
    // En lugar de lanzar error, devolver valores por defecto
    return {
      user: null,
      isAuthenticated: false,
      isLoading: true,
      login: async () => { throw new Error('AuthProvider no disponible'); },
      logout: () => { console.warn('AuthProvider no disponible'); },
      checkAuth: () => { console.warn('AuthProvider no disponible'); }
    };
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  console.log('🚀 AuthProvider: Iniciando AuthProvider');
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = () => {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`🔍 [${timestamp}] AuthContext: checkAuth ejecutándose...`);
    try {
      // Obtener datos directamente de localStorage
      const userDataStr = localStorage.getItem('user_data');
      const accessToken = localStorage.getItem('access_token');
      const credentials = localStorage.getItem('auth_credentials'); // Legacy support
      
      console.log(`📊 [${timestamp}] AuthContext: userData from localStorage:`, userDataStr);
      console.log(`🔑 [${timestamp}] AuthContext: accessToken:`, accessToken ? 'exists' : 'not found');
      console.log(`🔑 [${timestamp}] AuthContext: credentials (legacy):`, credentials ? 'exists' : 'not found');
      
      // Aceptar JWT (access_token) o credenciales legacy
      if (userDataStr && (accessToken || credentials)) {
        const userData = JSON.parse(userDataStr);
        console.log(`✅ [${timestamp}] AuthContext: Usuario válido encontrado, estableciendo estado:`, userData);
        setUser(userData);
      } else {
        console.log(`❌ [${timestamp}] AuthContext: No se encontró usuario válido, limpiando estado`);
        console.log(`🧹 [${timestamp}] AuthContext: Razón - userData: ${!!userDataStr}, accessToken: ${!!accessToken}, credentials: ${!!credentials}`);
        setUser(null);
      }
    } catch (error) {
      // No mostrar console.error para evitar mensajes rojos en la consola
      console.log(`⚠️ [${timestamp}] AuthContext: Error checking auth -`, error instanceof Error ? error.message : 'Error desconocido');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials: LoginCredentials): Promise<LoginResponse> => {
    setIsLoading(true);
    try {
      console.log('AuthContext: Iniciando login...');
      const response = await authService.login(credentials);
      console.log('AuthContext: Respuesta recibida:', response);
      
      if (response.user_info) {
        console.log('AuthContext: Estableciendo usuario:', response.user_info);
        setUser(response.user_info);
        setIsLoading(false);
      }
      
      return response;
    } catch (error) {
      // No mostrar console.error para evitar mensajes rojos en la consola
      console.log('⚠️ AuthContext: Error en login -', error instanceof Error ? error.message : 'Error desconocido');
      setUser(null);
      setIsLoading(false);
      throw error;
    }
  };

  const logout = () => {
    console.log('🔴 AuthContext: Ejecutando logout...');
    
    // Limpiar TODOS los datos de autenticación (JWT y legacy)
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('auth_credentials'); // Legacy
    localStorage.removeItem('user_data');
    localStorage.removeItem('auth'); // Para compatibilidad con el servicio antiguo
    
    // Limpiar estado
    setUser(null);
    
    console.log('✅ AuthContext: Logout completado - localStorage limpiado');
  };

  useEffect(() => {
    console.log('🚀 AuthContext: Montando componente');
    
    // Restaurar inmediatamente desde localStorage
    const restoreAuth = () => {
      console.log('🔍 AuthContext: Restaurando auth desde localStorage...');
      
      const accessToken = localStorage.getItem('access_token');
      const credentials = localStorage.getItem('auth_credentials'); // Legacy
      const userData = localStorage.getItem('user_data');
      
      console.log(`📊 AuthContext: Datos encontrados - accessToken: ${!!accessToken}, credentials: ${!!credentials}, userData: ${!!userData}`);
      
      // Aceptar JWT o credenciales legacy
      if ((accessToken || credentials) && userData) {
        try {
          const parsedUser = JSON.parse(userData);
          console.log('✅ AuthContext: Usuario restaurado:', parsedUser);
          setUser(parsedUser);
        } catch (error) {
          // No mostrar console.error para evitar mensajes rojos en la consola
          console.log('⚠️ AuthContext: Error parsing user data -', error instanceof Error ? error.message : 'Error desconocido');
          setUser(null);
        }
      } else {
        console.log('ℹ️ AuthContext: No hay datos de auth en localStorage');
        setUser(null);
      }
      
      setIsLoading(false);
    };
    
    // Restaurar inmediatamente
    restoreAuth();
    
    // Listener para cambios en localStorage (de otras pestañas)
    const handleStorageChange = (e: StorageEvent) => {
      console.log('📦 AuthContext: Storage cambió:', {
        key: e.key, 
        oldValue: e.oldValue?.substring(0, 50), 
        newValue: e.newValue?.substring(0, 50)
      });
      
      if (e.key === 'auth_credentials' || e.key === 'user_data') {
        console.log('🔄 AuthContext: Cambio detectado en auth - restaurando...');
        restoreAuth();
      }
      
      // Si se elimina user_data (logout), limpiar estado
      if (e.key === 'user_data' && !e.newValue) {
        console.log('🔴 AuthContext: Logout detectado - limpiando estado');
        setUser(null);
      }
    };
    
    // Listener para cuando la ventana recupera el foco
    const handleFocus = () => {
      console.log('👁️ AuthContext: Ventana recuperó foco - verificando auth...');
      restoreAuth();
    };
    
    // Agregar listener para detectar si algo está modificando localStorage
    const originalSetItem = localStorage.setItem;
    const originalRemoveItem = localStorage.removeItem;
    
    localStorage.setItem = function(key: string, value: string) {
      if (key === 'auth_credentials' || key === 'user_data') {
        console.log(`💾 localStorage.setItem interceptado: ${key}`);
        // Disparar evento personalizado para actualizar en la misma pestaña
        window.dispatchEvent(new CustomEvent('localStorageChange', { 
          detail: { key, value } 
        }));
      }
      return originalSetItem.call(this, key, value);
    };
    
    localStorage.removeItem = function(key: string) {
      if (key === 'auth_credentials' || key === 'user_data') {
        console.log(`🗑️ localStorage.removeItem interceptado: ${key}`);
        // Disparar evento personalizado para actualizar en la misma pestaña
        window.dispatchEvent(new CustomEvent('localStorageChange', { 
          detail: { key, value: null } 
        }));
      }
      return originalRemoveItem.call(this, key);
    };
    
    // Listener para cambios en la misma pestaña
    const handleLocalStorageChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { key, value } = customEvent.detail;
      console.log(`🔔 AuthContext: LocalStorage cambió (misma pestaña): ${key}`);
      
      if (key === 'auth_credentials' || key === 'user_data') {
        if (value === null) {
          // Se eliminó un dato (logout)
          console.log('🔴 AuthContext: Dato eliminado - limpiando estado');
          setUser(null);
        } else {
          // Se actualizó o agregó un dato (login)
          console.log('🟢 AuthContext: Dato actualizado - restaurando estado');
          restoreAuth();
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('localStorageChange', handleLocalStorageChange as EventListener);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('localStorageChange', handleLocalStorageChange as EventListener);
      
      // Restaurar métodos originales
      localStorage.setItem = originalSetItem;
      localStorage.removeItem = originalRemoveItem;
    };
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    checkAuth
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
