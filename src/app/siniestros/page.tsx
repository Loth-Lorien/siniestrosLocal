'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import DashboardLayout from '../../components/DashboardLayout';
import BoletinGenerator from '../../components/BoletinGenerator';
import Breadcrumbs from '../../components/Breadcrumbs';
import LoadingButton from '../../components/LoadingButton';
import ConfirmModal from '../../components/ConfirmModal';
import TableSkeleton from '../../components/TableSkeleton';
import ExportButton from '../../components/ExportButton';
import { useToast } from '../../contexts/ToastContext';
import { useYear } from '../../contexts/YearContext';
import { API_URL } from '../../config/api';
import { calcularMontoPerdidasReales } from '../../utils/perdidas';
import { hasValidAuth, getAuthHeader } from '../../utils/auth';
import { 
  FiPlus,
  FiEdit3,
  FiTrash2,
  FiEye,
  FiRefreshCw,
  FiFilter,
  FiSearch,
  FiCalendar,
  FiMapPin,
  FiUser,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiX,
  FiFileText,
  FiUpload,
  FiEdit,
  FiExternalLink
} from 'react-icons/fi';

interface Siniestro {
  IdSiniestro: number;
  IdCentro: string;
  Fecha: string;
  Hora?: string;
  TipoSiniestro: string;
  IdTipoCuenta: number;
  Frustrado: boolean;
  Contemplar: boolean;
  Finalizado?: boolean;
  Sucursal: string;
  Usuario: string;
  MontoTotal: number;
  MontoRecuperado: number;
  CantidadDetalles: number;
  CantidadImplicados: number;
  EnlaceGoogleDrive?: string;
}

interface TipoSiniestro {
  idTipoSiniestro: number;
  Cuenta: string;
}

interface Sucursal {
  IdCentro: string;
  Sucursales: string;
  idZona: number;
  idEstado: number;
}

interface Zona {
  idZona: number;
  zona: string;
}

interface TipoPerdida {
  idTipoPerdida: number;
  TipoPerdida: string;
}

interface RangoEdad {
  idRangoEdad: number;
  RangoEdad: string;
}

interface Sexo {
  idSexo: string;
  Sexo: string;
}

interface Perdida {
  idDetalle?: number;  // ✅ Opcional para actualizaciones
  idTipoPerdida: number;
  monto: number | string;  // Permitir string temporalmente mientras se escribe
  recuperado: boolean;
  detalle: string;
}

interface Implicado {
  idImplicado?: number;  // ✅ Opcional para actualizaciones
  idSexo: string;
  idRangoEdad: number;
  detalle: string;
}

interface NuevoSiniestro {
  idCentro: string;
  fecha: string;
  hora?: string;
  idTipoCuenta: number;
  frustrado: boolean;
  finalizado?: boolean;
  detalle?: string;
  idRealizo: number;
  perdidas: Perdida[];
  implicados: Implicado[];
  enlaceGoogleDrive?: string;
  boletin?: {
    boletin?: string;
    rutaFoto?: string;
  };
}

interface EditarSiniestro {
  idCentro?: string;
  fecha?: string;
  hora?: string;
  idTipoCuenta?: number;
  frustrado?: boolean;
  finalizado?: boolean;
  detalle?: string;
  idRealizo?: number;
  perdidas?: Perdida[];
  implicados?: Implicado[];
  enlaceGoogleDrive?: string;
}

export default function SiniestrosPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const { selectedYear } = useYear();
  const [siniestros, setSiniestros] = useState<Siniestro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Protección de ruta: verificar autenticación
  useEffect(() => {
    if (!authLoading && !user) {
      console.log('⚠️ Usuario no autenticado, redirigiendo al login...');
      router.push('/login');
    }
  }, [user, authLoading, router]);
  
  // Modal de confirmación
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [siniestroToDelete, setSiniestroToDelete] = useState<number | null>(null);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTipo, setSelectedTipo] = useState('');
  const [selectedSucursal, setSelectedSucursal] = useState('');
  const [selectedZona, setSelectedZona] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  // Modal de creación
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  
  // Modal de edición
  const [showEditModal, setShowEditModal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingSiniestroId, setEditingSiniestroId] = useState<number | null>(null);
  
  // Modal de detalle/visualización
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [siniestroDetalle, setSiniestroDetalle] = useState<any>(null);
  
  // Modal de generación de boletín
  const [showBoletinModal, setShowBoletinModal] = useState(false);
  const [boletinSiniestroId, setBoletinSiniestroId] = useState<number | null>(null);
  const [boletinTipoSiniestro, setBoletinTipoSiniestro] = useState<string>("");
  
  // Modal de confirmación de eliminación
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingSiniestroId, setDeletingSiniestroId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // Opciones para el formulario
  const [tiposSiniestro, setTiposSiniestro] = useState<TipoSiniestro[]>([]);
  const [tiposPerdida, setTiposPerdida] = useState<TipoPerdida[]>([]);
  const [rangosEdad, setRangosEdad] = useState<RangoEdad[]>([]);
  const [sexos, setSexos] = useState<Sexo[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [zonas, setZonas] = useState<Zona[]>([]);

  // Estados para manejo de archivos de boletín
  const [selectedFoto, setSelectedFoto] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);

  // Tipos de siniestro que requieren foto (normalizar para comparación)
  const TIPOS_CON_FOTO = ['Asalto', 'Extorsion', 'Extorsión', 'Fardero', 'Farderos', 'Intrusión', 'Intrusion', 'Intrusión', 'Sospechoso', 'Sospechosos'];

  // Formulario de nuevo siniestro
  const [nuevoSiniestro, setNuevoSiniestro] = useState<NuevoSiniestro>({
    idCentro: '',
    fecha: new Date().toISOString().split('T')[0],
    hora: new Date().toTimeString().slice(0, 5),
    idTipoCuenta: 0,
    frustrado: false,
    finalizado: false,
    detalle: '',
    idRealizo: 1,
    enlaceGoogleDrive: '',
    perdidas: [{
      idTipoPerdida: 0,
      monto: 0,
      recuperado: false,
      detalle: ''
    }],
    implicados: [{
      idSexo: '',
      idRangoEdad: 0,
      detalle: ''
    }],
    boletin: {
      boletin: '',
      rutaFoto: ''
    }
  });

  // Formulario de editar siniestro
  const [editarSiniestro, setEditarSiniestro] = useState<EditarSiniestro>({});

  // Cargar datos solo cuando el usuario esté autenticado
  useEffect(() => {
    if (user && !authLoading) {
      checkAuth();
      loadData();
    }
  }, [selectedYear, user, authLoading]);

  // Cargar opciones del formulario cuando el componente se monta
  useEffect(() => {
    if (!loading && user) {
      loadFormOptions();
    }
  }, [loading, user]);

  const checkAuth = () => {
    if (!hasValidAuth()) {
      router.push('/login');
      return false;
    }
    return true;
  };

  const getAuthHeaders = () => {
    const authHeader = getAuthHeader();
    if (!authHeader) return null;
    
    return {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const headers = getAuthHeaders();
      if (!headers) {
        throw new Error('No hay credenciales válidas');
      }

      console.log('📊 Cargando datos de siniestros...');

      // Cargar siniestros con timeout y filtro por año
      const siniestrosResponse = await fetch(`${API_URL}/siniestros?anio=${selectedYear}`, {
        headers,
        signal: AbortSignal.timeout(5000) // Timeout de 5 segundos
      });

      if (!siniestrosResponse.ok) {
        if (siniestrosResponse.status === 401) {
          localStorage.removeItem('auth_credentials');
          localStorage.removeItem('user_data');
          router.push('/login');
          return;
        }
        throw new Error(`Error cargando siniestros: ${siniestrosResponse.status}`);
      }

      const siniestrosData = await siniestrosResponse.json();
      // Ahora el backend ya envía fecha y hora por separado
      console.log('🔍 Datos recibidos del backend:', siniestrosData.data?.slice(0, 2)); // Mostrar primeros 2 para debug
      setSiniestros(siniestrosData.data || []);

      // Cargar tipos de siniestro


      console.log('✅ Datos cargados exitosamente');

    } catch (err: any) {
      console.error('❌ Error cargando datos de siniestros:', err);
      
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

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Cargar opciones para el formulario
  const loadFormOptions = async () => {
    try {
      const headers = getAuthHeaders();
      if (!headers) return;

      console.log('📥 Cargando opciones del formulario...');

      // Cargar todos los datos en paralelo
      const [tiposSiniestroRes, tiposPerdidaRes, sexosRes, rangosEdadRes, sucursalesRes, zonasRes] = await Promise.all([
        fetch(`${API_URL}/tiposiniestro`, { 
          headers,
          signal: AbortSignal.timeout(5000) 
        }),
        fetch(`${API_URL}/tiposperdida`, { 
          headers,
          signal: AbortSignal.timeout(5000) 
        }),
        fetch(`${API_URL}/sexos`, { 
          headers,
          signal: AbortSignal.timeout(5000) 
        }),
        fetch(`${API_URL}/rangosedad`, { 
          headers,
          signal: AbortSignal.timeout(5000) 
        }),
        fetch(`${API_URL}/sucursales`, { 
          headers,
          signal: AbortSignal.timeout(5000) 
        }),
        fetch(`${API_URL}/zonas`, { 
          headers,
          signal: AbortSignal.timeout(5000) 
        })
      ]);

      // Verificar que todas las respuestas sean exitosas
      if (!tiposSiniestroRes.ok || !tiposPerdidaRes.ok || !sexosRes.ok || !rangosEdadRes.ok || !sucursalesRes.ok || !zonasRes.ok) {
        throw new Error('Error cargando una o más opciones del formulario');
      }

      // Parsear respuestas
      const tiposSiniestroData = await tiposSiniestroRes.json();
      const tiposPerdidaData = await tiposPerdidaRes.json();
      const sexosData = await sexosRes.json();
      const rangosEdadData = await rangosEdadRes.json();
      const sucursalesData = await sucursalesRes.json();
      const zonasData = await zonasRes.json();

      // Actualizar estados
      setTiposSiniestro(tiposSiniestroData);
      setTiposPerdida(tiposPerdidaData);
      setSexos(sexosData);
      setRangosEdad(rangosEdadData);
      setSucursales(sucursalesData);
      setZonas(zonasData);

      console.log('✅ Opciones del formulario cargadas exitosamente');
      console.log('Tipos de siniestro:', tiposSiniestroData.length);
      console.log('Tipos de pérdida:', tiposPerdidaData.length);
      console.log('Sexos:', sexosData.length);
      console.log('Rangos de edad:', rangosEdadData.length);
      console.log('Sucursales:', sucursalesData.length);
      console.log('Zonas:', zonasData.length);

    } catch (error) {
      console.error('❌ Error cargando opciones del formulario:', error);
      setError('Error cargando opciones del formulario');
    }
  };

  // Verificar si el tipo de siniestro requiere foto
  const requiereFoto = (idTipoCuenta: number): boolean => {
    const tipoSeleccionado = tiposSiniestro.find(t => t.idTipoSiniestro === idTipoCuenta);
    return tipoSeleccionado ? TIPOS_CON_FOTO.includes(tipoSeleccionado.Cuenta) : false;
  };

  // Manejar selección de foto
  const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validar tamaño (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError('La imagen no puede superar los 10MB');
        return;
      }
      
      // Validar tipo
      if (!file.type.startsWith('image/')) {
        setError('Solo se permiten archivos de imagen');
        return;
      }
      
      setSelectedFoto(file);
      
      // Generar vista previa
      const reader = new FileReader();
      reader.onloadend = () => {
        setFotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setError(null);
    }
  };

  // Subir foto del siniestro
  const subirFotoSiniestro = async (idSiniestro: number) => {
    if (!selectedFoto) return;
    
    try {
      console.log('📸 Subiendo foto para siniestro ID:', idSiniestro);
      
      const formDataFoto = new FormData();
      formDataFoto.append('file', selectedFoto);

      const headers = getAuthHeaders();
      if (!headers) {
        throw new Error('No hay credenciales válidas');
      }

      // Crear un nuevo objeto sin Content-Type para que el navegador lo establezca automáticamente
      const { 'Content-Type': _, ...headersWithoutContentType } = headers;

      const fotoResponse = await fetch(
        `${API_URL}/siniestros/${idSiniestro}/foto/subir`,
        {
          method: 'POST',
          body: formDataFoto,
          headers: headersWithoutContentType,
        }
      );

      if (!fotoResponse.ok) {
        const errorData = await fotoResponse.json().catch(() => ({ detail: 'Error desconocido' }));
        console.error('❌ Error del servidor:', errorData);
        throw new Error(errorData.detail || 'No se pudo subir la foto');
      }
      
      const responseData = await fotoResponse.json();
      console.log('✅ Foto subida exitosamente:', responseData);
      return responseData;
      
    } catch (fotoError: any) {
      console.error('❌ Error subiendo foto:', fotoError);
      throw fotoError;
    }
  };

  // Crear nuevo siniestro
  const handleCreateSiniestro = async () => {
    setCreating(true);
    
    try {
      const headers = {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      };

      if (!headers) {
        throw new Error('No hay credenciales válidas');
      }

      console.log('📝 Creando nuevo siniestro...');
      
      // Asegurar que los montos sean números antes de enviar
      const siniestroData = {
        ...nuevoSiniestro,
        perdidas: nuevoSiniestro.perdidas.map(p => ({
          ...p,
          monto: typeof p.monto === 'string' ? parseFloat(p.monto) || 0 : p.monto
        }))
      };
      
      console.log('Datos del siniestro:', siniestroData);

      const response = await fetch(`${API_URL}/siniestros`, {
        method: 'POST',
        headers,
        body: JSON.stringify(siniestroData),
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Error creando siniestro: ${response.status} - ${errorData}`);
      }

      const result = await response.json();
      console.log('✅ Siniestro creado exitosamente:', result);

      // Resetear formulario
      setNuevoSiniestro({
        idCentro: '',
        fecha: new Date().toISOString().split('T')[0],
        hora: new Date().toTimeString().slice(0, 5),
        idTipoCuenta: 0,
        frustrado: false,
        finalizado: false,
        detalle: '',
        idRealizo: 1,
        perdidas: [{
          idTipoPerdida: 0,
          monto: 0,
          recuperado: false,
          detalle: ''
        }],
        implicados: [{
          idSexo: '',
          idRangoEdad: 0,
          detalle: ''
        }],
        boletin: {
          boletin: '',
          rutaFoto: ''
        }
      });

      setShowCreateModal(false);
      await loadData(); // Recargar la lista
      
      // Mostrar notificación de éxito
      showToast('success', '✅ Siniestro creado exitosamente');

    } catch (error: any) {
      console.error('❌ Error creando siniestro:', error);
      showToast('error', `❌ ${error.message || 'Error creando siniestro'}`);
    } finally {
      setCreating(false);
    }
  };

  // Agregar nueva pérdida
  const addPerdida = () => {
    setNuevoSiniestro(prev => ({
      ...prev,
      perdidas: [...prev.perdidas, {
        idTipoPerdida: 0,
        monto: 0,
        recuperado: false,
        detalle: ''
      }]
    }));
  };

  // Remover pérdida
  const removePerdida = (index: number) => {
    if (nuevoSiniestro.perdidas.length > 1) {
      setNuevoSiniestro(prev => ({
        ...prev,
        perdidas: prev.perdidas.filter((_, i) => i !== index)
      }));
    }
  };

  // Agregar nuevo implicado
  const addImplicado = () => {
    setNuevoSiniestro(prev => ({
      ...prev,
      implicados: [...prev.implicados, {
        idSexo: '',
        idRangoEdad: 0,
        detalle: ''
      }]
    }));
  };

  // Remover implicado
  const removeImplicado = (index: number) => {
    if (nuevoSiniestro.implicados.length > 1) {
      setNuevoSiniestro(prev => ({
        ...prev,
        implicados: prev.implicados.filter((_, i) => i !== index)
      }));
    }
  };

  // Cargar siniestro para editar
  const handleEditClick = async (siniestroId: number) => {
    try {
      const headers = getAuthHeaders();
      if (!headers) return;

      console.log(`📝 Cargando siniestro ${siniestroId} para editar...`);

      const response = await fetch(`${API_URL}/siniestros/${siniestroId}`, {
        headers,
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) {
        throw new Error(`Error cargando siniestro: ${response.status}`);
      }

      const data = await response.json();
      console.log('📊 Respuesta completa del backend:', data);
      
      // El backend devuelve los datos en data.siniestro
      const siniestro = data.siniestro;
      console.log('📄 Datos del siniestro:', siniestro);

      if (!siniestro) {
        throw new Error('No se encontraron datos del siniestro');
      }

      // Preparar datos para edición
      setEditarSiniestro({
        idCentro: siniestro.idCentro || '',
        fecha: siniestro.fecha || '',
        hora: siniestro.hora || '',  // ✅ Agregar hora
        idTipoCuenta: siniestro.idTipoCuenta || 0,
        frustrado: siniestro.frustrado || false,
        finalizado: siniestro.finalizado || false,  // ✅ Agregar finalizado
        detalle: siniestro.detalle || '',  // ✅ Agregar detalle
        enlaceGoogleDrive: siniestro.enlaceGoogleDrive || '',  // ✅ Agregar enlace de Google Drive
        perdidas: siniestro.perdidas?.map((p: any) => ({
          idDetalle: p.idDetalle, // ✅ Incluir ID para actualización
          idTipoPerdida: p.idTipoPerdida || 0,
          monto: p.monto || 0,
          recuperado: p.recuperado || false,
          detalle: p.detalle || ''
        })) || [{
          // Nueva pérdida sin ID (se creará)
          idTipoPerdida: 0,
          monto: 0,
          recuperado: false,
          detalle: ''
        }],
        implicados: siniestro.implicados?.map((i: any) => ({
          idImplicado: i.idImplicado, // ✅ Incluir ID para actualización
          idSexo: i.idSexo || '',
          idRangoEdad: i.idRangoEdad || 0,
          detalle: i.detalle || ''
        })) || [{
          // Nuevo implicado sin ID (se creará)
          idSexo: '',
          idRangoEdad: 0,
          detalle: ''
        }]
      });

      setEditingSiniestroId(siniestroId);
      setShowEditModal(true);

    } catch (error: any) {
      console.error('❌ Error cargando siniestro para editar:', error);
      setError(error.message || 'Error cargando siniestro');
    }
  };

  // Ver detalle completo de siniestro
  const handleViewDetail = async (siniestroId: number) => {
    try {
      setLoadingDetail(true);
      const headers = getAuthHeaders();
      if (!headers) return;

      console.log(`👁️ Cargando detalle completo del siniestro ${siniestroId}...`);

      const response = await fetch(`${API_URL}/siniestros/${siniestroId}`, {
        headers,
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) {
        throw new Error(`Error cargando detalle: ${response.status}`);
      }

      const data = await response.json();
      console.log('📊 Detalle completo cargado:', data);

      setSiniestroDetalle(data.siniestro);
      setShowDetailModal(true);

    } catch (error: any) {
      console.error('❌ Error cargando detalle del siniestro:', error);
      setError(error.message || 'Error cargando detalle del siniestro');
    } finally {
      setLoadingDetail(false);
    }
  };

  // Confirmar eliminación de siniestro
  const handleDeleteClick = (siniestroId: number) => {
    setSiniestroToDelete(siniestroId);
    setShowDeleteConfirm(true);
  };

  // Eliminar siniestro
  const handleDeleteSiniestro = async () => {
    if (!siniestroToDelete) return;
    
    try {
      const headers = getAuthHeaders();
      if (!headers) {
        throw new Error('No hay credenciales válidas');
      }

      console.log(`🗑️ Eliminando siniestro ${siniestroToDelete}...`);

      const response = await fetch(`${API_URL}/siniestros/${siniestroToDelete}`, {
        method: 'DELETE',
        headers,
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        const errorData = await response.text();
        
        // Manejar errores específicos
        if (response.status === 403) {
          throw new Error('No tienes permisos para eliminar siniestros. Solo los administradores y coordinadores pueden hacerlo.');
        } else if (response.status === 404) {
          throw new Error('El siniestro no fue encontrado.');
        } else {
          throw new Error(`Error eliminando siniestro: ${response.status} - ${errorData}`);
        }
      }

      const result = await response.json();
      console.log('✅ Siniestro eliminado exitosamente:', result);

      // Cerrar modal y recargar datos
      setShowDeleteConfirm(false);
      setSiniestroToDelete(null);
      await loadData();
      
      // Mostrar notificación de éxito
      showToast('success', '✅ Siniestro eliminado exitosamente');

    } catch (error: any) {
      console.error('❌ Error eliminando siniestro:', error);
      showToast('error', `❌ ${error.message || 'Error eliminando siniestro'}`);
      
      // Mostrar alerta específica para errores de permisos
      if (error.message.includes('permisos')) {
        alert(error.message);
      }
    } finally {
      setDeleting(false);
    }
  };

  // Actualizar siniestro
  const handleUpdateSiniestro = async () => {
    if (!editingSiniestroId) return;
    
    setEditing(true);
    
    try {
      const headers = {
        ...getAuthHeaders(),
        'Content-Type': 'application/json'
      };

      if (!headers) {
        throw new Error('No hay credenciales válidas');
      }

      console.log('📝 Actualizando siniestro...', editingSiniestroId);
      
      // Asegurar que los montos sean números antes de enviar
      const siniestroData = {
        ...editarSiniestro,
        perdidas: editarSiniestro.perdidas?.map(p => ({
          ...p,
          monto: typeof p.monto === 'string' ? parseFloat(p.monto) || 0 : p.monto
        }))
      };
      
      console.log('Datos de actualización:', siniestroData);

      const response = await fetch(`${API_URL}/siniestros/${editingSiniestroId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(siniestroData),
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Error actualizando siniestro: ${response.status} - ${errorData}`);
      }

      const result = await response.json();
      console.log('✅ Siniestro actualizado exitosamente:', result);

      // Resetear formulario
      setEditarSiniestro({});
      setEditingSiniestroId(null);
      setShowEditModal(false);
      await loadData(); // Recargar la lista
      
      // Mostrar notificación de éxito
      showToast('success', '✅ Siniestro actualizado exitosamente');

    } catch (error: any) {
      console.error('❌ Error actualizando siniestro:', error);
      showToast('error', `❌ ${error.message || 'Error actualizando siniestro'}`);
    } finally {
      setEditing(false);
    }
  };

  // Funciones para manejar pérdidas en edición
  const addPerdidaEdit = () => {
    setEditarSiniestro(prev => ({
      ...prev,
      perdidas: [...(prev.perdidas || []), {
        idTipoPerdida: 0,
        monto: 0,
        recuperado: false,
        detalle: ''
      }]
    }));
  };

  const removePerdidaEdit = (index: number) => {
    if ((editarSiniestro.perdidas?.length || 0) > 1) {
      setEditarSiniestro(prev => ({
        ...prev,
        perdidas: prev.perdidas?.filter((_, i) => i !== index) || []
      }));
    }
  };

  // Funciones para manejo de boletín
  const handleGenerarBoletin = async (siniestroId: number) => {
    try {
      console.log(`📄 Intentando generar PDF para siniestro ${siniestroId}`);
      const authHeaders = getAuthHeaders();
      console.log('🔑 Headers de autenticación:', authHeaders);
      
      const response = await fetch(`${API_URL}/siniestros/${siniestroId}/boletin/pdf`, {
        method: 'GET',
        headers: authHeaders || undefined,
      });

      console.log('📊 Response status:', response.status);
      console.log('📊 Response ok:', response.ok);

      if (!response.ok) {
        // Intentar obtener el mensaje de error del servidor
        const errorText = await response.text();
        console.error('❌ Error del servidor:', errorText);
        
        let errorMessage = 'Error generando boletín PDF';
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.detail || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
        
        throw new Error(errorMessage);
      }

      console.log('✅ Descargando PDF...');
      const blob = await response.blob();
      console.log('📦 Blob size:', blob.size, 'bytes');
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Boletin_Siniestro_${siniestroId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('✅ PDF descargado exitosamente');
    } catch (error) {
      console.error('❌ Error generando boletín:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error al generar el boletín PDF';
      alert(`Error al generar el boletín PDF:\n${errorMessage}`);
    }
  };

  // Funciones para manejar implicados en edición
  const addImplicadoEdit = () => {
    setEditarSiniestro(prev => ({
      ...prev,
      implicados: [...(prev.implicados || []), {
        idSexo: '',
        idRangoEdad: 0,
        detalle: ''
      }]
    }));
  };

  const removeImplicadoEdit = (index: number) => {
    if ((editarSiniestro.implicados?.length || 0) > 1) {
      setEditarSiniestro(prev => ({
        ...prev,
        implicados: prev.implicados?.filter((_, i) => i !== index) || []
      }));
    }
  };

  // Ordenar por ID descendente
  const sortedSiniestros = [...siniestros].sort((a, b) => b.IdSiniestro - a.IdSiniestro);
  // Filtrar siniestros
  const filteredSiniestros = sortedSiniestros.filter(siniestro => {
    const matchesSearch = siniestro.TipoSiniestro.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         siniestro.IdSiniestro.toString().includes(searchTerm) ||
                         siniestro.Sucursal.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTipo = !selectedTipo || siniestro.TipoSiniestro === selectedTipo;
    const matchesSucursal = !selectedSucursal || siniestro.Sucursal === selectedSucursal;
    
    // Filtrar por zona - encontrar la zona de la sucursal del siniestro
    let matchesZona = true;
    if (selectedZona) {
      const sucursal = sucursales.find(s => s.Sucursales === siniestro.Sucursal);
      if (sucursal) {
        matchesZona = sucursal.idZona.toString() === selectedZona;
      } else {
        matchesZona = false;
      }
    }
    
    // Lógica para filtrar por estado incluyendo pendientes
    let matchesEstado = true;
    if (selectedEstado) {
      if (selectedEstado === 'frustrado') {
        matchesEstado = siniestro.Frustrado;
      } else if (selectedEstado === 'completado') {
        matchesEstado = !siniestro.Frustrado;
      } else if (selectedEstado === 'pendiente') {
        matchesEstado = !siniestro.Finalizado;
      }
    }

    // Filtrar por rango de fechas
    let matchesFecha = true;
    if (fechaDesde || fechaHasta) {
      const fechaSiniestro = new Date(siniestro.Fecha);
      if (fechaDesde) {
        const desde = new Date(fechaDesde);
        matchesFecha = matchesFecha && fechaSiniestro >= desde;
      }
      if (fechaHasta) {
        const hasta = new Date(fechaHasta);
        hasta.setHours(23, 59, 59, 999); // Incluir todo el día
        matchesFecha = matchesFecha && fechaSiniestro <= hasta;
      }
    }

    return matchesSearch && matchesTipo && matchesSucursal && matchesZona && matchesEstado && matchesFecha;
  });

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.ceil(filteredSiniestros.length / itemsPerPage);
  const paginatedSiniestros = filteredSiniestros.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  const getEstadoColor = (estado: string) => {
    switch (estado.toLowerCase()) {
      case 'pendiente':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'resuelto':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'en_proceso':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Breadcrumbs items={[{ label: 'Siniestros' }]} />
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Gestión de Siniestros</h1>
              <p className="text-gray-600 mt-2">Cargando datos...</p>
            </div>
          </div>

          {/* Skeleton de tabla */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <TableSkeleton rows={10} columns={8} />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Mostrar pantalla de carga mientras se verifica la autenticación
  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 text-lg">Verificando autenticación...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Si no hay usuario, no mostrar nada (se está redirigiendo)
  if (!user) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs items={[{ label: 'Siniestros' }]} />
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestión de Siniestros</h1>
            <p className="text-gray-600 mt-2">
              {filteredSiniestros.length} de {siniestros.length} siniestros registrados
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* Botón de exportación */}
            <ExportButton
              data={filteredSiniestros}
              filename="siniestros"
              columns={[
                { key: 'IdSiniestro', label: 'ID' },
                { key: 'Fecha', label: 'Fecha' },
                { key: 'TipoSiniestro', label: 'Tipo' },
                { key: 'Sucursal', label: 'Sucursal' },
                { key: 'Frustrado', label: 'Frustrado' },
                { key: 'MontoTotal', label: 'Monto Total' },
                { key: 'Usuario', label: 'Usuario' }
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
            
            <button 
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
            >
              <FiPlus className="w-4 h-4 mr-2" />
              Nuevo Siniestro
            </button>
          </div>
        </div>

        {/* Estadísticas rápidas (totales) */}
        {filteredSiniestros.length > 0 && (
          <div className="space-y-4">
            {/* Primera línea: Frustrados, Consumados, Pendientes, Total siniestros */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-green-600">
                  {filteredSiniestros.filter((s) => s.Frustrado).length}
                </div>
                <div className="text-sm text-gray-600">Frustrados</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-red-600">
                  {filteredSiniestros.filter((s) => !s.Frustrado).length}
                </div>
                <div className="text-sm text-gray-600">Consumados</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-yellow-600">
                  {filteredSiniestros.filter((s) => !s.Finalizado).length}
                </div>
                <div className="text-sm text-gray-600">Pendientes</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-blue-600">
                  {filteredSiniestros.length}
                </div>
                <div className="text-sm text-gray-600">Total siniestros</div>
              </div>
            </div>
            {/* Segunda línea: Total Pérdidas, Total Recuperado */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-orange-600">
                  ${filteredSiniestros.reduce((total, s) => total + s.MontoTotal, 0).toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Total Pérdidas</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-green-700">
                  ${filteredSiniestros.reduce((total, s) => total + (s.MontoRecuperado || 0), 0).toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Total Recuperado</div>
              </div>
            </div>
          </div>
        )}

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

        {/* Filtros */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Filtros de búsqueda</h3>
            {(searchTerm || selectedTipo || selectedSucursal || selectedZona || selectedEstado || fechaDesde || fechaHasta) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedTipo('');
                  setSelectedSucursal('');
                  setSelectedZona('');
                  setSelectedEstado('');
                  setFechaDesde('');
                  setFechaHasta('');
                }}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Limpiar filtros
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Buscar
              </label>
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ID o descripción..."
                  className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 placeholder-gray-600 text-gray-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipo de Siniestro
              </label>
              <select
                value={selectedTipo}
                onChange={(e) => setSelectedTipo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              >
                <option value="" className="text-gray-600">Todos los tipos</option>
                {[...new Set(siniestros.map(s => s.TipoSiniestro))].sort().map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sucursal
              </label>
              <select
                value={selectedSucursal}
                onChange={(e) => setSelectedSucursal(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              >
                <option value="" className="text-gray-600">Todas las sucursales</option>
                {[...new Set(siniestros.map(s => s.Sucursal))].sort().map((sucursal) => (
                  <option key={sucursal} value={sucursal}>
                    {sucursal}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Zona
              </label>
              <select
                value={selectedZona}
                onChange={(e) => setSelectedZona(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              >
                <option value="" className="text-gray-600">Todas las zonas</option>
                {zonas.sort((a, b) => a.zona.localeCompare(b.zona)).map((zona) => (
                  <option key={zona.idZona} value={zona.idZona.toString()}>
                    {zona.zona}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estado
              </label>
              <select
                value={selectedEstado}
                onChange={(e) => setSelectedEstado(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              >
                <option value="" className="text-gray-600">Todos los estados</option>
                <option value="frustrado">Frustrado</option>
                <option value="completado">Completado</option>
                <option value="pendiente">Pendiente</option>
              </select>
            </div>
          </div>

          {/* Segunda fila de filtros - Fechas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FiCalendar className="inline w-4 h-4 mr-1" />
                Fecha desde
              </label>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FiCalendar className="inline w-4 h-4 mr-1" />
                Fecha hasta
              </label>
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              />
            </div>
          </div>
        </div>

        {/* Lista de Siniestros */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Siniestros ({filteredSiniestros.length})
            </h3>
          </div>
          
          {filteredSiniestros.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Descripción</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Monto Pérdida</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Monto Recuperado</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {paginatedSiniestros.map((siniestro) => (
                    <tr key={siniestro.IdSiniestro} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {siniestro.IdSiniestro}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="max-w-xs">
                          <div className="font-medium">{siniestro.TipoSiniestro}</div>
                          <div className="text-xs text-gray-500">Centro: {siniestro.IdCentro}</div>
                          <div className="font-medium mt-1">{siniestro.Sucursal}</div>
                          <div className="text-xs text-gray-400">Usuario: {siniestro.Usuario}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div>{formatDate(siniestro.Fecha)}</div>
                          {siniestro.Hora && (
                            <div className="text-xs text-gray-400 mt-1">{siniestro.Hora}</div>
                          )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-bold">
                        ${siniestro.MontoTotal?.toLocaleString() ?? '0'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-bold">
                        ${siniestro.MontoRecuperado?.toLocaleString() ?? '0'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex space-x-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            siniestro.Frustrado
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : siniestro.Contemplar
                                ? 'bg-red-100 text-red-800 border-red-200'
                                : 'bg-yellow-100 text-yellow-800 border-yellow-200'
                          }`}>
                            {siniestro.Frustrado
                              ? 'Frustrado'
                              : siniestro.Contemplar
                                ? 'Concretado'
                                : 'Pendiente'}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            siniestro.Finalizado
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : 'bg-blue-100 text-blue-800 border-blue-200'
                          }`}>
                            {siniestro.Finalizado ? 'Finalizado' : 'Pendiente'}
                          </span>
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button 
                            onClick={() => handleViewDetail(siniestro.IdSiniestro)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Ver detalle completo"
                            disabled={loadingDetail}
                          >
                            <FiEye className="w-4 h-4" />
                          </button>
                          
                          {/* Botón de Google Drive - Solo si existe el enlace */}
                          {siniestro.EnlaceGoogleDrive && (
                            <a 
                              href={siniestro.EnlaceGoogleDrive}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-yellow-600 hover:text-yellow-900"
                              title="Abrir carpeta de Google Drive"
                              onClick={() => console.log('🔗 Abriendo enlace:', siniestro.EnlaceGoogleDrive)}
                            >
                              <FiExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          {!siniestro.EnlaceGoogleDrive && console.log('⚠️ Siniestro sin enlace:', siniestro.IdSiniestro)}
                          
                          {/* Botón de Editar Boletín - Solo para tipos específicos */}
                          {['Asalto', 'Extorsion', 'Extorsión', 'Fardero', 'Farderos', 'Intrusion', 'Intrusión', 'Sospechoso', 'Sospechosos'].includes(siniestro.TipoSiniestro) && (
                            <button 
                              onClick={() => {
                                setBoletinSiniestroId(siniestro.IdSiniestro);
                                setBoletinTipoSiniestro(siniestro.TipoSiniestro);
                                setShowBoletinModal(true);
                              }}
                              className="text-purple-600 hover:text-purple-900"
                              title="Editar Boletín"
                            >
                              <FiFileText className="w-4 h-4" />
                            </button>
                          )}
                          
                          <button 
                            onClick={() => handleEditClick(siniestro.IdSiniestro)}
                            className="text-green-600 hover:text-green-900"
                            title="Editar siniestro"
                          >
                            <FiEdit3 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteClick(siniestro.IdSiniestro)}
                            className="text-red-600 hover:text-red-900"
                            title="Eliminar siniestro (Solo administradores y coordinadores)"
                            disabled={deleting}
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* Controles de paginación */}
              <div className="flex justify-between items-center py-4">
                <span className="text-sm text-gray-700 ml-4">
                  Mostrando {((currentPage - 1) * itemsPerPage) + 1} a {Math.min(currentPage * itemsPerPage, filteredSiniestros.length)} de {filteredSiniestros.length} siniestros
                </span>
                <div className="bg-white rounded-lg shadow px-4 py-2 flex items-center space-x-2">
                  <button
                    className={`px-3 py-1 rounded border text-gray-500 bg-gray-100 cursor-pointer disabled:opacity-50 mr-1`}
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    &lt; Anterior
                  </button>
                  {[...Array(Math.min(totalPages, 5)).keys()].map(i => {
                    const page = i + 1;
                    return (
                      <button
                        key={page}
                        className={`px-3 py-1 rounded border mx-0.5 ${currentPage === page ? 'bg-blue-600 text-white font-bold' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    );
                  })}
                  {totalPages > 5 && (
                    <span className="px-2 text-gray-500">...</span>
                  )}
                  <button
                    className={`px-3 py-1 rounded border text-gray-500 bg-gray-100 cursor-pointer disabled:opacity-50 ml-1`}
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    Siguiente &gt;
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <FiAlertCircle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                No se encontraron siniestros
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {siniestros.length === 0 
                  ? 'No hay siniestros registrados' 
                  : 'Intenta ajustar los filtros de búsqueda'
                }
              </p>
            </div>
          )}
        </div>

        
      </div>

      {/* Modal de creación de siniestro */}
      {showCreateModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div 
            className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-screen overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Crear Nuevo Siniestro</h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); handleCreateSiniestro(); }}>
                {/* Información básica */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Información Básica</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sucursal *
                      </label>
                      <select
                        required
                        value={nuevoSiniestro.idCentro}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, idCentro: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      >
                        <option value="" className="text-gray-600">Seleccione una sucursal</option>
                        {sucursales.map(sucursal => (
                          <option key={sucursal.IdCentro} value={sucursal.IdCentro} className="text-gray-900">
                            {sucursal.IdCentro} - {sucursal.Sucursales}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Fecha *
                      </label>
                      <input
                        type="date"
                        required
                        value={nuevoSiniestro.fecha}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, fecha: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Hora *
                      </label>
                      <input
                        type="time"
                        required
                        value={nuevoSiniestro.hora || ''}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, hora: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tipo de Siniestro *
                      </label>
                      <select
                        required
                        value={nuevoSiniestro.idTipoCuenta}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, idTipoCuenta: parseInt(e.target.value) }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      >
                        <option value={0} className="text-gray-600">Seleccione tipo de siniestro</option>
                        {tiposSiniestro.map(tipo => (
                          <option key={tipo.idTipoSiniestro} value={tipo.idTipoSiniestro} className="text-gray-900">
                            {tipo.Cuenta}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 space-y-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={nuevoSiniestro.frustrado}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, frustrado: e.target.checked }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Siniestro frustrado</span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={nuevoSiniestro.finalizado || false}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, finalizado: e.target.checked }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Siniestro finalizado</span>
                    </label>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Descripción del siniestro *
                      </label>
                      <textarea
                        required
                        value={nuevoSiniestro.detalle || ''}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, detalle: e.target.value }))}
                        rows={4}
                        placeholder="Descripción general del siniestro."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 resize-none"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Este campo es importante para el registro y análisis del siniestro.
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Enlace a Google Drive (opcional)
                      </label>
                      <input
                        type="url"
                        value={nuevoSiniestro.enlaceGoogleDrive || ''}
                        onChange={(e) => setNuevoSiniestro(prev => ({ ...prev, enlaceGoogleDrive: e.target.value }))}
                        placeholder="https://drive.google.com/drive/folders/..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Enlace a la carpeta de Google Drive donde se almacenan videos y formularios del siniestro.
                      </p>
                    </div>
                  </div>

                </div>

                {/* Pérdidas */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Pérdidas</h3>
                    <button
                      type="button"
                      onClick={addPerdida}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                    >
                      + Agregar Pérdida
                    </button>
                  </div>

                  {nuevoSiniestro.perdidas.map((perdida, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-700">Pérdida {index + 1}</h4>
                        {nuevoSiniestro.perdidas.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePerdida(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Tipo de Pérdida *
                          </label>
                          <select
                            required
                            value={perdida.idTipoPerdida}
                            onChange={(e) => {
                              const nuevasPerdidas = [...nuevoSiniestro.perdidas];
                              nuevasPerdidas[index].idTipoPerdida = parseInt(e.target.value);
                              setNuevoSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                          >
                            <option value={0} className="text-gray-600">Seleccione tipo</option>
                            {tiposPerdida.map(tipo => (
                              <option key={tipo.idTipoPerdida} value={tipo.idTipoPerdida} className="text-gray-900">
                                {tipo.TipoPerdida}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Monto
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={perdida.monto === 0 ? '' : perdida.monto}
                            onFocus={(e) => {
                              if (perdida.monto === 0) {
                                e.target.value = '';
                              }
                            }}
                            onChange={(e) => {
                              const value = e.target.value;
                              // Permitir solo números y punto decimal
                              if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                const nuevasPerdidas = [...nuevoSiniestro.perdidas];
                                nuevasPerdidas[index].monto = value === '' ? 0 : value;
                                setNuevoSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                              }
                            }}
                            onBlur={(e) => {
                              // Convertir a número al salir del campo
                              const value = e.target.value;
                              if (value !== '') {
                                const nuevasPerdidas = [...nuevoSiniestro.perdidas];
                                nuevasPerdidas[index].monto = parseFloat(value) || 0;
                                setNuevoSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                            placeholder="0.00"
                          />
                        </div>

                        <div className="flex items-center">
                          <label className="flex items-center mt-6">
                            <input
                              type="checkbox"
                              checked={perdida.recuperado}
                              onChange={(e) => {
                                const nuevasPerdidas = [...nuevoSiniestro.perdidas];
                                nuevasPerdidas[index].recuperado = e.target.checked;
                                setNuevoSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">Recuperado</span>
                          </label>
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Detalle *
                        </label>
                        <input
                          type="text"
                          required
                          value={perdida.detalle}
                          onChange={(e) => {
                            const nuevasPerdidas = [...nuevoSiniestro.perdidas];
                            nuevasPerdidas[index].detalle = e.target.value;
                            setNuevoSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 placeholder-gray-600 text-gray-900"
                          placeholder="Detalle de la pérdida"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Implicados */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Implicados</h3>
                    <button
                      type="button"
                      onClick={addImplicado}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                    >
                      + Agregar Implicado
                    </button>
                  </div>

                  {nuevoSiniestro.implicados.map((implicado, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-700">Implicado {index + 1}</h4>
                        {nuevoSiniestro.implicados.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeImplicado(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Sexo *
                          </label>
                          <select
                            required
                            value={implicado.idSexo}
                            onChange={(e) => {
                              const nuevosImplicados = [...nuevoSiniestro.implicados];
                              nuevosImplicados[index].idSexo = e.target.value;
                              setNuevoSiniestro(prev => ({ ...prev, implicados: nuevosImplicados }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                          >
                            <option value="" className="text-gray-600">Seleccione sexo</option>
                            {sexos.map(sexo => (
                              <option key={sexo.idSexo} value={sexo.idSexo} className="text-gray-900">
                                {sexo.Sexo}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Rango de Edad *
                          </label>
                          <select
                            required
                            value={implicado.idRangoEdad}
                            onChange={(e) => {
                              const nuevosImplicados = [...nuevoSiniestro.implicados];
                              nuevosImplicados[index].idRangoEdad = parseInt(e.target.value);
                              setNuevoSiniestro(prev => ({ ...prev, implicados: nuevosImplicados }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                          >
                            <option value={0} className="text-gray-600">Seleccione rango</option>
                            {rangosEdad.map(rango => (
                              <option key={rango.idRangoEdad} value={rango.idRangoEdad} className="text-gray-900">
                                {rango.RangoEdad}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Detalle
                        </label>
                        <input
                          type="text"
                          value={implicado.detalle}
                          onChange={(e) => {
                            const nuevosImplicados = [...nuevoSiniestro.implicados];
                            nuevosImplicados[index].detalle = e.target.value;
                            setNuevoSiniestro(prev => ({ ...prev, implicados: nuevosImplicados }));
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 placeholder-gray-600 text-gray-900"
                          placeholder="Información adicional del implicado"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Botones de acción */}
                <div className="flex items-center justify-end space-x-4 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    {creating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Creando...
                      </>
                    ) : (
                      'Crear Siniestro'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal de edición de siniestro */}
      {showEditModal && editarSiniestro && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowEditModal(false);
            setEditarSiniestro({});
            setEditingSiniestroId(null);
          }}
        >
          <div 
            className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-screen overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Editar Siniestro #{editingSiniestroId}</h2>
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setEditarSiniestro({});
                    setEditingSiniestroId(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); handleUpdateSiniestro(); }}>
                {/* Información básica */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Información Básica</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sucursal *
                      </label>
                      <select
                        required
                        value={editarSiniestro.idCentro || ''}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, idCentro: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      >
                        <option value="" className="text-gray-600">Seleccione una sucursal</option>
                        {sucursales.map(sucursal => (
                          <option key={sucursal.IdCentro} value={sucursal.IdCentro} className="text-gray-900">
                            {sucursal.IdCentro} - {sucursal.Sucursales}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Fecha *
                      </label>
                      <input
                        type="date"
                        required
                        value={editarSiniestro.fecha || ''}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, fecha: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Hora *
                      </label>
                      <input
                        type="time"
                        required
                        value={editarSiniestro.hora || ''}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, hora: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tipo de Siniestro *
                      </label>
                      <select
                        required
                        value={editarSiniestro.idTipoCuenta || 0}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, idTipoCuenta: parseInt(e.target.value) }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      >
                        <option value={0} className="text-gray-600">Seleccione tipo de siniestro</option>
                        {tiposSiniestro.map(tipo => (
                          <option key={tipo.idTipoSiniestro} value={tipo.idTipoSiniestro} className="text-gray-900">
                            {tipo.Cuenta}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 space-y-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={editarSiniestro.frustrado || false}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, frustrado: e.target.checked }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Siniestro frustrado</span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={editarSiniestro.finalizado || false}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, finalizado: e.target.checked }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Siniestro finalizado</span>
                    </label>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Detalle adicional *
                      </label>
                      <textarea
                        required
                        value={editarSiniestro.detalle || ''}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, detalle: e.target.value }))}
                        rows={3}
                        placeholder="Ingrese detalles adicionales del siniestro..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Enlace a Google Drive (opcional)
                      </label>
                      <input
                        type="url"
                        value={editarSiniestro.enlaceGoogleDrive || ''}
                        onChange={(e) => setEditarSiniestro(prev => ({ ...prev, enlaceGoogleDrive: e.target.value }))}
                        placeholder="https://drive.google.com/drive/folders/..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Enlace a la carpeta de Google Drive donde se almacenan videos y formularios del siniestro.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pérdidas */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Pérdidas</h3>
                    <button
                      type="button"
                      onClick={addPerdidaEdit}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                    >
                      + Agregar Pérdida
                    </button>
                  </div>

                  {editarSiniestro.perdidas?.map((perdida, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-700">Pérdida {index + 1}</h4>
                        {(editarSiniestro.perdidas?.length || 0) > 1 && (
                          <button
                            type="button"
                            onClick={() => removePerdidaEdit(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Tipo de Pérdida *
                          </label>
                          <select
                            required
                            value={perdida.idTipoPerdida || 0}
                            onChange={(e) => {
                              const nuevasPerdidas = [...(editarSiniestro.perdidas || [])];
                              nuevasPerdidas[index].idTipoPerdida = parseInt(e.target.value);
                              setEditarSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                          >
                            <option value={0} className="text-gray-600">Seleccione tipo</option>
                            {tiposPerdida.map(tipo => (
                              <option key={tipo.idTipoPerdida} value={tipo.idTipoPerdida} className="text-gray-900">
                                {tipo.TipoPerdida}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Monto
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={(perdida.monto || 0) === 0 ? '' : perdida.monto}
                            onFocus={(e) => {
                              if ((perdida.monto || 0) === 0) {
                                e.target.value = '';
                              }
                            }}
                            onChange={(e) => {
                              const value = e.target.value;
                              // Permitir solo números y punto decimal
                              if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                const nuevasPerdidas = [...(editarSiniestro.perdidas || [])];
                                nuevasPerdidas[index].monto = value === '' ? 0 : value;
                                setEditarSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                              }
                            }}
                            onBlur={(e) => {
                              // Convertir a número al salir del campo
                              const value = e.target.value;
                              if (value !== '') {
                                const nuevasPerdidas = [...(editarSiniestro.perdidas || [])];
                                nuevasPerdidas[index].monto = parseFloat(value) || 0;
                                setEditarSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                            placeholder="0.00"
                          />
                        </div>

                        <div className="flex items-center">
                          <label className="flex items-center mt-6">
                            <input
                              type="checkbox"
                              checked={perdida.recuperado || false}
                              onChange={(e) => {
                                const nuevasPerdidas = [...(editarSiniestro.perdidas || [])];
                                nuevasPerdidas[index].recuperado = e.target.checked;
                                setEditarSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">Recuperado</span>
                          </label>
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Detalle *
                        </label>
                        <input
                          type="text"
                          required
                          value={perdida.detalle || ''}
                          onChange={(e) => {
                            const nuevasPerdidas = [...(editarSiniestro.perdidas || [])];
                            nuevasPerdidas[index].detalle = e.target.value;
                            setEditarSiniestro(prev => ({ ...prev, perdidas: nuevasPerdidas }));
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 placeholder-gray-600 text-gray-900"
                          placeholder="Detalle de la pérdida"
                        />
                      </div>
                    </div>
                  )) || []}
                </div>

                {/* Implicados */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Implicados</h3>
                    <button
                      type="button"
                      onClick={addImplicadoEdit}
                      className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                    >
                      + Agregar Implicado
                    </button>
                  </div>

                  {editarSiniestro.implicados?.map((implicado, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-700">Implicado {index + 1}</h4>
                        {(editarSiniestro.implicados?.length || 0) > 1 && (
                          <button
                            type="button"
                            onClick={() => removeImplicadoEdit(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Sexo
                          </label>
                          <select
                            value={implicado.idSexo || ''}
                            onChange={(e) => {
                              const nuevosImplicados = [...(editarSiniestro.implicados || [])];
                              nuevosImplicados[index].idSexo = e.target.value;
                              setEditarSiniestro(prev => ({ ...prev, implicados: nuevosImplicados }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                          >
                            <option value="" className="text-gray-600">Seleccione sexo</option>
                            {sexos.map(sexo => (
                              <option key={sexo.idSexo} value={sexo.idSexo} className="text-gray-900">
                                {sexo.Sexo}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Rango de Edad
                          </label>
                          <select
                            value={implicado.idRangoEdad || 0}
                            onChange={(e) => {
                              const nuevosImplicados = [...(editarSiniestro.implicados || [])];
                              nuevosImplicados[index].idRangoEdad = parseInt(e.target.value);
                              setEditarSiniestro(prev => ({ ...prev, implicados: nuevosImplicados }));
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-gray-900"
                          >
                            <option value={0} className="text-gray-600">Seleccione rango</option>
                            {rangosEdad.map(rango => (
                              <option key={rango.idRangoEdad} value={rango.idRangoEdad} className="text-gray-900">
                                {rango.RangoEdad}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Detalle
                        </label>
                        <input
                          type="text"
                          value={implicado.detalle || ''}
                          onChange={(e) => {
                            const nuevosImplicados = [...(editarSiniestro.implicados || [])];
                            nuevosImplicados[index].detalle = e.target.value;
                            setEditarSiniestro(prev => ({ ...prev, implicados: nuevosImplicados }));
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 placeholder-gray-600 text-gray-900"
                          placeholder="Información adicional del implicado"
                        />
                      </div>
                    </div>
                  )) || []}
                </div>

                {/* Botones de acción */}
                <div className="flex items-center justify-end space-x-4 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditarSiniestro({});
                      setEditingSiniestroId(null);
                    }}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={editing}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                  >
                    {editing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Actualizando...
                      </>
                    ) : (
                      'Actualizar Siniestro'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal de detalle del siniestro */}
      {showDetailModal && siniestroDetalle && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowDetailModal(false);
            setSiniestroDetalle(null);
          }}
        >
          <div 
            className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-screen overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-900">Detalle del Siniestro #{siniestroDetalle.idSiniestro}</h2>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setSiniestroDetalle(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>

              {/* Información básica del siniestro */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Panel izquierdo - Información general */}
                <div className="space-y-6">
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                      Información General
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Fecha:</span>
                        <span className="text-gray-900">
                          {new Date(siniestroDetalle.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Hora:</span>
                        <span className="text-gray-900">
                          {siniestroDetalle.hora || '-'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Sucursal:</span>
                        <span className="text-gray-900">{siniestroDetalle.centro}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Tipo de Siniestro:</span>
                        <span className="text-gray-900">{siniestroDetalle.tipoSiniestro}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Realizado por:</span>
                        <span className="text-gray-900">{siniestroDetalle.realizo}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Estado:</span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          siniestroDetalle.frustrado 
                            ? 'bg-yellow-100 text-yellow-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {siniestroDetalle.frustrado ? 'Frustrado' : 'Consumado'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600">Monto Total Estimado:</span>
                        <span className="text-2xl font-bold text-green-600">
                          ${siniestroDetalle.montoEstimado?.toLocaleString('es-ES', { minimumFractionDigits: 2 }) || '0.00'}
                        </span>
                      </div>
                      {siniestroDetalle.enlaceGoogleDrive && (
                        <div className="pt-3 border-t border-gray-200">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-gray-600">Google Drive:</span>
                            <a 
                              href={siniestroDetalle.enlaceGoogleDrive}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center space-x-2 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors"
                            >
                              <FiExternalLink className="w-4 h-4" />
                              <span className="text-sm font-medium">Ver Carpeta</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Panel derecho - Resumen rápido */}
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                    <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                      Resumen Ejecutivo
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg p-4 text-center">
                        <div className="text-2xl font-bold text-blue-600">{siniestroDetalle.perdidas?.length || 0}</div>
                        <div className="text-sm text-gray-600">Pérdidas Registradas</div>
                      </div>
                      <div className="bg-white rounded-lg p-4 text-center">
                        <div className="text-2xl font-bold text-purple-600">{siniestroDetalle.implicados?.length || 0}</div>
                        <div className="text-sm text-gray-600">Implicados</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pérdidas detalladas */}
              {siniestroDetalle.perdidas && siniestroDetalle.perdidas.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center">
                    <div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
                    Pérdidas Registradas
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {siniestroDetalle.perdidas.map((perdida: any, index: number) => (
                      <div key={index} className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="font-semibold text-gray-800">{perdida.tipoPerdida}</h4>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            perdida.recuperado 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {perdida.recuperado ? 'Recuperado' : 'No Recuperado'}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Monto:</span>
                            <span className="font-bold text-red-600">
                              ${perdida.monto?.toLocaleString('es-ES', { minimumFractionDigits: 2 }) || '0.00'}
                            </span>
                          </div>
                          {perdida.detalle && (
                            <div>
                              <span className="text-gray-600">Detalle:</span>
                              <p className="text-gray-800 text-sm mt-1">{perdida.detalle}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Implicados detallados */}
              {siniestroDetalle.implicados && siniestroDetalle.implicados.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center">
                    <div className="w-3 h-3 bg-purple-500 rounded-full mr-3"></div>
                    Implicados
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                    {siniestroDetalle.implicados.map((implicado: any, index: number) => (
                      <div key={index} className="bg-purple-50 border-l-4 border-purple-500 rounded-lg p-4">
                        <h4 className="font-semibold text-gray-800 mb-3">Implicado #{index + 1}</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Sexo:</span>
                            <span className="text-gray-900">{implicado.sexo}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Edad:</span>
                            <span className="text-gray-900">{implicado.rangoEdad}</span>
                          </div>
                          {implicado.detalle && (
                            <div>
                              <span className="text-gray-600">Detalle:</span>
                              <p className="text-gray-800 text-sm mt-1">{implicado.detalle}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Botones de acción */}
              <div className="mt-8 flex justify-end gap-3">
                {/* Botón de Editar Siniestro - Siempre visible */}
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setSiniestroDetalle(null);
                    handleEditClick(siniestroDetalle.idSiniestro);
                  }}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                >
                  <FiEdit className="w-5 h-5" />
                  Editar Siniestro
                </button>

                {/* Mostrar botón solo si el tipo de siniestro genera boletín */}
                {['Asalto', 'Extorsion', 'Extorsión', 'Fardero', 'Farderos', 'Intrusion', 'Intrusión', 'Sospechoso', 'Sospechosos'].includes(siniestroDetalle.tipoSiniestro) && (
                  <button
                    onClick={() => {
                      setBoletinSiniestroId(siniestroDetalle.idSiniestro);
                      setBoletinTipoSiniestro(siniestroDetalle.tipoSiniestro);
                      setShowBoletinModal(true);
                    }}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <FiFileText className="w-5 h-5" />
                    Generar Boletín
                  </button>
                )}
                
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    setSiniestroDetalle(null);
                  }}
                  className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {showDeleteModal && deletingSiniestroId && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            if (!deleting) {
              setShowDeleteModal(false);
              setDeletingSiniestroId(null);
            }
          }}
        >
          <div 
            className="bg-white rounded-lg shadow-xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-red-600 flex items-center">
                  <FiTrash2 className="w-6 h-6 mr-2" />
                  Confirmar Eliminación
                </h2>
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeletingSiniestroId(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                  disabled={deleting}
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-6">
                <div className="flex items-center mb-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                    <FiTrash2 className="w-6 h-6 text-red-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      ¿Eliminar Siniestro #{deletingSiniestroId}?
                    </h3>
                    <p className="text-gray-600 text-sm">
                      Esta acción no se puede deshacer.
                    </p>
                  </div>
                </div>

                <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-red-700">
                        <strong>Advertencia:</strong> Se eliminarán permanentemente:
                      </p>
                      <ul className="text-sm text-red-700 mt-1 list-disc list-inside">
                        <li>El siniestro completo</li>
                        <li>Todas las pérdidas asociadas</li>
                        <li>Todos los implicados registrados</li>
                      </ul>
                    </div>
                  </div>
                </div>


              </div>

              <div className="flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeletingSiniestroId(null);
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                  disabled={deleting}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSiniestro}
                  disabled={deleting}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {deleting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Eliminando...
                    </>
                  ) : (
                    <>
                      <FiTrash2 className="w-4 h-4 mr-2" />
                      Eliminar Siniestro
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de generación de boletín */}
      {showBoletinModal && boletinSiniestroId && (
        <BoletinGenerator
          idSiniestro={boletinSiniestroId}
          tipoSiniestro={boletinTipoSiniestro}
          onClose={() => {
            setShowBoletinModal(false);
            setBoletinSiniestroId(null);
            setBoletinTipoSiniestro("");
          }}
          onSuccess={() => {
            setShowBoletinModal(false);
            setBoletinSiniestroId(null);
            setBoletinTipoSiniestro("");
            loadData(); // Recargar lista después de generar boletín
          }}
        />
      )}
      
      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="¿Eliminar siniestro?"
        message={`¿Está seguro que desea eliminar el siniestro #${siniestroToDelete}? Esta acción no se puede deshacer.`}
        confirmText="Sí, eliminar"
        cancelText="Cancelar"
        type="danger"
        onConfirm={handleDeleteSiniestro}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setSiniestroToDelete(null);
        }}
      />
    </DashboardLayout>
  );
}
