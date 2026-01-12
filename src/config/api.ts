/**
 * Configuración de la API
 * Centraliza la URL del backend para facilitar cambios
 */

import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '../utils/auth';

// Obtener la URL del backend desde variables de entorno
// Por defecto usa localhost para desarrollo
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Helper para construir URLs de la API
export const getApiUrl = (endpoint: string): string => {
  // Asegurar que el endpoint comience con /
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_URL}${normalizedEndpoint}`;
};

/**
 * Función de fetch con autenticación JWT automática
 * Agrega el token en el header, y renueva automáticamente si expira
 */
export const apiFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const token = getAccessToken();
  
  // Agregar token si existe
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  // Hacer la petición
  let response = await fetch(url, { ...options, headers });
  
  // Si el token expiró (401), intentar renovarlo con el refresh token
  if (response.status === 401 && getRefreshToken()) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      // Reintentar la petición con el nuevo token
      headers['Authorization'] = `Bearer ${newToken}`;
      response = await fetch(url, { ...options, headers });
    } else {
      // Si no se pudo renovar, limpiar tokens y redirigir a login
      clearTokens();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
  }
  
  return response;
};

/**
 * Renueva el access token usando el refresh token
 */
const refreshAccessToken = async (): Promise<string | null> => {
  try {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;
    
    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    
    if (!response.ok) return null;
    
    const data = await response.json();
    localStorage.setItem('access_token', data.access_token);
    return data.access_token;
  } catch {
    return null;
  }
};

export default API_URL;
