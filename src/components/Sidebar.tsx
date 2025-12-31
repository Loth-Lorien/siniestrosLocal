"use client";
import { FiHome, FiAlertTriangle, FiUsers, FiBarChart, FiBarChart2, FiMenu, FiX, FiFileText, FiLogOut, FiChevronDown } from 'react-icons/fi';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../contexts/AuthContext';
import { useSidebar } from '../contexts/SidebarContext';
import { useToast } from '../contexts/ToastContext';
import Link from 'next/link';
import { useState } from 'react';
import ConfirmModal from './ConfirmModal';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { isCollapsed, toggleSidebar } = useSidebar();
  const { showToast } = useToast();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    logout();
    showToast('info', '👋 Sesión cerrada correctamente');
    router.push('/login');
    setShowUserMenu(false);
  };

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: FiHome, description: 'Vista general y estadísticas' },
    { name: 'Siniestros', href: '/siniestros', icon: FiAlertTriangle, description: 'Gestión de siniestros' },
    { name: 'Estadísticas', href: '/estadisticas', icon: FiBarChart, description: 'Análisis y reportes' },
    { name: 'Reportes', href: '/reportes', icon: FiFileText, description: 'Informes detallados' },
    { name: 'Power BI', href: '/powerbi', icon: FiBarChart2, description: 'Panel de Power BI' },
    { name: 'Sucursales', href: '/sucursales', icon: FiUsers, description: 'Gestión de sucursales' },
  ];

  return (
    <>
    <aside
      className={`fixed top-0 left-0 h-screen z-40 transition-all duration-300 bg-white shadow-lg border-r border-gray-200 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="flex flex-col h-full">
        {/* Header con Logo y Botón Hamburguesa */}
        <div className={`flex items-center h-16 border-b border-gray-200 bg-blue-300 ${
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}>
          {!isCollapsed && (
            <div className="flex items-center">
              <img src="/iconoIS.png" alt="icono IS" className="w-10 h-10 object-contain" />
              <div className="ml-2">
                <h1 className="text-xl font-bold text-orange-500">Siniestros</h1>
                <p className="text-xs text-[#0d5b8a]">Sistema de Gestión</p>
              </div>
            </div>
          )}
          {isCollapsed && (
            <img src="/iconoIS.png" alt="icono IS" className="w-8 h-8 object-contain" />
          )}
          <button
            onClick={toggleSidebar}
            className={`p-2 rounded-lg hover:bg-blue-200 transition-colors ${
              isCollapsed ? 'absolute top-3 right-2' : ''
            }`}
            aria-label="Toggle sidebar"
            title={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          >
            {isCollapsed ? (
              <FiMenu className="h-5 w-5 text-gray-700" />
            ) : (
              <FiX className="h-5 w-5 text-gray-700" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 mt-4 px-2 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center w-full px-3 py-3 mb-1 rounded-lg transition-all group ${
                  isCollapsed ? 'justify-center' : ''
                } ${
                  isActive 
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700' 
                    : 'text-gray-700 hover:bg-orange-50 hover:text-orange-600'
                }`}
                title={isCollapsed ? item.name : ''}
              >
                <Icon className={`w-5 h-5 flex-shrink-0 ${
                  isActive ? 'text-orange-600' : 'text-orange-500 group-hover:text-orange-600'
                }`} />
                {!isCollapsed && (
                  <div className="ml-3">
                    <div className={`font-medium text-sm ${
                      isActive ? 'text-blue-700' : 'text-blue-600'
                    }`}>
                      {item.name}
                    </div>
                    <div className="text-xs text-gray-500">{item.description}</div>
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Info at Bottom with Dropdown Menu */}
        {user && (
          <div className={`border-t border-gray-200 ${isCollapsed ? 'p-2' : 'p-4'} bg-white`}>
            {!isCollapsed ? (
              <div className="space-y-3">
                {/* User Menu Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="w-full flex items-center justify-between px-2 py-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <div className="flex items-center overflow-hidden flex-1">
                      <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md flex-shrink-0">
                        <span className="text-white font-semibold text-sm">
                          {user.nombre?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                      <div className="ml-3 overflow-hidden flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{user.nombre}</p>
                        <p className="text-xs text-gray-500 truncate">{user.rol}</p>
                      </div>
                    </div>
                    <FiChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown Menu */}
                  {showUserMenu && (
                    <>
                      {/* Backdrop */}
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowUserMenu(false)}
                      />
                      
                      {/* Menu */}
                      <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 animate-scale-in">
                        <button
                          onClick={() => {
                            setShowLogoutConfirm(true);
                            setShowUserMenu(false);
                          }}
                          className="w-full flex items-center px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors group"
                        >
                          <FiLogOut className="w-4 h-4 mr-2 group-hover:translate-x-0.5 transition-transform" />
                          <span className="font-medium">Cerrar Sesión</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {/* User Avatar with Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="w-full"
                    title={user.nombre}
                  >
                    <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md mx-auto hover:ring-2 hover:ring-blue-300 transition-all">
                      <span className="text-white font-semibold text-sm">
                        {user.nombre?.charAt(0).toUpperCase() || 'U'}
                      </span>
                    </div>
                  </button>

                  {/* Dropdown Menu Collapsed */}
                  {showUserMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowUserMenu(false)}
                      />
                      
                      <div className="absolute bottom-full left-12 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-50 animate-scale-in min-w-[200px]">
                        <div className="px-3 py-2 border-b border-gray-200">
                          <p className="text-sm font-medium text-gray-900">{user.nombre}</p>
                          <p className="text-xs text-gray-500">{user.rol}</p>
                        </div>
                        <button
                          onClick={() => {
                            setShowLogoutConfirm(true);
                            setShowUserMenu(false);
                          }}
                          className="w-full flex items-center px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-lg transition-colors group"
                        >
                          <FiLogOut className="w-4 h-4 mr-2" />
                          <span className="font-medium">Cerrar Sesión</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
    
    {/* Confirm Logout Modal */}
    <ConfirmModal
      isOpen={showLogoutConfirm}
      title="¿Cerrar sesión?"
      message="¿Está seguro que desea salir de la aplicación?"
      confirmText="Sí, cerrar sesión"
      cancelText="Cancelar"
      type="warning"
      onConfirm={handleLogout}
      onCancel={() => setShowLogoutConfirm(false)}
    />
  </>
  );
}
