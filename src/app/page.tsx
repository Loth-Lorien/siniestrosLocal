'use client';

import Link from 'next/link';
import { FiShield, FiLock, FiDatabase, FiActivity } from 'react-icons/fi';

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-purple-900 flex items-center justify-center px-4">
      <div className="max-w-4xl w-full text-center">
        {/* Logo e Ícono Principal */}
        <div className="mb-8 flex justify-center">
          <div className="p-6 bg-white/10 backdrop-blur-lg rounded-full shadow-2xl border border-white/20">
            <FiShield className="w-24 h-24 text-white" />
          </div>
        </div>

        {/* Título Principal */}
        <h1 className="text-6xl md:text-7xl font-bold text-white mb-4 tracking-tight">
          SCISP
        </h1>
        
        <p className="text-2xl md:text-3xl text-blue-200 mb-8 font-light">
          Sistema Central de Información de Seguridad Patrimonial
        </p>

        {/* Descripción */}
        <p className="text-lg text-blue-100 mb-12 max-w-2xl mx-auto leading-relaxed">
          Bienvenido al sistema de gestión integral para el control y administración 
          de seguridad, siniestros y eventos patrimoniales.
        </p>

        {/* Botón Principal */}
        <Link
          href="/login"
          className="inline-flex items-center space-x-3 px-8 py-4 bg-white text-blue-900 rounded-xl hover:bg-blue-50 transition-all duration-300 shadow-2xl hover:shadow-xl transform hover:scale-105 font-semibold text-lg"
        >
          <FiLock className="w-6 h-6" />
          <span>Acceder al Sistema</span>
        </Link>

        {/* Features Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
          <div className="p-6 bg-white/10 backdrop-blur-lg rounded-xl border border-white/20">
            <FiActivity className="w-8 h-8 text-blue-300 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Gestión Integral</h3>
            <p className="text-blue-200 text-sm">Control completo de eventos y siniestros</p>
          </div>
          
          <div className="p-6 bg-white/10 backdrop-blur-lg rounded-xl border border-white/20">
            <FiShield className="w-8 h-8 text-blue-300 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Seguridad Avanzada</h3>
            <p className="text-blue-200 text-sm">Protección y monitoreo constante</p>
          </div>
          
          <div className="p-6 bg-white/10 backdrop-blur-lg rounded-xl border border-white/20">
            <FiDatabase className="w-8 h-8 text-blue-300 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Datos Protegidos</h3>
            <p className="text-blue-200 text-sm">Información cifrada y respaldada</p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-16 text-blue-300 text-sm">
          <p>© 2026 SCISP - Todos los derechos reservados</p>
        </div>
      </div>
    </div>
  );
}
