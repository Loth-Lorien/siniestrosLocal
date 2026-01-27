'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { useYear } from '../../contexts/YearContext';
import { API_URL } from '../../config/api';
import { getUserData, hasValidAuth, getAuthHeader } from '../../utils/auth';
import { 
  FiHome,
  FiFileText, 
  FiUsers,
  FiBarChart,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiX,
  FiEye
} from 'react-icons/fi';

interface UserData {
  id: number;
  usuario: string;
  nombre: string;
  rol: string;
}

interface EstadisticasGenerales {
  total_siniestros: number;
  siniestros_frustrados: number;
  siniestros_consumados: number;
  siniestros_pendientes: number;
  porcentaje_frustrados: number;
  monto_total_perdidas: number;
  monto_total_recuperado: number;
  porcentaje_recuperacion: number;
}

interface EstadisticaTipo {
  tipo_siniestro: string;
  cantidad: number;
  monto_total: number;
  monto_recuperado: number;
  porcentaje_del_total: number;
}

interface TipoSiniestroEnZona {
  tipo_siniestro: string;
  cantidad: number;
  monto_perdida: number;
  monto_recuperado: number;
}

interface EstadisticasZona {
  zona: string;
  total_sucursales: number;
  total_siniestros: number;
  siniestros_frustrados: number;
  siniestros_consumados: number;
  monto_total_perdida: number;
  monto_total_recuperado: number;
  tipos_siniestro: TipoSiniestroEnZona[];
}

interface Siniestro {
  IdSiniestro: number;
  IdCentro: string;
  Fecha: string;
  TipoSiniestro: string;
  IdTipoCuenta: number;
  Frustrado: boolean;
  Contemplar: boolean;
  Sucursal: string;
  Usuario: string;
  MontoTotal: number;
  CantidadDetalles: number;
  CantidadImplicados: number;
}

import DashboardLayout from '../../components/DashboardLayout';
import Breadcrumbs from '../../components/Breadcrumbs';
import EstadisticasZona from '../../components/EstadisticasZona';
import { useToast } from '../../contexts/ToastContext';

export default function DashboardRealPage() {
  const router = useRouter();
  const { user: authUser, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const { selectedYear } = useYear();
  const [stats, setStats] = useState<EstadisticasGenerales | null>(null);
  const [statsPorTipo, setStatsPorTipo] = useState<EstadisticaTipo[]>([]);
  const [statsPorZona, setStatsPorZona] = useState<EstadisticasZona[]>([]);
  const [recentSiniestros, setRecentSiniestros] = useState<Siniestro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Protección de ruta: verificar autenticación
  useEffect(() => {
    if (!authLoading && !authUser) {
      console.log('⚠️ Usuario no autenticado, redirigiendo al login...');
      router.push('/login');
    }
  }, [authUser, authLoading, router]);

  // Verificar autenticación al cargar
  useEffect(() => {
    if (!authUser) return; // Esperar a que el usuario esté disponible
    
    const checkAuth = () => {
      console.log('🔍 Dashboard: Verificando auth...');
      
      if (!hasValidAuth()) {
        console.log('❌ No hay datos de autenticación, redirigiendo...');
        router.push('/login');
        return false;
      }
      
      console.log('✅ Usuario autenticado en dashboard:', authUser);
      return true;
    };

    if (checkAuth()) {
      loadDashboardData();
    }
  }, [router, selectedYear, authUser]);

  const getAuthHeaders = () => {
    // Usar apiFetch en lugar de construir headers manualmente
    const authHeader = getAuthHeader();
    if (!authHeader) return null;
    
    return {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };
  };

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const headers = getAuthHeaders();
      if (!headers) {
        throw new Error('No hay credenciales válidas');
      }

      console.log('📊 Cargando datos del dashboard...');

      // Cargar estadísticas generales con timeout
      const statsResponse = await fetch(`${API_URL}/estadisticas/generales?anio=${selectedYear}`, {
        headers,
        signal: AbortSignal.timeout(5000) // Timeout de 5 segundos
      });

      if (!statsResponse.ok) {
        if (statsResponse.status === 401) {
          localStorage.removeItem('auth_credentials');
          localStorage.removeItem('user_data');
          router.push('/login');
          return;
        }
        throw new Error(`Error cargando estadísticas: ${statsResponse.status}`);
      }

      const statsData = await statsResponse.json();
      console.log('📊 Datos de estadísticas recibidos:', statsData);
      setStats(statsData);

      // Cargar estadísticas por tipo
      try {
        const tipoResponse = await fetch(`${API_URL}/estadisticas/por-tipo?anio=${selectedYear}`, {
          headers
        });

        if (tipoResponse.ok) {
          const tipoData = await tipoResponse.json();
          console.log('📊 Estadísticas por tipo:', tipoData);
          setStatsPorTipo(tipoData);
        }
      } catch (err) {
        console.log('Estadísticas por tipo no disponibles:', err);
      }

      // Cargar estadísticas por zona detalladas
      try {
        const zonaResponse = await fetch(`${API_URL}/estadisticas/por-zona-detalladas?anio=${selectedYear}`, {
          headers
        });

        if (zonaResponse.ok) {
          const zonaData = await zonaResponse.json();
          console.log('📊 Estadísticas por zona:', zonaData);
          setStatsPorZona(zonaData);
        }
      } catch (err) {
        console.log('Estadísticas por zona no disponibles:', err);
      }

      // Cargar siniestros recientes (intentar con y sin parámetros)
      try {
        const siniestrosResponse = await fetch(`${API_URL}/siniestros`, {
          headers
        });

        if (siniestrosResponse.ok) {
          const siniestrosData = await siniestrosResponse.json();
          // Tomar solo los primeros 5 en el frontend
          const recentData = Array.isArray(siniestrosData.data) ? siniestrosData.data.slice(0, 5) : [];
          setRecentSiniestros(recentData);
        }
      } catch (err) {
        console.log('Siniestros no disponibles:', err);
      }

      console.log('✅ Datos cargados exitosamente');

    } catch (err: any) {
      console.error('❌ Error cargando dashboard:', err);
      
      // Si es un error de red (backend apagado), redirigir al login
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        console.error('🔴 Backend no disponible - redirigiendo al login');
        localStorage.removeItem('auth_credentials');
        localStorage.removeItem('user_data');
        setError('Servidor no disponible. Redirigiendo al login...');
        setTimeout(() => {
          router.push('/login');
        }, 2000);
        return;
      }
      
      // Si es timeout
      if (err.name === 'TimeoutError') {
        console.error('⏰ Timeout del servidor - redirigiendo al login');
        localStorage.removeItem('auth_credentials');
        localStorage.removeItem('user_data');
        setError('Servidor no responde. Redirigiendo al login...');
        setTimeout(() => {
          router.push('/login');
        }, 2000);
        return;
      }
      
      setError(err.message || 'Error cargando datos');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  // Mostrar pantalla de carga mientras se verifica la autenticación
  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Verificando autenticación...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Si no hay usuario, no mostrar nada (se está redirigiendo)
  if (!authUser) {
    return null;
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Cargando datos del dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs items={[{ label: 'Dashboard' }]} />
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">Vista general del sistema</p>
          </div>
          
        </div>
        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <FiAlertCircle className="w-5 h-5 text-red-600 mr-2" />
                <p className="text-red-800">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-600 hover:text-red-800"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Estadísticas Cards - Primera Fila */}
        {stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl shadow-sm border border-blue-100 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Total Siniestros</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {(stats.total_siniestros || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-100">
                    <FiFileText className="w-8 h-8 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-white rounded-xl shadow-sm border border-green-100 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Frustrados</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {(stats.siniestros_frustrados || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-green-100">
                    <FiCheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-50 to-white rounded-xl shadow-sm border border-red-100 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Consumados</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {(stats.siniestros_consumados || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-red-100">
                    <FiAlertCircle className="w-8 h-8 text-red-600" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-white rounded-xl shadow-sm border border-yellow-100 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Pendientes</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {(stats.siniestros_pendientes || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-yellow-100">
                    <FiClock className="w-8 h-8 text-yellow-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Estadísticas Cards - Segunda Fila */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="bg-gradient-to-br from-orange-50 to-white rounded-xl shadow-sm border border-orange-100 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Pérdidas Totales</p>
                    <p className="text-3xl font-bold text-gray-900">
                      ${(stats.monto_total_perdidas || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-orange-100">
                    <FiBarChart className="w-8 h-8 text-orange-600" />
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-white rounded-xl shadow-sm border border-emerald-100 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Monto Recuperado</p>
                    <p className="text-3xl font-bold text-gray-900">
                      ${(stats.monto_total_recuperado || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-100">
                    <FiCheckCircle className="w-8 h-8 text-emerald-600" />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Estadísticas por Tipo de Siniestro */}
        {statsPorTipo.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 mt-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                Distribución por Tipo de Siniestro
              </h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {statsPorTipo.map((tipo, index) => (
                  <div 
                    key={index}
                    className="bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <h3 className="text-base font-semibold text-gray-900 flex-1">
                        {tipo.tipo_siniestro}
                      </h3>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 ml-2">
                        {tipo.porcentaje_del_total.toFixed(1)}%
                      </span>
                    </div>
                    
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Cantidad:</span>
                        <span className="text-sm font-semibold text-gray-900">
                          {tipo.cantidad.toLocaleString()}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Pérdida Total:</span>
                        <span className="text-sm font-semibold text-orange-600">
                          ${tipo.monto_total.toLocaleString()}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Monto Recuperado:</span>
                        <span className="text-sm font-semibold text-green-600">
                          ${(tipo.monto_recuperado || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Estadísticas por Zona */}
        {statsPorZona.length > 0 && (
          <div className="mt-6">
            <EstadisticasZona estadisticas={statsPorZona} />
          </div>
        )}

        {/* Siniestros Recientes */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mt-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Actividad Reciente
              </h2>
              <button 
                onClick={() => router.push('/siniestros')}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center transition-colors"
              >
                Ver todos
                <FiEye className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
          
          <div className="overflow-hidden">
            {recentSiniestros.length > 0 ? (
              <div className="divide-y divide-gray-200">
                {recentSiniestros.map((siniestro) => (
                  <div key={siniestro.IdSiniestro} className="px-6 py-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            <div className={`w-2 h-2 rounded-full ${
                              siniestro.Frustrado ? 'bg-red-400' : 
                              siniestro.Contemplar ? 'bg-green-400' : 'bg-yellow-400'
                            }`}></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {siniestro.TipoSiniestro}
                            </p>
                            <p className="text-sm text-gray-500">
                              ID: {siniestro.IdSiniestro} • Centro: {siniestro.IdCentro}
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-sm text-gray-900">
                            {formatDate(siniestro.Fecha)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {siniestro.Sucursal}
                          </p>
                        </div>
                        
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          siniestro.Frustrado ? 'bg-red-100 text-red-800 border-red-200' : 
                          siniestro.Contemplar ? 'bg-green-100 text-green-800 border-green-200' : 
                          'bg-yellow-100 text-yellow-800 border-yellow-200'
                        }`}>
                          {siniestro.Frustrado ? 'Frustrado' : siniestro.Contemplar ? 'Contemplado' : 'Pendiente'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <FiFileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-3 text-sm font-medium text-gray-900">
                  Sin actividad reciente
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  No hay registros para mostrar
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <button 
            onClick={() => router.push('/siniestros')}
            className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-300 transition-all text-left group"
          >
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-blue-50 group-hover:bg-blue-100 transition-colors">
                <FiFileText className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-base font-semibold text-gray-900">Siniestros</h3>
                <p className="text-sm text-gray-500">Gestión de registros</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => router.push('/sucursales')}
            className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-purple-300 transition-all text-left group"
          >
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-purple-50 group-hover:bg-purple-100 transition-colors">
                <FiUsers className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-base font-semibold text-gray-900">Sucursales</h3>
                <p className="text-sm text-gray-500">Administración</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => router.push('/estadisticas')}
            className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-green-300 transition-all text-left group"
          >
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-green-50 group-hover:bg-green-100 transition-colors">
                <FiBarChart className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-base font-semibold text-gray-900">Estadísticas</h3>
                <p className="text-sm text-gray-500">Análisis y reportes</p>
              </div>
            </div>
          </button>
        </div>


      </div>
    </DashboardLayout>
  );
}
