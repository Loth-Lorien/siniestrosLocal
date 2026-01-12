// Utilidades para manejo de tokens JWT
export const TOKEN_KEY = 'access_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';
export const USER_DATA_KEY = 'user_data';

export const setTokens = (accessToken: string, refreshToken: string, userData: any) => {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
};

export const getAccessToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const getRefreshToken = (): string | null => {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const getUserData = (): any | null => {
  const data = localStorage.getItem(USER_DATA_KEY);
  return data ? JSON.parse(data) : null;
};

export const clearTokens = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_DATA_KEY);
  // Mantener compatibilidad con sistema antiguo
  localStorage.removeItem('auth_credentials');
};

export const isAuthenticated = (): boolean => {
  return !!getAccessToken();
};

/**
 * Obtiene el header de autenticación para peticiones HTTP
 * Soporta tanto JWT como el sistema legacy de Basic Auth
 * @returns El header de autorización completo o null si no hay auth
 */
export const getAuthHeader = (): string | null => {
  // Intentar primero con JWT
  const accessToken = getAccessToken();
  if (accessToken) {
    return `Bearer ${accessToken}`;
  }
  
  // Fallback al sistema legacy
  const credentials = localStorage.getItem('auth_credentials');
  if (credentials) {
    return `Basic ${credentials}`;
  }
  
  return null;
};

/**
 * Verifica si hay datos de autenticación válidos (JWT o legacy)
 * @returns true si hay tokens o credenciales, false en caso contrario
 */
export const hasValidAuth = (): boolean => {
  const accessToken = getAccessToken();
  const credentials = localStorage.getItem('auth_credentials');
  const userData = localStorage.getItem(USER_DATA_KEY);
  
  // Requiere user_data Y (access_token O credentials)
  return !!userData && (!!accessToken || !!credentials);
};
