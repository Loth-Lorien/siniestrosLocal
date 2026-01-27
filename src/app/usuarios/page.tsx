'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../../components/ProtectedRoute';
import DashboardLayout from '../../components/DashboardLayout';
import Breadcrumbs from '../../components/Breadcrumbs';
import ExportButton from '../../components/ExportButton';
import TableSkeleton from '../../components/TableSkeleton';
import { useToast } from '../../contexts/ToastContext';
import { apiFetch } from '../../config/api';
import { getAccessToken, clearTokens } from '../../utils/auth';
import { API_URL } from '../../config/api';
import { 
  FiUsers, 
  FiSearch, 
  FiFilter,
  FiUserCheck,
  FiUserX,
  FiShield,
  FiAlertCircle,
  FiRefreshCw,
  FiX
} from 'react-icons/fi';

interface Usuario {
  IdUsuarios: number;
  NombreUsuario: string;
  NivelUsuarioId: number;
  NivelUsuarioNombre: string;
  Estatus: number;
}

export default function UsuariosPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroNivel, setFiltroNivel] = useState('');
  const [filtroEstatus, setFiltroEstatus] = useState('');

  useEffect(() => {
    checkAuth();
    loadData();
  }, []);

  const checkAuth = () => {
    const token = getAccessToken();
    if (!token) {
      router.push('/login');
      return false;
    }
    return true;
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      if (!getAccessToken()) {
        throw new Error('No hay token válido');
      }

      console.log('📊 Cargando usuarios con JWT...');

      // Cargar usuarios usando apiFetch (automáticamente agrega el token)
      const usuariosResponse = await apiFetch(`${API_URL}/usuarios`);

      if (!usuariosResponse.ok) {
        if (usuariosResponse.status === 401) {
          clearTokens();
          router.push('/login');
          return;
        }
        throw new Error(`Error cargando usuarios: ${usuariosResponse.status}`);
      }

      const usuariosData = await usuariosResponse.json();
      setUsuarios(usuariosData || []);

      console.log('✅ Datos cargados exitosamente con JWT');

    } catch (err: any) {
      console.error('❌ Error cargando datos:', err);
      
      if (err.message.includes('No hay token')) {
        setError('Sesión expirada');
        setTimeout(() => {
          clearTokens();
          router.push('/login');
        }, 2000);
      } else {
        setError(err.message || 'Error al cargar datos');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getNivelColor = (nivelNombre: string) => {
    const colores: { [key: string]: string } = {
      // Roles principales con permisos completos
      'Admin': 'bg-purple-100 text-purple-800 border-purple-200',
      'Administrador Db': 'bg-purple-100 text-purple-800 border-purple-200',
      
      // Roles de coordinación/supervisión
      'Admin CCTV': 'bg-blue-100 text-blue-800 border-blue-200',
      'Supervisión CCTV': 'bg-blue-100 text-blue-800 border-blue-200',
      'Coordinador Sg': 'bg-blue-100 text-blue-800 border-blue-200',
      
      // Roles operativos
      'Monitorista CCTV': 'bg-green-100 text-green-800 border-green-200',
      'Operador': 'bg-green-100 text-green-800 border-green-200',
      
      // Roles solo lectura
      'Gerencia': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'Invitado': 'bg-gray-100 text-gray-800 border-gray-200',
      
      // Roles sin permisos definidos
      'Coordinador de Zona': 'bg-orange-100 text-orange-800 border-orange-200',
      'App': 'bg-cyan-100 text-cyan-800 border-cyan-200',
      'Jefe Cedis': 'bg-indigo-100 text-indigo-800 border-indigo-200',
    };
    return colores[nivelNombre] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  // Obtener niveles únicos de los usuarios para el filtro
  const nivelesUnicos = Array.from(new Set(usuarios.map(u => u.NivelUsuarioNombre))).sort();

  // Filtrar usuarios
  const usuariosFiltrados = usuarios.filter(usuario => {
    const matchesSearch = usuario.NombreUsuario.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         usuario.IdUsuarios.toString().includes(searchTerm);
    
    const matchesNivel = !filtroNivel || usuario.NivelUsuarioNombre === filtroNivel;
    const matchesEstatus = !filtroEstatus || 
                          (filtroEstatus === 'activo' && usuario.Estatus === 1) ||
                          (filtroEstatus === 'inactivo' && usuario.Estatus === 0);
    
    return matchesSearch && matchesNivel && matchesEstatus;
  });

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <Breadcrumbs items={[{ label: 'Usuarios' }]} />
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestión de Usuarios</h1>
                <p className="text-gray-600 mt-2">Cargando datos...</p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <TableSkeleton rows={10} columns={5} />
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Breadcrumbs */}
          <Breadcrumbs items={[{ label: 'Usuarios' }]} />
          
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Gestión de Usuarios</h1>
              <p className="text-gray-600 mt-2">
                {usuariosFiltrados.length} de {usuarios.length} usuarios registrados
              </p>
            </div>
            
            <div className="flex items-center space-x-3">
              {/* Botón de exportación */}
              <ExportButton
                data={usuariosFiltrados}
                filename="usuarios"
                columns={[
                  { key: 'IdUsuarios', label: 'ID' },
                  { key: 'NombreUsuario', label: 'Nombre' },
                  { key: 'NivelUsuarioId', label: 'Nivel ID' },
                  { key: 'Estatus', label: 'Estatus' }
                ]}
              />
              
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center"
              >
                <FiRefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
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

          {/* Estadísticas Rápidas */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Usuarios</p>
                  <p className="text-2xl font-bold text-gray-900">{usuarios.length}</p>
                </div>
                <FiUsers className="w-8 h-8 text-blue-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Activos</p>
                  <p className="text-2xl font-bold text-green-600">
                    {usuarios.filter(u => u.Estatus === 1).length}
                  </p>
                </div>
                <FiUserCheck className="w-8 h-8 text-green-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Administradores</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {usuarios.filter(u => u.NivelUsuarioNombre === 'Administrador').length}
                  </p>
                </div>
                <FiShield className="w-8 h-8 text-purple-500" />
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Inactivos</p>
                  <p className="text-2xl font-bold text-red-600">
                    {usuarios.filter(u => u.Estatus === 0).length}
                  </p>
                </div>
                <FiUserX className="w-8 h-8 text-red-500" />
              </div>
            </div>
          </div>

          {/* Filtros y Búsqueda */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Buscar usuarios..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 placeholder-gray-600 text-gray-900"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="relative">
                <FiFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <select
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none text-gray-900"
                  value={filtroNivel}
                  onChange={(e) => setFiltroNivel(e.target.value)}
                >
                  <option value="">Todos los niveles</option>
                  {nivelesUnicos.map(nivel => (
                    <option key={nivel} value={nivel}>
                      {nivel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  value={filtroEstatus}
                  onChange={(e) => setFiltroEstatus(e.target.value)}
                >
                  <option value="">Todos los estados</option>
                  <option value="activo">Activos</option>
                  <option value="inactivo">Inactivos</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setSearchTerm('');
                  setFiltroNivel('');
                  setFiltroEstatus('');
                }}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Limpiar Filtros
              </button>
            </div>
          </div>

          {/* Lista de Usuarios */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                Usuarios ({usuariosFiltrados.length})
              </h3>
            </div>

            {usuariosFiltrados.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nivel</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {usuariosFiltrados.map((usuario) => (
                      <tr key={usuario.IdUsuarios} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {usuario.IdUsuarios}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 font-semibold">
                              {usuario.NombreUsuario.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{usuario.NombreUsuario}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${getNivelColor(usuario.NivelUsuarioNombre)}`}>
                            {usuario.NivelUsuarioNombre}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${
                            usuario.Estatus === 1
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : 'bg-red-100 text-red-800 border-red-200'
                          }`}>
                            {usuario.Estatus === 1 ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <FiAlertCircle className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No se encontraron usuarios
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {usuarios.length === 0 
                    ? 'No hay usuarios registrados' 
                    : 'Intenta ajustar los filtros de búsqueda'
                  }
                </p>
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
