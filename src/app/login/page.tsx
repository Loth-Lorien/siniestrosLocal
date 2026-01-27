'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config/api';
import { setTokens, clearTokens } from '../../utils/auth';
import { 
  FiUser, 
  FiLock, 
  FiEye, 
  FiEyeOff, 
  FiAlertCircle, 
  FiLoader,
  FiCheckCircle,
  FiDatabase
} from 'react-icons/fi';

export default function LoginRealPage() {
  const router = useRouter();
  const { checkAuth } = useAuth();
  
  const [formData, setFormData] = useState({
    usuario: '',
    password: ''
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);

  // Test de conectividad al cargar la página
  useEffect(() => {
    const testConnection = async () => {
      setTestingConnection(true);
      try {
        const response = await fetch(`${API_URL}/`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
          throw new Error('Backend no disponible');
        }
      } catch (error) {
        setError('No se puede conectar con el backend. ¿Está corriendo en puerto 8000?');
      } finally {
        setTestingConnection(false);
      }
    };

    testConnection();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (error) setError(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.usuario || !formData.password) {
      setError('Por favor, complete todos los campos');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🔐 Iniciando login con JWT...');
      
      // Crear credenciales HTTP Basic Auth para el endpoint /auth/login
      const basicAuth = btoa(`${formData.usuario}:${formData.password}`);
      
      // Llamar al endpoint de login para obtener tokens JWT
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${basicAuth}`,
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Credenciales inválidas');
        }
        throw new Error(`Error del servidor: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Tokens JWT recibidos:', data);
      
      // Normalizar estructura del usuario para que coincida con la interfaz esperada
      const normalizedUser = {
        id: data.user.IdUsuarios,
        usuario: data.user.NombreUsuario,
        nombre: data.user.NombreUsuario,
        rol: data.user.NivelUsuarioNombre || data.user.role
      };
      
      console.log('📦 Usuario normalizado:', normalizedUser);
      
      // Guardar tokens y datos de usuario normalizados
      setTokens(data.access_token, data.refresh_token, normalizedUser);
      
      console.log('✅ Tokens guardados en localStorage');
      
      // IMPORTANTE: Actualizar el AuthContext inmediatamente
      console.log('🔄 Sincronizando AuthContext...');
      checkAuth();
      
      // Esperar un momento para que el contexto se actualice
      await new Promise(resolve => setTimeout(resolve, 100));
      
      console.log('✅ Login exitoso, redirigiendo a la página de inicio...');
      
      // Redirigir a la página de inicio (SCISP)
      router.push('/inicio');
      
    } catch (err: any) {
      // No mostrar console.error para evitar mensajes rojos en la consola
      console.log('⚠️ Error en login:', err.message || 'Error de conexión');
      setError(err.message || 'Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-blue-600 rounded-full flex items-center justify-center">
            <FiDatabase className="h-8 w-8 text-white" />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Sistema de Siniestros
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Ingrese sus credenciales para acceder
          </p>
          
          {/* Estado de conexión */}
          <div className="mt-4 flex items-center justify-center space-x-2">
            {testingConnection ? (
              <>
                <FiLoader className="w-4 h-4 text-blue-600 animate-spin" />
                <span className="text-sm text-blue-600">Verificando backend...</span>
              </>
            ) : error && error.includes('Backend no disponible') ? (
              <>
                <FiAlertCircle className="w-4 h-4 text-red-600" />
                <span className="text-sm text-red-600">Backend desconectado</span>
              </>
            ) : (
              <>
                <FiCheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600">Backend conectado</span>
              </>
            )}
          </div>
        </div>

        {/* Formulario */}
        <div className="bg-white py-8 px-6 shadow-xl rounded-lg">
          <form className="space-y-6" onSubmit={handleLogin}>
            {/* Campo Usuario */}
            <div>
              <label htmlFor="usuario" className="block text-sm font-medium text-gray-700 mb-1">
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiUser className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="usuario"
                  name="usuario"
                  type="text"
                  autoComplete="username"
                  required
                  value={formData.usuario}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg placeholder-gray-600 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ingrese su usuario"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Campo Contraseña */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiLock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg placeholder-gray-600 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ingrese su contraseña"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  disabled={loading}
                >
                  {showPassword ? (
                    <FiEyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <FiEye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Mensaje de Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex items-center">
                  <FiAlertCircle className="h-5 w-5 text-red-400 mr-2" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            )}

            {/* Botón de Login */}
            <div>
              <button
                type="submit"
                disabled={loading || Boolean(error && error.includes('Backend no disponible'))}
                className="w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center">
                    <FiLoader className="animate-spin h-4 w-4 mr-2" />
                    Autenticando...
                  </div>
                ) : (
                  'Iniciar Sesión'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
