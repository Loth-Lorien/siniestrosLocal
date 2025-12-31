// Servicios de la API
import { apiClient } from './axios';
import type { LoginCredentials, LoginResponse } from '../types/api';

// Servicio de autenticación
export const authService = {
  // Login
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    try {
      // Guardar credenciales para HTTP Basic Auth
      const auth = btoa(`${credentials.username}:${credentials.password}`);
      
      // Verificar credenciales con endpoint protegido
      const response = await apiClient.get('/me', {
        headers: {
          'Authorization': `Basic ${auth}`
        }
      });

      // Guardar en localStorage
      localStorage.setItem('auth', JSON.stringify(credentials));
      
      return {
        success: true,
        user: response.data
      };
    } catch (error: any) {
      console.error('Error en login:', error);
      return {
        success: false,
        error: error.response?.data?.detail || 'Error de autenticación'
      };
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem('auth');
  },

  // Verificar si está autenticado
  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('auth');
  },

  // Obtener usuario actual
  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('/me');
      return response.data;
    } catch (error) {
      console.error('Error al obtener usuario:', error);
      return null;
    }
  }
};

// Servicio de siniestros
export const siniestrosService = {
  // Listar todos
  getAll: async () => {
    const response = await apiClient.get('/siniestros');
    return response.data;
  },

  // Obtener por ID
  getById: async (id: number) => {
    const response = await apiClient.get(`/siniestros/${id}`);
    return response.data;
  },

  // Crear nuevo
  create: async (data: any) => {
    const response = await apiClient.post('/siniestros', data);
    return response.data;
  },

  // Actualizar
  update: async (id: number, data: any) => {
    const response = await apiClient.put(`/siniestros/${id}`, data);
    return response.data;
  },

  // Eliminar
  delete: async (id: number) => {
    const response = await apiClient.delete(`/siniestros/${id}`);
    return response.data;
  }
};

// Servicio de sucursales
export const sucursalesService = {
  // Listar todas
  getAll: async () => {
    const response = await apiClient.get('/sucursales');
    return response.data;
  },

  // Vista de sucursales
  getVista: async () => {
    const response = await apiClient.get('/vista_sucursales');
    return response.data;
  },

  // Por zona
  getByZona: async (zona: string) => {
    const response = await apiClient.get(`/sucursales/zona?zona=${zona}`);
    return response.data;
  },

  // Por estado
  getByEstado: async (estado: string) => {
    const response = await apiClient.get(`/sucursales/estado?estado=${estado}`);
    return response.data;
  }
};

// Servicio de estadísticas
export const estadisticasService = {
  // Generales
  getGenerales: async (fechaInicio?: string, fechaFin?: string) => {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fecha_inicio', fechaInicio);
    if (fechaFin) params.append('fecha_fin', fechaFin);
    const response = await apiClient.get(`/estadisticas/generales?${params}`);
    return response.data;
  },

  // Por tipo
  getPorTipo: async (fechaInicio?: string, fechaFin?: string) => {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fecha_inicio', fechaInicio);
    if (fechaFin) params.append('fecha_fin', fechaFin);
    const response = await apiClient.get(`/estadisticas/por-tipo?${params}`);
    return response.data;
  },

  // Por sucursal
  getPorSucursal: async (fechaInicio?: string, fechaFin?: string, limite?: number) => {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fecha_inicio', fechaInicio);
    if (fechaFin) params.append('fecha_fin', fechaFin);
    if (limite) params.append('limite', limite.toString());
    const response = await apiClient.get(`/estadisticas/por-sucursal?${params}`);
    return response.data;
  },

  // Dashboard completo
  getDashboard: async (fechaInicio?: string, fechaFin?: string) => {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fecha_inicio', fechaInicio);
    if (fechaFin) params.append('fecha_fin', fechaFin);
    const response = await apiClient.get(`/dashboard?${params}`);
    return response.data;
  }
};

// Servicio de datos maestros
export const maestrosService = {
  // Tipos de siniestro
  getTiposSiniestro: async () => {
    const response = await apiClient.get('/tiposiniestro');
    return response.data;
  },

  // Tipos de pérdida
  getTiposPerdida: async () => {
    const response = await apiClient.get('/tiposperdida');
    return response.data;
  },

  // Sexos
  getSexos: async () => {
    const response = await apiClient.get('/sexos');
    return response.data;
  },

  // Rangos de edad
  getRangosEdad: async () => {
    const response = await apiClient.get('/rangosedad');
    return response.data;
  },

  // Zonas
  getZonas: async () => {
    const response = await apiClient.get('/zonas');
    return response.data;
  }
};
