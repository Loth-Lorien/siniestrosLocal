'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { API_URL } from '../../config/api';
import { 
  FiAlertCircle,
  FiBarChart2,
  FiSettings,
  FiShield,
  FiCheckCircle,
  FiArrowRight,
  FiActivity,
  FiLock,
  FiLogOut
} from 'react-icons/fi';

interface ModuleCard {
  title: string;
  description: string;
  icon: React.ReactNode;
  href: string;
  color: string;
  bgColor: string;
  hoverColor: string;
  available: boolean;
}

export default function Home() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');

  // Protección de ruta: verificar autenticación
  useEffect(() => {
    if (!loading && !user) {
      console.log('⚠️ Usuario no autenticado, redirigiendo al login...');
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      checkBackendStatus();
    }
  }, [user]);

  const checkBackendStatus = async () => {
    try {
      const response = await fetch(`${API_URL}/`, { method: 'GET' });
      setBackendStatus(response.ok ? 'connected' : 'disconnected');
    } catch (error) {
      setBackendStatus('disconnected');
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const modules: ModuleCard[] = [
    {
      title: 'Conteos',
      description: 'Sistema de gestión y control de inventarios',
      icon: <FiBarChart2 className="w-12 h-12" />,
      href: '/conteos',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      hoverColor: 'hover:bg-blue-100',
      available: false
    },
    {
      title: 'Siniestros',
      description: 'Gestión integral de siniestros y eventos',
      icon: <FiAlertCircle className="w-12 h-12" />,
      href: '/siniestros',
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      hoverColor: 'hover:bg-red-100',
      available: true
    },
    {
      title: 'Administración',
      description: 'Panel de administración del sistema',
      icon: <FiSettings className="w-12 h-12" />,
      href: '/administracion',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      hoverColor: 'hover:bg-purple-100',
      available: false
    },
    {
      title: 'Contención',
      description: 'Control y gestión de medidas de contención',
      icon: <FiShield className="w-12 h-12" />,
      href: '/contencion',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      hoverColor: 'hover:bg-green-100',
      available: false
    }
  ];

  // Mostrar pantalla de carga mientras se verifica la autenticación
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  // Si no hay usuario, no mostrar nada (se está redirigiendo)
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header con Logo y Estado */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg shadow-lg">
                <FiActivity className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">SCISP</h1>
                <p className="text-xs text-gray-500">Sistema Central de Información</p>
              </div>
            </div>

            {/* Estado del Backend */}
            <div className="flex items-center space-x-4">
              {backendStatus === 'checking' && (
                <div className="flex items-center text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500 mr-2"></div>
                  <span className="text-sm">Verificando...</span>
                </div>
              )}
              
              {backendStatus === 'connected' && (
                <div className="flex items-center text-green-600 bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
                  <div className="w-2 h-2 bg-green-600 rounded-full mr-2 animate-pulse"></div>
                  <span className="text-sm font-medium">Sistema Conectado</span>
                </div>
              )}
              
              {backendStatus === 'disconnected' && (
                <div className="flex items-center text-red-600 bg-red-50 px-3 py-1.5 rounded-full border border-red-200">
                  <div className="w-2 h-2 bg-red-600 rounded-full mr-2"></div>
                  <span className="text-sm font-medium">Sistema Desconectado</span>
                </div>
              )}

              {/* Información del Usuario y Botón de Logout */}
              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{user.nombre}</p>
                  <p className="text-xs text-gray-500">{user.rol}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors shadow-md"
                >
                  <FiLogOut className="w-4 h-4" />
                  <span className="text-sm font-medium">Cerrar Sesión</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-5xl font-bold text-gray-900 mb-4">
            Sistema Central de Información
            <span className="block text-blue-600 mt-2">Seguridad Patrimonial</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Plataforma integral para la gestión de seguridad, control de inventarios y administración de eventos
          </p>
        </div>

        {/* Módulos Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {modules.map((module, index) => (
            <div key={index} className="relative">
              {module.available ? (
                <Link
                  href={module.href}
                  className={`block h-full p-8 ${module.bgColor} ${module.hoverColor} rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 border-2 border-transparent hover:border-blue-300`}
                >
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className={`p-4 bg-white rounded-xl shadow-md ${module.color}`}>
                      {module.icon}
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">
                        {module.title}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4">
                        {module.description}
                      </p>
                      <div className="flex items-center justify-center space-x-2 text-blue-600 font-medium">
                        <span className="text-sm">Acceder</span>
                        <FiArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="absolute top-4 right-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Disponible
                      </span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className={`block h-full p-8 ${module.bgColor} rounded-2xl shadow-lg border-2 border-dashed border-gray-300 opacity-60 cursor-not-allowed`}>
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className={`p-4 bg-white rounded-xl shadow-md ${module.color} opacity-50`}>
                      {module.icon}
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-gray-700 mb-2">
                        {module.title}
                      </h3>
                      <p className="text-sm text-gray-500 mb-4">
                        {module.description}
                      </p>
                      <div className="flex items-center justify-center space-x-2 text-gray-400 font-medium">
                        <span className="text-sm">Próximamente</span>
                      </div>
                    </div>
                    <div className="absolute top-4 right-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-600">
                        En desarrollo
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Estadísticas Rápidas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Módulos Activos</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">1/4</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <FiActivity className="w-8 h-8 text-blue-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-green-600">
              <FiCheckCircle className="w-4 h-4 mr-1" />
              <span>Siniestros operativo</span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Estado del Sistema</p>
                <p className="text-3xl font-bold text-green-600 mt-1">Óptimo</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <FiCheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-gray-600">
              <div className="w-2 h-2 bg-green-600 rounded-full mr-2 animate-pulse"></div>
              <span>Todos los servicios activos</span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Seguridad</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">100%</p>
              </div>
              <div className="p-3 bg-indigo-50 rounded-lg">
                <FiShield className="w-8 h-8 text-indigo-600" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-indigo-600">
              <FiLock className="w-4 h-4 mr-1" />
              <span>Autenticación activa</span>
            </div>
          </div>
        </div>

        {/* Información Adicional */}
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-200">
          <div className="text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Acceso al Sistema
            </h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Para acceder a los módulos disponibles, inicie sesión con sus credenciales. 
              El sistema utiliza autenticación segura para proteger la información.
            </p>
            <div className="flex items-center justify-center space-x-4">
              <Link
                href="/login"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md font-medium"
              >
                <FiLock className="w-5 h-5" />
                <span>Iniciar Sesión</span>
                <FiArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/test/conectividad"
                className="inline-flex items-center space-x-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                <FiActivity className="w-5 h-5" />
                <span>Verificar Sistema</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-3">SCISP</h4>
              <p className="text-sm text-gray-600">
                Sistema Central de Información de Seguridad Patrimonial
              </p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Módulos</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• Conteos (En desarrollo)</li>
                <li>• Siniestros (Disponible)</li>
                <li>• Administración (En desarrollo)</li>
                <li>• Contención (En desarrollo)</li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Información</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>Frontend: localhost:3000</li>
                <li>Backend: localhost:8000</li>
                <li>Estado: {backendStatus === 'connected' ? '✅ Conectado' : '❌ Desconectado'}</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-200 text-center">
            <p className="text-sm text-gray-500">
              © 2026 SCISP - Sistema Central de Información de Seguridad Patrimonial
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
