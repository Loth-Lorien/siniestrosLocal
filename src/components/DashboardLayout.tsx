'use client';

import { ReactNode, useState } from 'react';
import { SidebarProvider, useSidebar } from '../contexts/SidebarContext';
import Sidebar from './Sidebar';
import { useAuth } from '../contexts/AuthContext';
import { useYear } from '../contexts/YearContext';
import { FiCalendar, FiRefreshCw } from 'react-icons/fi';

interface DashboardLayoutProps {
  children: ReactNode;
}

function DashboardContent({ children }: DashboardLayoutProps) {
  const { isCollapsed } = useSidebar();
  const authContext = useAuth();
  const { user } = authContext || { user: null };
  const { selectedYear, setSelectedYear, availableYears, isLoadingYears, loadAvailableYears } = useYear();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshYears = async () => {
    setIsRefreshing(true);
    try {
      await loadAvailableYears();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Si no hay contexto de auth disponible, usar valores por defecto
  if (!authContext) {
    console.error('DashboardLayout: AuthContext no está disponible');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar />

      {/* Contenido Principal */}
      <div className={`transition-all duration-300 ${isCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* Header Superior */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              {/* Título */}
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">
                  Sistema de Gestión
                </h1>
              </div>
              
              {/* Acciones del Header */}
              <div className="flex items-center space-x-4">
                {/* Selector de Año */}
                <div className="flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-lg border border-blue-200">
                  <FiCalendar className="text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Año:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                    disabled={isLoadingYears || isRefreshing}
                    className="bg-transparent border-none text-blue-700 font-bold text-sm focus:outline-none focus:ring-0 cursor-pointer"
                  >
                    {availableYears.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleRefreshYears}
                    disabled={isRefreshing || isLoadingYears}
                    className="text-blue-600 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title="Recargar años disponibles"
                  >
                    <FiRefreshCw className={`text-sm ${isRefreshing ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {/* Fecha actual */}
                <div className="text-sm text-gray-600 hidden lg:block">
                  {new Date().toLocaleDateString('es-ES', {
                    month: 'long',
                    day: 'numeric'
                  })}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Contenido */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <SidebarProvider>
      <DashboardContent>{children}</DashboardContent>
    </SidebarProvider>
  );
}
