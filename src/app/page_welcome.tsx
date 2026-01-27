'use client';

import Link from 'next/link';
import { FiActivity, FiArrowRight, FiShield, FiLock } from 'react-icons/fi';

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-indigo-900 to-purple-900 flex items-center justify-center px-4">
      <div className="max-w-4xl w-full">
        {/* Logo y Título Principal */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center p-4 bg-white/10 rounded-2xl backdrop-blur-sm mb-6 shadow-2xl">
            <FiShield className="w-20 h-20 text-white" />
          </div>
          
          <h1 className="text-6xl md:text-7xl font-bold text-white mb-4 tracking-tight">
            SCISP
          </h1>
          
          <div className="h-1 w-32 bg-gradient-to-r from-blue-400 to-purple-400 mx-auto mb-6 rounded-full"></div>
          
          <h2 className="text-2xl md:text-3xl font-semibold text-blue-200 mb-3">
            Sistema Central de Información
          </h2>
          
          <p className="text-xl md:text-2xl text-blue-300 font-light">
            Seguridad Patrimonial
          </p>
        </div>

        {/* Tarjeta Principal */}
        <div className="bg-white/10 backdrop-blur-md rounded-3xl shadow-2xl p-8 md:p-12 border border-white/20">
          <div className="text-center mb-8">
            <p className="text-lg md:text-xl text-white/90 mb-6 leading-relaxed">
              Plataforma integral para la gestión de seguridad, control de inventarios 
              y administración de eventos de seguridad patrimonial.
            </p>
          </div>

          {/* Características */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="text-center p-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500/20 rounded-full mb-3">
                <FiActivity className="w-8 h-8 text-blue-300" />
              </div>
              <h3 className="text-white font-semibold mb-2">Gestión Integral</h3>
              <p className="text-blue-200 text-sm">Múltiples módulos especializados</p>
            </div>

            <div className="text-center p-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-500/20 rounded-full mb-3">
                <FiShield className="w-8 h-8 text-purple-300" />
              </div>
              <h3 className="text-white font-semibold mb-2">Seguridad Avanzada</h3>
              <p className="text-blue-200 text-sm">Autenticación y control de acceso</p>
            </div>

            <div className="text-center p-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-500/20 rounded-full mb-3">
                <FiLock className="w-8 h-8 text-indigo-300" />
              </div>
              <h3 className="text-white font-semibold mb-2">Datos Protegidos</h3>
              <p className="text-blue-200 text-sm">Información cifrada y respaldada</p>
            </div>
          </div>

          {/* Botón de Acceso */}
          <div className="text-center">
            <Link
              href="/login"
              className="inline-flex items-center space-x-3 px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white text-lg font-semibold rounded-full shadow-2xl transform transition-all duration-300 hover:scale-105 hover:shadow-blue-500/50"
            >
              <FiLock className="w-6 h-6" />
              <span>Acceder al Sistema</span>
              <FiArrowRight className="w-6 h-6" />
            </Link>

            <p className="mt-6 text-blue-200 text-sm">
              Inicie sesión con sus credenciales corporativas
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-blue-300/60 text-sm">
            © 2026 SCISP - Sistema Central de Información de Seguridad Patrimonial
          </p>
        </div>
      </div>
    </div>
  );
}
