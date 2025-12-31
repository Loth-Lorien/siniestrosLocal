/**
 * BoletinGenerator - Módulo de generación de boletines
 * Versión 2.0 - Reconstruido desde cero
 * 
 * Workflow optimizado:
 * 1. Descripción (obligatoria para todos)
 * 2. Foto (obligatoria excepto Extorsión)
 * 3. Formato de salida (PDF/PNG)
 * 4. Generación y descarga automática
 */

"use client";

import { useState, useEffect } from "react";
import { FiX, FiUpload, FiFileText, FiImage, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import { useToast } from "@/contexts/ToastContext";

interface BoletinGeneratorProps {
  idSiniestro: number;
  tipoSiniestro?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BoletinGenerator({
  idSiniestro,
  tipoSiniestro = "",
  onClose,
  onSuccess,
}: BoletinGeneratorProps) {
  const { showToast } = useToast();
  
  // Estados principales
  const [descripcion, setDescripcion] = useState("");
  const [fotoSeleccionada, setFotoSeleccionada] = useState<File | null>(null);
  const [fotoSubida, setFotoSubida] = useState(false);
  const [boletinExistente, setBoletinExistente] = useState<string | null>(null);
  const [rutaFotoExistente, setRutaFotoExistente] = useState<string | null>(null);
  
  // Datos completos del boletín para vista previa
  const [datosBoletín, setDatosBoletín] = useState<any>(null);
  
  // Estados de carga y mensajes
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  // Determinar si el tipo requiere foto (todos excepto Extorsión)
  const requiereFoto = tipoSiniestro.toLowerCase() !== "extorsión" && tipoSiniestro.toLowerCase() !== "extorsion";

  // Cargar información existente del boletín al abrir el modal
  useEffect(() => {
    const cargarBoletinExistente = async () => {
      try {
        setCargandoDatos(true);
        const headers = getAuthHeaders();
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

        const response = await fetch(
          `${apiUrl}/siniestros/${idSiniestro}/boletin`,
          {
            method: 'GET',
            headers,
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data.estatus && data.boletin) {
            // Cargar descripción existente
            if (data.boletin.boletin) {
              setDescripcion(data.boletin.boletin);
              setBoletinExistente(data.boletin.boletin);
            }
            
            // Verificar si hay foto existente
            if (data.boletin.rutaFoto) {
              setRutaFotoExistente(data.boletin.rutaFoto);
              setFotoSubida(true); // Marcar como subida porque ya existe
            }
            
            // Guardar datos completos del boletín para mostrar en la vista previa
            setDatosBoletín({
              zona: data.boletin.zona,
              uden: data.boletin.uden,
              sucursal: data.boletin.sucursal,
              fecha: data.boletin.fecha,
              hora: data.boletin.hora,
              tipoSiniestro: data.boletin.tipoSiniestro,
            });
            
            console.log('✅ Boletín existente cargado:', data.boletin);
          } else {
            console.log('ℹ️ No hay boletín existente para este siniestro');
          }
        }
      } catch (err) {
        console.error('⚠️ Error cargando boletín existente:', err);
        // No mostramos error al usuario, solo registramos en consola
      } finally {
        setCargandoDatos(false);
      }
    };

    cargarBoletinExistente();
  }, [idSiniestro]);

  // Obtener credenciales de autenticación
  const getAuthHeaders = () => {
    const authData = localStorage.getItem('auth_credentials');
    if (!authData) {
      throw new Error('No hay credenciales de autenticación');
    }

    try {
      const { username, password } = JSON.parse(authData);
      const basicAuth = btoa(`${username}:${password}`);
      return {
        'Authorization': `Basic ${basicAuth}`
      };
    } catch (err) {
      throw new Error('Error procesando credenciales');
    }
  };

  // Manejar selección de archivo
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo de archivo
    if (!file.type.startsWith('image/')) {
      setError('Por favor selecciona un archivo de imagen válido');
      return;
    }

    // Validar tamaño (máximo 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setError('La imagen no debe superar los 10MB');
      return;
    }

    setFotoSeleccionada(file);
    setFotoSubida(false);
    setError(null);
    setMensaje(`Imagen seleccionada: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
  };

  // Subir foto al servidor
  const handleSubirFoto = async () => {
    if (!fotoSeleccionada) {
      showToast('error', 'Por favor selecciona una imagen primero');
      return;
    }

    try {
      setSubiendoFoto(true);
      setError(null);

      const formData = new FormData();
      formData.append('file', fotoSeleccionada);

      const headers = getAuthHeaders();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

      const response = await fetch(
        `${apiUrl}/siniestros/${idSiniestro}/foto/subir`,
        {
          method: 'POST',
          headers,
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Error al subir la foto');
      }

      const result = await response.json();
      console.log('✅ Foto subida:', result);

      setFotoSubida(true);
      showToast('success', '✅ Foto subida correctamente');

    } catch (err) {
      console.error('❌ Error subiendo foto:', err);
      const errorMsg = err instanceof Error ? err.message : 'Error al subir la foto';
      showToast('error', errorMsg);
      setFotoSubida(false);
    } finally {
      setSubiendoFoto(false);
    }
  };

  // Guardar información del boletín (descripción + foto) SIN generar archivo
  const handleGuardarInformacion = async () => {
    // Validaciones
    if (!descripcion.trim()) {
      showToast('error', 'Por favor ingresa una descripción para el boletín');
      return;
    }

    // La foto es opcional - solo advertimos si falta pero no bloqueamos
    if (requiereFoto && !fotoSubida && !rutaFotoExistente) {
      console.warn('⚠️ No hay foto cargada para este boletín');
    }

    try {
      setGenerando(true);
      setError(null);

      const headers = getAuthHeaders();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

      // Guardar descripción del boletín en la base de datos
      console.log('📝 Guardando descripción del boletín...');
      const descripcionEncoded = encodeURIComponent(descripcion.trim());
      
      const saveResponse = await fetch(
        `${apiUrl}/siniestros/${idSiniestro}/boletin?boletin=${descripcionEncoded}`,
        {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json'
          },
        }
      );

      if (!saveResponse.ok) {
        const errorData = await saveResponse.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Error al guardar la descripción');
      }

      console.log('✅ Información guardada en la base de datos');
      showToast('success', '✅ Información del boletín guardada exitosamente');

      // Actualizar estado para reflejar que ahora hay un boletín existente
      setBoletinExistente(descripcion.trim());

      // NO cerrar el modal - permitir que el usuario genere el boletín si lo desea
      // o que cierre manualmente

    } catch (err) {
      console.error('❌ Error guardando información:', err);
      const errorMsg = err instanceof Error ? err.message : 'Error al guardar la información';
      showToast('error', errorMsg);
    } finally {
      setGenerando(false);
    }
  };

  // Generar y descargar boletín (requiere que la información esté guardada)
  const handleGenerarBoletin = async () => {
    // Validaciones
    if (!descripcion.trim()) {
      showToast('error', 'Por favor ingresa una descripción para el boletín');
      return;
    }

    // La foto es opcional - solo advertimos si falta pero permitimos generar
    if (requiereFoto && !fotoSubida && !rutaFotoExistente) {
      console.warn('⚠️ Generando boletín sin foto');
    }

    try {
      setGenerando(true);
      setError(null);

      const headers = getAuthHeaders();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

      // Paso 1: Guardar descripción del boletín primero (por si hay cambios)
      console.log('📝 Guardando descripción del boletín antes de generar...');
      const descripcionEncoded = encodeURIComponent(descripcion.trim());
      
      const saveResponse = await fetch(
        `${apiUrl}/siniestros/${idSiniestro}/boletin?boletin=${descripcionEncoded}`,
        {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json'
          },
        }
      );

      if (!saveResponse.ok) {
        const errorData = await saveResponse.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Error al guardar la descripción');
      }

      console.log('✅ Descripción guardada');

      // Paso 2: Generar y descargar archivo PNG (NUEVO ENDPOINT ROBUSTO)
      console.log('🎨 Generando boletín en formato PNG...');

      const endpoint = `${apiUrl}/boletines/${idSiniestro}/generar`;
      console.log('🔗 Endpoint:', endpoint);

      const generateResponse = await fetch(endpoint, {
        method: 'GET',
        headers,
      });

      console.log('📊 Response status:', generateResponse.status);

      if (!generateResponse.ok) {
        const responseText = await generateResponse.text();
        console.error('❌ Response completa:', responseText);
        let errorData: any = {};
        try {
          errorData = JSON.parse(responseText);
        } catch (e) {
          console.error('❌ No se pudo parsear como JSON');
        }
        console.error('❌ Error del servidor:', errorData);
        throw new Error(errorData.detail || responseText || 'Error al generar el boletín');
      }

      // Paso 3: Descargar archivo con el nombre correcto
      console.log('💾 Descargando archivo PNG...');
      const blob = await generateResponse.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Nombre del archivo: boletin-{idSiniestro}.png
      link.download = `boletin-${idSiniestro}.png`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log(`✅ Boletín generado y descargado como: boletin-${idSiniestro}.png`);
      showToast('success', `✅ Boletín descargado como: boletin-${idSiniestro}.png`);

      // Cerrar modal después de 1.5 segundos
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);

    } catch (err) {
      console.error('❌ Error generando boletín:', err);
      const errorMsg = err instanceof Error ? err.message : 'Error al generar el boletín';
      showToast('error', errorMsg);
    } finally {
      setGenerando(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Fixed */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {boletinExistente ? 'Editar Boletín' : 'Generar Boletín'}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Siniestro #{idSiniestro} - {tipoSiniestro}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={generando || subiendoFoto}
            className="text-gray-400 hover:text-gray-600 transition disabled:opacity-50"
            title="Cerrar"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Indicador de carga de datos existentes */}
          {cargandoDatos && (
            <div className="flex items-center justify-center p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>
              <p className="text-sm text-blue-800">Cargando información existente...</p>
            </div>
          )}

          {/* Indicador de boletín existente */}
          {!cargandoDatos && boletinExistente && (
            <div className="flex items-start space-x-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <FiAlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-800">Editando boletín existente</p>
                <p className="text-xs text-yellow-700 mt-1">La información mostrada ya estaba guardada. Puedes modificarla y guardar los cambios.</p>
              </div>
            </div>
          )}

          {/* Mensajes de error */}
          {error && (
            <div className="flex items-start space-x-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <FiAlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {/* Mensajes de éxito */}
          {mensaje && !error && (
            <div className="flex items-start space-x-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <FiCheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-green-800">{mensaje}</p>
            </div>
          )}

          {/* Información del Boletín - Vista previa de datos */}
          {!cargandoDatos && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-5">
              <div className="flex items-center space-x-2 mb-4">
                <FiFileText className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                  Información del Boletín
                </h3>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {/* Columna 1 */}
                <div className="space-y-3">
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Tipo de Siniestro</p>
                    <p className="text-sm font-bold text-gray-900">{tipoSiniestro || 'N/A'}</p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Sucursal</p>
                    <p className="text-sm font-medium text-gray-900">
                      {datosBoletín ? (
                        <>
                          <span className="font-bold">{datosBoletín.sucursal || 'N/A'}</span>
                          {datosBoletín.uden && (
                            <span className="text-gray-500 text-xs ml-1">
                              (UDEN: {datosBoletín.uden})
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-gray-400 italic">Se cargará al guardar</span>
                      )}
                    </p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Zona</p>
                    <p className="text-sm font-medium text-gray-900">
                      {datosBoletín ? (
                        datosBoletín.zona || 'N/A'
                      ) : (
                        <span className="text-gray-400 italic">Se cargará al guardar</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Columna 2 */}
                <div className="space-y-3">
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Fecha</p>
                    <p className="text-sm font-medium text-gray-900">
                      {datosBoletín ? (
                        datosBoletín.fecha || 'N/A'
                      ) : (
                        <span className="text-gray-400 italic">Se cargará al guardar</span>
                      )}
                    </p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Hora</p>
                    <p className="text-sm font-medium text-gray-900">
                      {datosBoletín ? (
                        datosBoletín.hora || 'N/A'
                      ) : (
                        <span className="text-gray-400 italic">Se cargará al guardar</span>
                      )}
                    </p>
                  </div>
                  
                  <div className="bg-white rounded-lg p-3 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">ID Siniestro</p>
                    <p className="text-sm font-bold text-blue-600">#{idSiniestro}</p>
                  </div>
                </div>
              </div>
              
              <div className="mt-3 pt-3 border-t border-blue-200">
                <p className="text-xs text-gray-600 italic">
                  ℹ️ Esta información se incluirá automáticamente en el boletín generado
                </p>
              </div>
            </div>
          )}

          {/* 1. Descripción del Boletín */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              1. Descripción del Boletín <span className="text-red-500">*</span>
            </label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              rows={5}
              placeholder="Ingresa una descripción detallada del siniestro que aparecerá en el boletín..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 resize-none placeholder-gray-400"
              disabled={generando || subiendoFoto}
            />
            <p className="text-xs text-gray-500 mt-1">
              Esta información será visible en el documento generado
            </p>
          </div>

          {/* 2. Cargar Foto (condicional) */}
          {requiereFoto && (
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                2. Foto del Siniestro <span className="text-gray-400 text-xs font-normal">(Opcional)</span>
              </label>
              
              {/* Mostrar foto existente si la hay */}
              {rutaFotoExistente && !fotoSeleccionada && (
                <div className="mb-3 p-4 bg-blue-50 border border-blue-200 rounded-lg overflow-hidden">
                  <div className="flex items-center space-x-2 mb-3">
                    <FiCheckCircle className="w-4 h-4 text-blue-600" />
                    <span className="text-sm text-blue-800 font-medium">
                      Ya existe una foto guardada para este boletín
                    </span>
                  </div>
                  
                  {/* Vista previa de la imagen existente */}
                  <div className="mt-3 w-full">
                    <div className="relative w-full flex justify-center bg-gray-100 rounded-lg p-2">
                      <img 
                        src={`http://localhost:8000/${rutaFotoExistente}`}
                        alt="Foto del siniestro"
                        className="max-w-full h-auto rounded-lg shadow-md border border-gray-300 object-contain"
                        style={{ maxHeight: '250px', display: 'block' }}
                        onError={(e) => {
                          // Si falla la carga, mostrar mensaje
                          e.currentTarget.style.display = 'none';
                          const parent = e.currentTarget.parentElement;
                          if (parent) {
                            parent.innerHTML = '<div class="text-sm text-red-600 p-4 bg-red-50 rounded">⚠️ No se pudo cargar la imagen</div>';
                          }
                        }}
                      />
                    </div>
                  </div>
                  
                  <p className="text-xs text-gray-500 mt-3 text-center">
                    Puedes reemplazarla seleccionando una nueva imagen abajo
                  </p>
                </div>
              )}

              {/* Selector de archivo */}
              <div className="space-y-3">
                <label className="flex items-center justify-center w-full px-4 py-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
                  <div className="flex flex-col items-center space-y-2">
                    <FiUpload className="w-8 h-8 text-gray-400" />
                    <span className="text-sm font-medium text-gray-700">
                      {fotoSeleccionada ? fotoSeleccionada.name : 'Haz clic para seleccionar una imagen'}
                    </span>
                    <span className="text-xs text-gray-500">
                      PNG, JPG, JPEG - Máximo 10MB
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={generando || subiendoFoto}
                  />
                </label>

                {/* Botón de subir foto */}
                {fotoSeleccionada && !fotoSubida && (
                  <button
                    onClick={handleSubirFoto}
                    disabled={subiendoFoto || generando}
                    className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 transition"
                  >
                    {subiendoFoto ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Subiendo...</span>
                      </>
                    ) : (
                      <>
                        <FiUpload className="w-4 h-4" />
                        <span>Subir Foto {rutaFotoExistente ? '(Reemplazar)' : ''}</span>
                      </>
                    )}
                  </button>
                )}

                {/* Indicador de foto subida */}
                {fotoSubida && fotoSeleccionada && (
                  <div className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <FiCheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-sm text-green-800 font-medium">
                      Foto subida correctamente
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer - Fixed */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 flex-shrink-0">
          <div className="space-y-4">
            {/* Descripción de los botones */}
            <div className="flex items-start space-x-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-blue-600 mt-0.5">💡</div>
              <div className="flex-1 text-xs text-blue-800">
                <p className="font-semibold mb-1">Opciones disponibles:</p>
                <ul className="space-y-1 ml-2">
                  <li><span className="font-semibold">Guardar Información:</span> Guarda la descripción y foto en la base de datos sin generar el archivo</li>
                  <li><span className="font-semibold">Generar Boletín:</span> Guarda la información y genera el archivo PNG para descargar (boletin-{idSiniestro}.png)</li>
                </ul>
              </div>
            </div>
            
            {/* Botones de acción */}
            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={onClose}
                disabled={generando || subiendoFoto}
                className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Cancelar
              </button>
              
              <button
                onClick={handleGuardarInformacion}
                disabled={generando || subiendoFoto || !descripcion.trim()}
                className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition"
                title="Guardar información en la base de datos sin generar archivo"
              >
                {generando ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <FiCheckCircle className="w-4 h-4" />
                    <span>Guardar Información</span>
                  </>
                )}
              </button>
              
              <button
                onClick={handleGenerarBoletin}
                disabled={generando || subiendoFoto || !descripcion.trim()}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition"
                title={`Guardar y generar archivo PNG (boletin-${idSiniestro}.png)`}
              >
                {generando ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Generando...</span>
                  </>
                ) : (
                  <>
                    <FiImage className="w-4 h-4" />
                    <span>Generar Boletín</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
