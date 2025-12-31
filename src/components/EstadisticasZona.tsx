'use client';

import { useState } from 'react';
import { FiMapPin, FiTrendingUp, FiTrendingDown, FiChevronDown, FiChevronUp } from 'react-icons/fi';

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

interface EstadisticasZonaProps {
  estadisticas: EstadisticasZona[];
}

export default function EstadisticasZona({ estadisticas }: EstadisticasZonaProps) {
  const [zonasExpandidas, setZonasExpandidas] = useState<Set<string>>(new Set());

  const toggleZona = (zona: string) => {
    const nuevasExpandidas = new Set(zonasExpandidas);
    if (nuevasExpandidas.has(zona)) {
      nuevasExpandidas.delete(zona);
    } else {
      nuevasExpandidas.add(zona);
    }
    setZonasExpandidas(nuevasExpandidas);
  };

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const calcularPorcentajeRecuperacion = (perdida: number, recuperado: number) => {
    if (perdida === 0) return 0;
    return ((recuperado / (perdida + recuperado)) * 100).toFixed(1);
  };

  // Colores para diferentes tipos de siniestro
  const getColorForTipo = (index: number) => {
    const colores = [
      'bg-red-100 text-red-700 border-red-200',
      'bg-orange-100 text-orange-700 border-orange-200',
      'bg-yellow-100 text-yellow-700 border-yellow-200',
      'bg-green-100 text-green-700 border-green-200',
      'bg-blue-100 text-blue-700 border-blue-200',
      'bg-purple-100 text-purple-700 border-purple-200',
    ];
    return colores[index % colores.length];
  };

  if (!estadisticas || estadisticas.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-4">
          <FiMapPin className="text-2xl text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-800">Distribución por Zona</h3>
        </div>
        <p className="text-gray-500 text-center py-8">No hay datos disponibles</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <FiMapPin className="text-2xl text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-800">Distribución por Zona</h3>
      </div>

      <div className="space-y-4">
        {estadisticas.map((zona, index) => {
          const isExpanded = zonasExpandidas.has(zona.zona);
          const porcentajeRecuperacion = calcularPorcentajeRecuperacion(
            zona.monto_total_perdida,
            zona.monto_total_recuperado
          );

          return (
            <div
              key={zona.zona}
              className="border border-gray-200 rounded-lg overflow-hidden hover:border-blue-300 transition-all"
            >
              {/* Cabecera de la zona - siempre visible */}
              <div
                onClick={() => toggleZona(zona.zona)}
                className="bg-gradient-to-r from-blue-50 to-white p-4 cursor-pointer hover:from-blue-100 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-semibold">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-gray-800">{zona.zona}</h4>
                      <p className="text-sm text-gray-600">
                        {zona.total_sucursales} sucursales • {zona.total_siniestros} siniestros
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Pérdida Total</p>
                      <p className="text-lg font-bold text-red-600">
                        {formatMoney(zona.monto_total_perdida)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Recuperado</p>
                      <p className="text-lg font-bold text-green-600">
                        {formatMoney(zona.monto_total_recuperado)}
                      </p>
                    </div>
                    {isExpanded ? (
                      <FiChevronUp className="text-xl text-gray-400" />
                    ) : (
                      <FiChevronDown className="text-xl text-gray-400" />
                    )}
                  </div>
                </div>

                {/* Barra de progreso de recuperación */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Recuperación: {porcentajeRecuperacion}%</span>
                    <span>
                      {zona.siniestros_frustrados} frustrados • {zona.siniestros_consumados} consumados
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-500 h-2 rounded-full transition-all"
                      style={{ width: `${porcentajeRecuperacion}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Detalles expandibles - solo visible cuando está expandido */}
              {isExpanded && (
                <div className="bg-white p-4 border-t border-gray-200">
                  <h5 className="text-sm font-semibold text-gray-700 mb-3">
                    Tipos de Siniestro en esta Zona
                  </h5>

                  {zona.tipos_siniestro.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">
                      No hay tipos de siniestro registrados
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {zona.tipos_siniestro.map((tipo, tipoIndex) => (
                        <div
                          key={tipo.tipo_siniestro}
                          className={`border rounded-lg p-3 ${getColorForTipo(tipoIndex)}`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h6 className="font-semibold text-sm">{tipo.tipo_siniestro}</h6>
                            <span className="bg-white bg-opacity-70 px-2 py-1 rounded-full text-xs font-bold">
                              {tipo.cantidad}
                            </span>
                          </div>

                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="flex items-center gap-1">
                                <FiTrendingDown className="text-sm" />
                                Pérdida:
                              </span>
                              <span className="font-semibold">{formatMoney(tipo.monto_perdida)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="flex items-center gap-1">
                                <FiTrendingUp className="text-sm" />
                                Recuperado:
                              </span>
                              <span className="font-semibold">{formatMoney(tipo.monto_recuperado)}</span>
                            </div>

                            {/* Barra de recuperación por tipo */}
                            <div className="mt-2">
                              <div className="w-full bg-white bg-opacity-50 rounded-full h-1.5">
                                <div
                                  className="bg-current h-1.5 rounded-full"
                                  style={{
                                    width: `${calcularPorcentajeRecuperacion(
                                      tipo.monto_perdida,
                                      tipo.monto_recuperado
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Resumen de la zona expandida */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                      <div>
                        <p className="text-xs text-gray-500">Sucursales</p>
                        <p className="text-2xl font-bold text-gray-800">{zona.total_sucursales}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Total Siniestros</p>
                        <p className="text-2xl font-bold text-blue-600">{zona.total_siniestros}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Frustrados</p>
                        <p className="text-2xl font-bold text-yellow-600">{zona.siniestros_frustrados}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Consumados</p>
                        <p className="text-2xl font-bold text-red-600">{zona.siniestros_consumados}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
