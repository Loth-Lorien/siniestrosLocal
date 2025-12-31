/**
 * Configuración de la API
 * Centraliza la URL del backend para facilitar cambios
 */

// Obtener la URL del backend desde variables de entorno
// Por defecto usa localhost para desarrollo
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Helper para construir URLs de la API
export const getApiUrl = (endpoint: string): string => {
  // Asegurar que el endpoint comience con /
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_URL}${normalizedEndpoint}`;
};

export default API_URL;
