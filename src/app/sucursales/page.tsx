'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../../components/ProtectedRoute';
import DashboardLayout from '../../components/DashboardLayout';
import ModalDetalleSucursal from '../../components/ModalDetalleSucursal';
import Breadcrumbs from '../../components/Breadcrumbs';
import TableSkeleton from '../../components/TableSkeleton';
import ExportButton from '../../components/ExportButton';
import { calcularMontoPerdidasReales } from '../../utils/perdidas';
import { useYear } from '../../contexts/YearContext';
import { API_URL, apiFetch } from '../../config/api';
import { hasValidAuth, getAuthHeader } from '../../utils/auth';
import { 
  FiMapPin, 
  FiRefreshCw,
  FiSearch,
  FiFilter,
  FiMap,
  FiHome,
  FiAlertTriangle,
  FiX,
  FiEye,
  FiEdit3,
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
  FiChevronUp,
  FiClock,
  FiUser
} from 'react-icons/fi';

interface Sucursal {
  IdCentro: string;
  Sucursales: string;
  TipoSucursal: string;
  Zona: string;
  Estado: string;
  Municipio: string;
  total_siniestros: number;
  monto_perdidas: number;
}

interface SucursalDetallada {
  IdCentro: string;
  Sucursales: string;
  IdTipoSucursal: string;
  IdZona: number;
  IdEstado: number;
  IdMunicipio: number;
  Latitud: string;
  Longitud: string;
  estado: number;
  Telefono: string | null;
  ext: string | null;
  Direccion: string | null;
}

interface HorarioSucursal {
  idHorarioSucursal?: number;
  idcentro: string;
  HorarioPublico: string | null;
  HorarioInterno: string | null;
  Detalle: string | null;
}

interface AgendaEmergencia {
  idAgendaEmergencia?: number;
  IdEstado: number;
  IdMunicipio: number;
  IdTipoServicio: string;
  Nombre: string;
  Telefono1: string | null;
  Telefono2: string | null;
  Detalle: string | null;
}

interface Estado {
  IdEstado: number;
  Estado: string;
}

interface Municipio {
  idMunicipios: number;
  Municipio: string;
}

interface TipoServicioEmergencia {
  idTipoServicioEmergencia: string;
  TipoServicioEmergencia: string;
  Descripción: string;
}

interface Cargo {
  idCargo: string;
  Cargo: string;
}

interface PersonalOperaciones {
  idPersonalOperaciones?: number;
  Nombre: string;
  Telefono: string;
  Correo: string;
  IdCargo: string;
  Detalle: string | null;
  Estatus: number; // 1=Activo, 0=Inactivo
}

export default function SucursalesPage() {
  const router = useRouter();
  const { selectedYear } = useYear();
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedZona, setSelectedZona] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('');
  const [selectedTipoSucursal, setSelectedTipoSucursal] = useState('');
  const [showOnlyActives, setShowOnlyActives] = useState(false);
  const [showOnlyWithSiniestros, setShowOnlyWithSiniestros] = useState(false);
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(25);
  
  // Modal detalle sucursal
  const [modalDetalleOpen, setModalDetalleOpen] = useState(false);
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState<string>('');

  // Modal editar sucursal
  const [modalEditarOpen, setModalEditarOpen] = useState(false);
  const [sucursalEditar, setSucursalEditar] = useState<SucursalDetallada | null>(null);
  const [horarioEditar, setHorarioEditar] = useState<HorarioSucursal | null>(null);
  const [loadingEditar, setLoadingEditar] = useState(false);
  const [savingEditar, setSavingEditar] = useState(false);

  // Listas para agenda de emergencia
  const [estados, setEstados] = useState<Estado[]>([]);
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [municipiosFiltrados, setMunicipiosFiltrados] = useState<Municipio[]>([]);
  const [tiposServicio, setTiposServicio] = useState<TipoServicioEmergencia[]>([]);
  const [agendasEmergencia, setAgendasEmergencia] = useState<AgendaEmergencia[]>([]);
  const [nuevaAgenda, setNuevaAgenda] = useState<AgendaEmergencia>({
    IdEstado: 0,
    IdMunicipio: 0,
    IdTipoServicio: '',
    Nombre: '',
    Telefono1: '',
    Telefono2: '',
    Detalle: ''
  });

  // Listas para personal de operaciones
  const [cargos, setCargos] = useState<Cargo[]>([]);
  const [personalOperaciones, setPersonalOperaciones] = useState<PersonalOperaciones[]>([]);
  const [personalAsignado, setPersonalAsignado] = useState<PersonalOperaciones[]>([]);
  const [nuevoPersonal, setNuevoPersonal] = useState<PersonalOperaciones>({
    Nombre: '',
    Telefono: '',
    Correo: '',
    IdCargo: '',
    Detalle: '',
    Estatus: 1
  });
  const [modoAsignarExistente, setModoAsignarExistente] = useState(false);
  const [personalSeleccionado, setPersonalSeleccionado] = useState<number>(0);
  const [editandoPersonal, setEditandoPersonal] = useState<PersonalOperaciones | null>(null);
  const [modalAsignacionMasiva, setModalAsignacionMasiva] = useState(false);
  const [personalParaAsignacionMasiva, setPersonalParaAsignacionMasiva] = useState<number>(0);
  const [sucursalesSeleccionadas, setSucursalesSeleccionadas] = useState<string[]>([]);

  // Estados para controlar secciones colapsables del modal
  const [seccionExpandida, setSeccionExpandida] = useState({
    contacto: false,
    horarios: false,
    agenda: false,
    personal: false
  });

  // Verificar autenticación al cargar
  useEffect(() => {
    loadData();
  }, [selectedYear]);

  // Efecto para filtrar municipios cuando cambia el estado seleccionado
  useEffect(() => {
    const cargarMunicipiosPorEstado = async () => {
      console.log('🔍 useEffect ejecutado. Estado seleccionado:', nuevaAgenda.IdEstado);
      
      if (nuevaAgenda.IdEstado && nuevaAgenda.IdEstado !== 0) {
        try {
          const headers = getAuthHeaders();
          if (!headers) {
            console.error('❌ No se pudieron obtener headers de autenticación');
            return;
          }

          const url = `${API_URL}/municipios/estado/${nuevaAgenda.IdEstado}`;
          console.log('📡 Llamando a:', url);
          
          const response = await fetch(url, { headers });

          console.log('📨 Respuesta recibida. Status:', response.status);

          if (response.ok) {
            const data = await response.json();
            console.log('✅ Municipios recibidos:', data.length, 'municipios');
            console.log('📋 Datos:', data);
            setMunicipiosFiltrados(data);
            
            // Resetear el municipio seleccionado si no está en la lista filtrada
            if (nuevaAgenda.IdMunicipio !== 0) {
              const municipioExiste = data.some((m: Municipio) => m.idMunicipios === nuevaAgenda.IdMunicipio);
              if (!municipioExiste) {
                console.log('⚠️ El municipio seleccionado no existe en el nuevo estado, reseteando...');
                setNuevaAgenda(prev => ({ ...prev, IdMunicipio: 0 }));
              }
            }
          } else {
            console.error('❌ Error al cargar municipios filtrados. Status:', response.status);
            const errorText = await response.text();
            console.error('Error:', errorText);
            setMunicipiosFiltrados([]);
          }
        } catch (error) {
          console.error('💥 Error en catch:', error);
          setMunicipiosFiltrados([]);
        }
      } else {
        console.log('ℹ️ No hay estado seleccionado, usando todos los municipios');
        // Si no hay estado seleccionado, limpiar la lista
        setMunicipiosFiltrados([]);
      }
    };

    cargarMunicipiosPorEstado();
  }, [nuevaAgenda.IdEstado]);

  const getAuthHeaders = () => {
    const authHeader = getAuthHeader();
    if (!authHeader) {
      console.error('❌ No hay credenciales de autenticación disponibles');
      // Redirigir a login si no hay auth
      router.push('/login');
      return null;
    }
    
    return {
      'Authorization': authHeader,
      'Content-Type': 'application/json'
    };
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🏢 Cargando datos de sucursales...');
      console.log(`📅 Filtrando por año: ${selectedYear}`);

      // Usar apiFetch que maneja automáticamente el refresh de tokens
      const sucursalesResponse = await apiFetch(`${API_URL}/vista_sucursales?anio=${selectedYear}`, {
        signal: AbortSignal.timeout(10000)
      });

      console.log('📡 Respuesta recibida:', sucursalesResponse.status, sucursalesResponse.statusText);

      if (!sucursalesResponse.ok) {
        if (sucursalesResponse.status === 401) {
          console.error('🔐 Error 401: Sesión expirada');
          setError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
          setTimeout(() => router.push('/login'), 2000);
          return;
        }
        throw new Error(`Error cargando sucursales: ${sucursalesResponse.status}`);
      }

      const sucursalesData = await sucursalesResponse.json();
      setSucursales(sucursalesData.data || []);

      console.log('✅ Datos de sucursales cargados exitosamente');

    } catch (err: any) {
      console.error('❌ Error cargando datos de sucursales:', err);
      
      // Si es un error de red (backend apagado)
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        console.error('🔴 Backend no disponible');
        setError('Servidor no disponible. Por favor, verifica que el backend esté activo.');
        return;
      }
      
      // Si es timeout
      if (err.name === 'TimeoutError') {
        console.error('⏰ Timeout del servidor');
        setError('El servidor no responde. Por favor, intenta de nuevo.');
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

  const handleVerDetalle = (idCentro: string) => {
    setSucursalSeleccionada(idCentro);
    setModalDetalleOpen(true);
  };

  const handleEditar = async (idCentro: string) => {
    setLoadingEditar(true);
    setModalEditarOpen(true);
    
    // Resetear secciones del accordion (todas cerradas al abrir)
    setSeccionExpandida({
      contacto: false,
      horarios: false,
      agenda: false,
      personal: false
    });
    
    try {
      const headers = getAuthHeaders();
      if (!headers) {
        alert('Error de autenticación');
        setModalEditarOpen(false);
        return;
      }

      // Cargar datos detallados de la sucursal
      const sucursalResponse = await fetch(`${API_URL}/sucursales/${idCentro}`, {
        headers
      });

      if (!sucursalResponse.ok) {
        throw new Error('Error al cargar datos de la sucursal');
      }

      const sucursalData = await sucursalResponse.json();
      console.log('📋 Datos de sucursal cargados:', sucursalData);
      setSucursalEditar(sucursalData);

      // Cargar horario de la sucursal
      try {
        const horarioResponse = await fetch(`${API_URL}/horariosucursal/${idCentro}`, {
          headers
        });

        if (horarioResponse.ok) {
          const horarioData = await horarioResponse.json();
          console.log('🕐 Datos de horario cargados:', horarioData);
          setHorarioEditar(horarioData);
        } else {
          // Si no existe horario, inicializar vacío
          console.log('ℹ️ No se encontró horario, inicializando vacío');
          setHorarioEditar({
            idcentro: idCentro,
            HorarioPublico: '',
            HorarioInterno: '',
            Detalle: ''
          });
        }
      } catch (err) {
        console.log('⚠️ No se encontró horario para esta sucursal');
        setHorarioEditar({
          idcentro: idCentro,
          HorarioPublico: '',
          HorarioInterno: '',
          Detalle: ''
        });
      }

      // Cargar opciones para agenda de emergencia
      try {
        const [estadosRes, municipiosRes, tiposServicioRes] = await Promise.all([
          fetch(`${API_URL}/estados`, { headers }),
          fetch(`${API_URL}/municipios`, { headers }),
          fetch(`${API_URL}/tiposservicioemergencia`, { headers })
        ]);

        if (estadosRes.ok) {
          const estadosData = await estadosRes.json();
          setEstados(estadosData);
        }
        if (municipiosRes.ok) {
          const municipiosData = await municipiosRes.json();
          setMunicipios(municipiosData);
        }
        if (tiposServicioRes.ok) {
          const tiposServicioData = await tiposServicioRes.json();
          setTiposServicio(tiposServicioData);
        }
      } catch (err) {
        console.log('⚠️ Error cargando opciones de agenda:', err);
      }

      // Cargar agendas de emergencia de la sucursal
      try {
        console.log(`🔍 Buscando agendas para Estado: ${sucursalData.IdEstado}, Municipio: ${sucursalData.IdMunicipio}`);
        const agendasResponse = await fetch(
          `${API_URL}/agendaemergencia/sucursal/${sucursalData.IdEstado}/${sucursalData.IdMunicipio}`,
          { headers }
        );

        if (agendasResponse.ok) {
          const agendasData = await agendasResponse.json();
          console.log('🚨 Agendas de emergencia cargadas:', agendasData);
          console.log('📊 Cantidad de agendas:', agendasData.length);
          setAgendasEmergencia(agendasData);
        } else {
          console.log('⚠️ Error en respuesta de agendas:', agendasResponse.status);
          setAgendasEmergencia([]);
        }
      } catch (err) {
        console.log('❌ Error al cargar agendas de emergencia:', err);
        setAgendasEmergencia([]);
      }

      // Cargar cargos para el combobox
      try {
        const cargosResponse = await fetch(`${API_URL}/cargos`, { headers });
        if (cargosResponse.ok) {
          const cargosData = await cargosResponse.json();
          setCargos(cargosData);
        }
      } catch (err) {
        console.log('⚠️ Error cargando cargos:', err);
      }

      // Cargar personal operaciones disponible
      try {
        const personalResponse = await fetch(`${API_URL}/personaloperaciones`, { headers });
        if (personalResponse.ok) {
          const personalData = await personalResponse.json();
          setPersonalOperaciones(personalData);
        }
      } catch (err) {
        console.log('⚠️ Error cargando personal operaciones:', err);
      }

      // Cargar personal asignado a esta sucursal
      try {
        const personalAsignadoResponse = await fetch(
          `${API_URL}/personaloperaciones/sucursal/${idCentro}`,
          { headers }
        );
        if (personalAsignadoResponse.ok) {
          const personalAsignadoData = await personalAsignadoResponse.json();
          console.log('👥 Personal asignado cargado:', personalAsignadoData);
          setPersonalAsignado(personalAsignadoData);
        }
      } catch (err) {
        console.log('ℹ️ No se encontró personal asignado');
        setPersonalAsignado([]);
      }

    } catch (err: any) {
      console.error('Error cargando datos para editar:', err);
      alert(err.message || 'Error al cargar los datos');
      setModalEditarOpen(false);
    } finally {
      setLoadingEditar(false);
    }
  };

  const handleGuardarEdicion = async () => {
    if (!sucursalEditar) return;

    setSavingEditar(true);
    try {
      const headers = getAuthHeaders();
      if (!headers) {
        throw new Error('Error de autenticación');
      }

      // Guardar datos de la sucursal
      const sucursalResponse = await fetch(`${API_URL}/sucursales/${sucursalEditar.IdCentro}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          Telefono: sucursalEditar.Telefono,
          ext: sucursalEditar.ext,
          Direccion: sucursalEditar.Direccion,
          estado: sucursalEditar.estado
        })
      });

      if (!sucursalResponse.ok) {
        throw new Error('Error al guardar datos de la sucursal');
      }

      // Guardar horario de la sucursal
      if (horarioEditar) {
        const horarioMethod = horarioEditar.idHorarioSucursal ? 'PUT' : 'POST';
        const horarioUrl = horarioEditar.idHorarioSucursal 
          ? `${API_URL}/horariosucursal/${horarioEditar.idHorarioSucursal}`
          : `${API_URL}/horariosucursal`;

        const horarioResponse = await fetch(horarioUrl, {
          method: horarioMethod,
          headers,
          body: JSON.stringify({
            idcentro: horarioEditar.idcentro,
            HorarioPublico: horarioEditar.HorarioPublico,
            HorarioInterno: horarioEditar.HorarioInterno,
            Detalle: horarioEditar.Detalle
          })
        });

        if (!horarioResponse.ok) {
          console.warn('Error al guardar horario, pero sucursal guardada correctamente');
        }
      }

      alert('✅ Datos actualizados correctamente');
      setModalEditarOpen(false);
      setSucursalEditar(null);
      setHorarioEditar(null);
      await loadData(); // Recargar datos

    } catch (err: any) {
      console.error('Error guardando edición:', err);
      alert(err.message || 'Error al guardar los datos');
    } finally {
      setSavingEditar(false);
    }
  };

  // ========================
  // Funciones para Agenda de Emergencia
  // ========================

  const handleAgregarAgenda = async () => {
    // Validar campos requeridos
    if (!nuevaAgenda.IdEstado || !nuevaAgenda.IdMunicipio || !nuevaAgenda.IdTipoServicio || !nuevaAgenda.Nombre.trim()) {
      alert('Por favor complete todos los campos requeridos');
      return;
    }

    try {
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) {
        alert('Error de autenticación');
        return;
      }

      const { username, password } = JSON.parse(authData);
      const headers = {
        'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
        'Content-Type': 'application/json'
      };

      const response = await fetch(`${API_URL}/agendaemergencia`, {
        method: 'POST',
        headers,
        body: JSON.stringify(nuevaAgenda)
      });

      if (!response.ok) {
        throw new Error('Error al crear la agenda de emergencia');
      }

      // Recargar las agendas
      if (sucursalEditar) {
        const agendasResponse = await fetch(
          `${API_URL}/agendaemergencia/sucursal/${sucursalEditar.IdEstado}/${sucursalEditar.IdMunicipio}`,
          { headers }
        );
        if (agendasResponse.ok) {
          const agendasData = await agendasResponse.json();
          setAgendasEmergencia(agendasData);
        }
      }

      // Resetear formulario
      setNuevaAgenda({
        IdEstado: 0,
        IdMunicipio: 0,
        IdTipoServicio: '',
        Nombre: '',
        Telefono1: '',
        Telefono2: '',
        Detalle: ''
      });

      alert('✅ Contacto de emergencia agregado correctamente');
    } catch (err) {
      console.error('Error agregando agenda:', err);
      alert('Error al agregar el contacto de emergencia');
    }
  };

  const handleEliminarAgenda = async (idAgenda: number) => {
    if (!confirm('¿Está seguro de eliminar este contacto de emergencia?')) {
      return;
    }

    try {
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) {
        alert('Error de autenticación');
        return;
      }

      const { username, password } = JSON.parse(authData);
      const headers = {
        'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
        'Content-Type': 'application/json'
      };

      const response = await fetch(`${API_URL}/agendaemergencia/${idAgenda}`, {
        method: 'DELETE',
        headers
      });

      if (!response.ok) {
        throw new Error('Error al eliminar la agenda de emergencia');
      }

      // Recargar las agendas
      if (sucursalEditar) {
        const agendasResponse = await fetch(
          `${API_URL}/agendaemergencia/sucursal/${sucursalEditar.IdEstado}/${sucursalEditar.IdMunicipio}`,
          { headers }
        );
        if (agendasResponse.ok) {
          const agendasData = await agendasResponse.json();
          setAgendasEmergencia(agendasData);
        }
      }

      alert('✅ Contacto de emergencia eliminado correctamente');
    } catch (err) {
      console.error('Error eliminando agenda:', err);
      alert('Error al eliminar el contacto de emergencia');
    }
  };

  // ========================
  // Funciones para Personal de Operaciones
  // ========================

  const handleAgregarPersonal = async () => {
    // Validar campos requeridos
    if (!nuevoPersonal.Nombre.trim() || !nuevoPersonal.Telefono.trim() || !nuevoPersonal.Correo.trim() || !nuevoPersonal.IdCargo) {
      alert('Por favor complete todos los campos requeridos');
      return;
    }

    try {
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) {
        alert('Error de autenticación');
        return;
      }

      const { username, password } = JSON.parse(authData);
      const headers = {
        'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
        'Content-Type': 'application/json'
      };

      // Crear personal
      const response = await fetch(`${API_URL}/personaloperaciones`, {
        method: 'POST',
        headers,
        body: JSON.stringify(nuevoPersonal)
      });

      if (!response.ok) {
        throw new Error('Error al crear el personal');
      }

      const data = await response.json();

      // Asignar automáticamente a la sucursal actual
      if (sucursalEditar) {
        await fetch(`${API_URL}/personalsucursales/asignar`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            IdCentro: sucursalEditar.IdCentro,
            IdPersonalOperaciones: data.idPersonalOperaciones
          })
        });
      }

      // Recargar personal asignado
      if (sucursalEditar) {
        const personalAsignadoResponse = await fetch(
          `${API_URL}/personaloperaciones/sucursal/${sucursalEditar.IdCentro}`,
          { headers }
        );
        if (personalAsignadoResponse.ok) {
          const personalAsignadoData = await personalAsignadoResponse.json();
          setPersonalAsignado(personalAsignadoData);
        }
      }

      // Resetear formulario
      setNuevoPersonal({
        Nombre: '',
        Telefono: '',
        Correo: '',
        IdCargo: '',
        Detalle: '',
        Estatus: 1
      });

      alert('✅ Personal agregado y asignado correctamente');
    } catch (err) {
      console.error('Error agregando personal:', err);
      alert('Error al agregar el personal');
    }
  };

  const handleAsignarPersonalExistente = async () => {
    if (!personalSeleccionado || !sucursalEditar) {
      alert('Seleccione un personal');
      return;
    }

    try {
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) {
        alert('Error de autenticación');
        return;
      }

      const { username, password } = JSON.parse(authData);
      const headers = {
        'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
        'Content-Type': 'application/json'
      };

      const response = await fetch(`${API_URL}/personalsucursales/asignar`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          IdCentro: sucursalEditar.IdCentro,
          IdPersonalOperaciones: personalSeleccionado
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Error al asignar personal');
      }

      // Recargar personal asignado
      const personalAsignadoResponse = await fetch(
        `${API_URL}/personaloperaciones/sucursal/${sucursalEditar.IdCentro}`,
        { headers }
      );
      if (personalAsignadoResponse.ok) {
        const personalAsignadoData = await personalAsignadoResponse.json();
        setPersonalAsignado(personalAsignadoData);
      }

      setPersonalSeleccionado(0);
      setModoAsignarExistente(false);
      alert('✅ Personal asignado correctamente');
    } catch (err: any) {
      console.error('Error asignando personal:', err);
      alert(err.message || 'Error al asignar el personal');
    }
  };

  const handleDesasignarPersonal = async (idPersonal: number) => {
    if (!confirm('¿Está seguro de desasignar este personal de la sucursal?')) {
      return;
    }

    try {
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) {
        alert('Error de autenticación');
        return;
      }

      const { username, password } = JSON.parse(authData);
      const headers = {
        'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
        'Content-Type': 'application/json'
      };

      if (!sucursalEditar) return;

      const response = await fetch(
        `${API_URL}/personalsucursales/desasignar/${sucursalEditar.IdCentro}/${idPersonal}`,
        {
          method: 'DELETE',
          headers
        }
      );

      if (!response.ok) {
        throw new Error('Error al desasignar personal');
      }

      // Recargar personal asignado
      const personalAsignadoResponse = await fetch(
        `${API_URL}/personaloperaciones/sucursal/${sucursalEditar.IdCentro}`,
        { headers }
      );
      if (personalAsignadoResponse.ok) {
        const personalAsignadoData = await personalAsignadoResponse.json();
        setPersonalAsignado(personalAsignadoData);
      }

      alert('✅ Personal desasignado correctamente');
    } catch (err) {
      console.error('Error desasignando personal:', err);
      alert('Error al desasignar el personal');
    }
  };

  const handleEditarPersonal = (personal: PersonalOperaciones) => {
    setEditandoPersonal({...personal});
    setModoAsignarExistente(false); // Cambia a modo crear para mostrar el formulario
  };

  const handleGuardarEdicionPersonal = async () => {
    if (!editandoPersonal?.idPersonalOperaciones) return;

    // Validar campos requeridos
    if (!editandoPersonal.Nombre.trim() || !editandoPersonal.Telefono.trim() || !editandoPersonal.Correo.trim() || !editandoPersonal.IdCargo) {
      alert('Por favor complete todos los campos requeridos');
      return;
    }

    try {
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) {
        alert('Error de autenticación');
        return;
      }

      const { username, password } = JSON.parse(authData);
      const headers = {
        'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
        'Content-Type': 'application/json'
      };

      const response = await fetch(`${API_URL}/personaloperaciones/${editandoPersonal.idPersonalOperaciones}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(editandoPersonal)
      });

      if (!response.ok) {
        throw new Error('Error al actualizar el personal');
      }

      // Recargar personal asignado
      if (sucursalEditar) {
        const personalAsignadoResponse = await fetch(
          `${API_URL}/personaloperaciones/sucursal/${sucursalEditar.IdCentro}`,
          { headers }
        );
        if (personalAsignadoResponse.ok) {
          const personalAsignadoData = await personalAsignadoResponse.json();
          setPersonalAsignado(personalAsignadoData);
        }
      }

      // Recargar lista completa de personal
      const personalResponse = await fetch(`${API_URL}/personaloperaciones`, { headers });
      if (personalResponse.ok) {
        const personalData = await personalResponse.json();
        setPersonalOperaciones(personalData);
      }

      setEditandoPersonal(null);
      alert('✅ Personal actualizado correctamente');
    } catch (err) {
      console.error('Error actualizando personal:', err);
      alert('Error al actualizar el personal');
    }
  };

  const handleCancelarEdicionPersonal = () => {
    setEditandoPersonal(null);
  };

  const handleAbrirAsignacionMasiva = () => {
    setModalAsignacionMasiva(true);
    setSucursalesSeleccionadas([]);
    setPersonalParaAsignacionMasiva(0);
  };

  const handleAsignacionMasiva = async () => {
    if (!personalParaAsignacionMasiva || sucursalesSeleccionadas.length === 0) {
      alert('Seleccione un personal y al menos una sucursal');
      return;
    }

    try {
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) {
        alert('Error de autenticación');
        return;
      }

      const { username, password } = JSON.parse(authData);
      const headers = {
        'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
        'Content-Type': 'application/json'
      };

      let exitosos = 0;
      let fallidos = 0;
      const errores: string[] = [];

      // Asignar a cada sucursal seleccionada
      for (const idCentro of sucursalesSeleccionadas) {
        try {
          const response = await fetch(`${API_URL}/personalsucursales/asignar`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              IdCentro: idCentro,
              IdPersonalOperaciones: personalParaAsignacionMasiva
            })
          });

          if (response.ok) {
            exitosos++;
          } else {
            const error = await response.json();
            fallidos++;
            errores.push(`${idCentro}: ${error.detail || 'Error'}`);
          }
        } catch (err) {
          fallidos++;
          errores.push(`${idCentro}: Error de conexión`);
        }
      }

      // Mostrar resumen
      let mensaje = `✅ Asignación masiva completada:\n\n`;
      mensaje += `Exitosas: ${exitosos}\n`;
      if (fallidos > 0) {
        mensaje += `Fallidas: ${fallidos}\n\n`;
        if (errores.length > 0 && errores.length <= 5) {
          mensaje += `Errores:\n${errores.join('\n')}`;
        } else if (errores.length > 5) {
          mensaje += `Errores: Ver consola para detalles`;
          console.log('Errores de asignación masiva:', errores);
        }
      }

      alert(mensaje);

      // Recargar personal asignado si estamos en una sucursal
      if (sucursalEditar) {
        const personalAsignadoResponse = await fetch(
          `${API_URL}/personaloperaciones/sucursal/${sucursalEditar.IdCentro}`,
          { headers }
        );
        if (personalAsignadoResponse.ok) {
          const personalAsignadoData = await personalAsignadoResponse.json();
          setPersonalAsignado(personalAsignadoData);
        }
      }

      setModalAsignacionMasiva(false);
      setSucursalesSeleccionadas([]);
      setPersonalParaAsignacionMasiva(0);

    } catch (err) {
      console.error('Error en asignación masiva:', err);
      alert('Error al realizar la asignación masiva');
    }
  };

  const toggleSucursalSeleccionada = (idCentro: string) => {
    setSucursalesSeleccionadas(prev => 
      prev.includes(idCentro)
        ? prev.filter(id => id !== idCentro)
        : [...prev, idCentro]
    );
  };

  const toggleTodasLasSucursales = () => {
    if (sucursalesSeleccionadas.length === sucursales.length) {
      setSucursalesSeleccionadas([]);
    } else {
      setSucursalesSeleccionadas(sucursales.map(s => s.IdCentro));
    }
  };

  const toggleSeccion = (seccion: 'contacto' | 'horarios' | 'agenda' | 'personal') => {
    setSeccionExpandida(prev => ({
      ...prev,
      [seccion]: !prev[seccion]
    }));
  };

  const handleVerUbicacion = async (idCentro: string) => {
    try {
      // Usar apiFetch que maneja automáticamente el refresh de tokens
      const response = await apiFetch(`${API_URL}/sucursal_ubicacion/${idCentro}`, {
        method: 'GET'
      });

      if (!response.ok) {
        if (response.status === 404) {
          alert('No se encontró información de ubicación para esta sucursal');
          return;
        }
        if (response.status === 401) {
          alert('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
          router.push('/login');
          return;
        }
        throw new Error('Error al obtener información de ubicación');
      }

      const data = await response.json();
      
      if (data.success && data.data.link_mymaps) {
        // Abrir el link en una nueva pestaña
        window.open(data.data.link_mymaps, '_blank');
      } else {
        alert('No hay información de ubicación disponible para esta sucursal');
      }

    } catch (error) {
      console.error('Error al obtener ubicación:', error);
      alert('Error al obtener información de ubicación');
    }
  };

  // Filtrar sucursales
  const isSucursalActiva = (s: any) => {
    // Buscar en EstadoActivo (tinyint: 1=activo, 0=inactivo) o fallback a Estado
    const raw = s?.EstadoActivo ?? s?.estado ?? s?.Estado ?? s?.Activo ?? null;
    if (raw === null || raw === undefined) return undefined;
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'number') return raw === 1;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed === '1') return true;
      if (trimmed === '0') return false;
    }
    return undefined;
  };

  const filteredSucursales = sucursales.filter(sucursal => {
    const matchesSearch = sucursal.Sucursales.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         sucursal.IdCentro.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         sucursal.Municipio.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesZona = !selectedZona || sucursal.Zona === selectedZona;
    const matchesEstado = !selectedEstado || sucursal.Estado === selectedEstado;
    const matchesTipoSucursal = !selectedTipoSucursal || sucursal.TipoSucursal === selectedTipoSucursal;

    // Filtrado por estado activo/inactivo si se activó el checkbox
    let matchesActive = true;
    if (showOnlyActives) {
      const activo = isSucursalActiva(sucursal);
      // Si no se puede determinar el estado desde la API asumimos que está activa (no filtrar accidentalmente)
      matchesActive = activo === undefined ? true : activo;
    }

    // Filtrado por sucursales con siniestros
    const matchesWithSiniestros = !showOnlyWithSiniestros || (sucursal.total_siniestros > 0);

    return matchesSearch && matchesZona && matchesEstado && matchesTipoSucursal && matchesActive && matchesWithSiniestros;
  });
    // Ordenar por IdCentro (numérico si es posible)
    filteredSucursales.sort((a, b) => {
      const idA = isNaN(Number(a.IdCentro)) ? a.IdCentro : Number(a.IdCentro);
      const idB = isNaN(Number(b.IdCentro)) ? b.IdCentro : Number(b.IdCentro);
      if (idA < idB) return -1;
      if (idA > idB) return 1;
      return 0;
    });

  // Calcular paginación
  const totalPages = Math.ceil(filteredSucursales.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSucursales = filteredSucursales.slice(startIndex, endIndex);

  // Resetear página actual si se sale del rango
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  // Resetear página cuando cambien los filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedZona, selectedEstado]);

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const handlePageClick = (page: number) => {
    setCurrentPage(page);
  };

  // Obtener listas únicas para los filtros
  const zonasUnicas = Array.from(new Set(sucursales.map(s => s.Zona))).filter(Boolean);
  const estadosUnicos = Array.from(new Set(sucursales.map(s => s.Estado))).filter(Boolean);
  const tiposSucursalUnicos = Array.from(new Set(sucursales.map(s => s.TipoSucursal))).filter(Boolean);

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="space-y-6">
            <Breadcrumbs />
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Gestión de Sucursales</h1>
                <p className="text-gray-600 mt-2">Cargando datos...</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <TableSkeleton rows={25} columns={7} />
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
          <Breadcrumbs />
          
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Gestión de Sucursales</h1>
              <p className="text-gray-600 mt-2">
                {filteredSucursales.length > 0 ? (
                  <>
                    Mostrando {Math.min(startIndex + 1, filteredSucursales.length)} - {Math.min(endIndex, filteredSucursales.length)} de {filteredSucursales.length} sucursales
                    {filteredSucursales.length < sucursales.length && (
                      <span className="text-blue-600"> (filtradas de {sucursales.length} total)</span>
                    )}
                  </>
                ) : (
                  `${filteredSucursales.length} de ${sucursales.length} sucursales registradas`
                )}
              </p>
            </div>
            
            <div className="flex items-center space-x-3">
              {/* Botón de exportación */}
              <ExportButton
                data={filteredSucursales}
                filename="sucursales"
                columns={[
                  { key: 'IdCentro', label: 'ID Centro' },
                  { key: 'Sucursales', label: 'Sucursal' },
                  { key: 'TipoSucursal', label: 'Tipo' },
                  { key: 'Zona', label: 'Zona' },
                  { key: 'Estado', label: 'Estado' },
                  { key: 'Municipio', label: 'Municipio' },
                  { key: 'total_siniestros', label: 'Total Siniestros' },
                  { key: 'monto_perdidas', label: 'Monto Pérdidas' }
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
                  <FiAlertTriangle className="w-5 h-5 text-red-600 mr-2" />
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
              <h3 className="text-lg font-medium text-gray-900">Búsqueda y Filtros</h3>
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
                    placeholder="ID, Nombre o Municipio..."
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 placeholder-gray-600 text-gray-900"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <FiX className="w-4 h-4" />
                    </button>
                  )}
                </div>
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
                  {zonasUnicas.sort().map((zona) => (
                    <option key={zona} value={zona}>
                      {zona}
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
                  {estadosUnicos.sort().map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo de Sucursal
                </label>
                <select
                  value={selectedTipoSucursal}
                  onChange={(e) => setSelectedTipoSucursal(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                >
                  <option value="" className="text-gray-600">Todos los tipos</option>
                  {tiposSucursalUnicos.sort().map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  
                </label>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showOnlyActives}
                      onChange={(e) => setShowOnlyActives(e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                    />
                    <span className="ml-2 text-sm text-gray-700">Activas</span>
                  </label>
                  
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showOnlyWithSiniestros}
                      onChange={(e) => setShowOnlyWithSiniestros(e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                    />
                    <span className="ml-2 text-sm text-gray-700">Con siniestros</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Chips de filtros activos */}
          {(selectedZona || selectedEstado || selectedTipoSucursal || showOnlyActives || showOnlyWithSiniestros) && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-gray-600">Filtros activos:</span>
              {selectedZona && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  Zona {selectedZona}
                  <button onClick={() => setSelectedZona('')} className="hover:text-blue-900">
                    <FiX className="w-3 h-3" />
                  </button>
                </span>
              )}
              {selectedEstado && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  {selectedEstado}
                  <button onClick={() => setSelectedEstado('')} className="hover:text-blue-900">
                    <FiX className="w-3 h-3" />
                  </button>
                </span>
              )}
              {selectedTipoSucursal && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  {selectedTipoSucursal}
                  <button onClick={() => setSelectedTipoSucursal('')} className="hover:text-blue-900">
                    <FiX className="w-3 h-3" />
                  </button>
                </span>
              )}
              {showOnlyActives && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  Activas
                  <button onClick={() => setShowOnlyActives(false)} className="hover:text-blue-900">
                    <FiX className="w-3 h-3" />
                  </button>
                </span>
              )}
              {showOnlyWithSiniestros && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  Con siniestros
                  <button onClick={() => setShowOnlyWithSiniestros(false)} className="hover:text-blue-900">
                    <FiX className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Panel de filtros antiguo - REMOVIDO */}
          <div className="hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                    placeholder="ID Centro o nombre..."
                    className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 placeholder-gray-600 text-gray-900"
                  />
                </div>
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
                  {[...new Set(sucursales.map(s => s.Zona))].sort().map((zona) => (
                    <option key={zona} value={zona}>
                      Zona {zona}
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
                  {[...new Set(sucursales.map(s => s.Estado))].sort().map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-3">
                <label className="inline-flex items-center">
                  <input
                    type="checkbox"
                    checked={showOnlyActives}
                    onChange={(e) => setShowOnlyActives(e.target.checked)}
                    className="form-checkbox h-4 w-4 text-blue-600"
                  />
                  <span className="ml-2 text-sm text-gray-700">Activas</span>
                </label>
                
                <label className="inline-flex items-center">
                  <input
                    type="checkbox"
                    checked={showOnlyWithSiniestros}
                    onChange={(e) => setShowOnlyWithSiniestros(e.target.checked)}
                    className="form-checkbox h-4 w-4 text-blue-600"
                  />
                  <span className="ml-2 text-sm text-gray-700">Con siniestros</span>
                </label>
              </div>
            </div>
          </div>
          {/* FIN de panel antiguo oculto */}

          {/* Lista de Sucursales */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                Sucursales ({filteredSucursales.length})
              </h3>
            </div>
            
            {paginatedSucursales.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ID Centro
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Sucursal
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tipo
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ubicación
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Siniestros
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Monto Pérdidas
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {paginatedSucursales.map((sucursal) => (
                      <tr key={sucursal.IdCentro} className="hover:bg-gray-50">
                        <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {sucursal.IdCentro}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-900">
                          <div className="flex items-center">
                            <FiHome className="w-4 h-4 text-gray-400 mr-2" />
                            {sucursal.Sucursales}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-500">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                            {sucursal.TipoSucursal}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-500">
                          <div>
                            <div className="flex items-center">
                              <FiMapPin className="w-3 h-3 text-gray-400 mr-1" />
                              {sucursal.Municipio}
                            </div>
                            <div className="text-xs text-gray-400 mt-1 flex items-center space-x-2">
                              <div>{sucursal.Estado} - Zona {sucursal.Zona}</div>
                              {/* Badge de estado */}
                              {(() => {
                                const activo = isSucursalActiva(sucursal);
                                if (activo === true) {
                                  return (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                      Activa
                                    </span>
                                  );
                                } else if (activo === false) {
                                  return (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                      Inactiva
                                    </span>
                                  );
                                } else {
                                  return (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                      ND
                                    </span>
                                  );
                                }
                              })()}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-center">
                          <div className="flex items-center justify-center">
                            <FiAlertTriangle className={`w-4 h-4 mr-2 ${
                              sucursal.total_siniestros > 0 ? 'text-red-500' : 'text-gray-400'
                            }`} />
                            <span className={`font-medium ${
                              sucursal.total_siniestros > 0 ? 'text-red-600' : 'text-gray-500'
                            }`}>
                              {sucursal.total_siniestros}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-right">
                          <div className={`font-medium ${
                            sucursal.monto_perdidas > 0 ? 'text-red-600' : 'text-gray-500'
                          }`}>
                            ${sucursal.monto_perdidas.toLocaleString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            <button 
                              className="text-blue-600 hover:text-blue-900" 
                              title="Ver detalles"
                              onClick={() => handleVerDetalle(sucursal.IdCentro)}
                            >
                              <FiEye className="w-4 h-4" />
                            </button>
                            <button 
                              className="text-green-600 hover:text-green-900" 
                              title="Editar"
                              onClick={() => handleEditar(sucursal.IdCentro)}
                            >
                              <FiEdit3 className="w-4 h-4" />
                            </button>
                            <button 
                              className="text-purple-600 hover:text-purple-900" 
                              title="Ver ubicación"
                              onClick={() => handleVerUbicacion(sucursal.IdCentro)}
                            >
                              <FiMapPin className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <FiHome className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No se encontraron sucursales
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {sucursales.length === 0 
                    ? 'No hay sucursales registradas' 
                    : 'Intenta ajustar los filtros de búsqueda'
                  }
                </p>
              </div>
            )}
          </div>

          {/* Controles de paginación */}
          {filteredSucursales.length > itemsPerPage && (
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Mostrando {startIndex + 1} a {Math.min(endIndex, filteredSucursales.length)} de {filteredSucursales.length} sucursales
                </div>
                
                <div className="flex items-center space-x-2">
                  {/* Botón anterior */}
                  <button
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1}
                    className={`px-3 py-2 rounded-md text-sm font-medium flex items-center space-x-1 ${
                      currentPage === 1 
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                        : 'bg-white border text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <FiChevronLeft className="w-4 h-4" />
                    <span>Anterior</span>
                  </button>

                  {/* Números de página */}
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNumber;
                      if (totalPages <= 5) {
                        pageNumber = i + 1;
                      } else if (currentPage <= 3) {
                        pageNumber = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNumber = totalPages - 4 + i;
                      } else {
                        pageNumber = currentPage - 2 + i;
                      }

                      return (
                        <button
                          key={pageNumber}
                          onClick={() => handlePageClick(pageNumber)}
                          className={`px-3 py-2 rounded-md text-sm font-medium ${
                            currentPage === pageNumber
                              ? 'bg-blue-600 text-white'
                              : 'bg-white border text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {pageNumber}
                        </button>
                      );
                    })}
                  </div>

                  {/* Botón siguiente */}
                  <button
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className={`px-3 py-2 rounded-md text-sm font-medium flex items-center space-x-1 ${
                      currentPage === totalPages 
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                        : 'bg-white border text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span>Siguiente</span>
                    <FiChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Estadísticas por zona */}
          {filteredSucursales.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-blue-600">
                  {filteredSucursales.length}
                </div>
                <div className="text-sm text-gray-600">Total filtradas</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-green-600">
                  {filteredSucursales.filter((s) => s.total_siniestros > 0).length}
                </div>
                <div className="text-sm text-gray-600">Sucursales con siniestros</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-orange-600">
                  {filteredSucursales.reduce((total, s) => total + s.total_siniestros, 0)}
                </div>
                <div className="text-sm text-gray-600">Siniestros Total</div>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <div className="text-2xl font-bold text-red-600">
                  ${filteredSucursales.reduce((total, s) => total + s.monto_perdidas, 0).toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Pérdidas Total</div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Detalle Sucursal */}
        <ModalDetalleSucursal
          isOpen={modalDetalleOpen}
          onClose={() => setModalDetalleOpen(false)}
          idCentro={sucursalSeleccionada}
        />

        {/* Modal Editar Sucursal */}
        {modalEditarOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => {
              setModalEditarOpen(false);
              setSucursalEditar(null);
              setHorarioEditar(null);
            }}
          >
            <div 
              className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-blue-600 text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <FiEdit3 className="w-6 h-6" />
                  <div>
                    <h2 className="text-xl font-bold">Editar Sucursal</h2>
                    <p className="text-blue-100">{sucursalEditar?.IdCentro} - {sucursalEditar?.Sucursales}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setModalEditarOpen(false);
                    setSucursalEditar(null);
                    setHorarioEditar(null);
                  }}
                  className="text-blue-100 hover:text-white transition-colors"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>

              {/* Content */}
              {loadingEditar ? (
                <div className="flex items-center justify-center py-12">
                  <FiRefreshCw className="animate-spin h-8 w-8 text-blue-600 mr-3" />
                  <span className="text-gray-600">Cargando datos...</span>
                </div>
              ) : (
                <div className="overflow-y-auto max-h-[calc(90vh-160px)]">
                  <div className="p-6">
                    {/* Accordion: Sección 1 - Datos de Contacto */}
                    <div className="mb-2">
                      <button
                        onClick={() => toggleSeccion('contacto')}
                        className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                      >
                        <div className="flex items-center">
                          <FiMapPin className="mr-3 text-blue-600" />
                          <span className="text-lg font-semibold text-gray-800">Datos de Contacto y Ubicación</span>
                        </div>
                        {seccionExpandida.contacto ? (
                          <FiChevronUp className="text-gray-600" />
                        ) : (
                          <FiChevronDown className="text-gray-600" />
                        )}
                      </button>
                      
                      {seccionExpandida.contacto && (
                        <div className="mt-3 p-4 border border-gray-200 rounded-lg bg-white">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Teléfono
                        </label>
                        <input
                          type="text"
                          value={sucursalEditar?.Telefono || ''}
                          onChange={(e) => setSucursalEditar(prev => prev ? {...prev, Telefono: e.target.value} : null)}
                          placeholder="10 dígitos"
                          maxLength={10}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Extensión
                        </label>
                        <input
                          type="text"
                          value={sucursalEditar?.ext || ''}
                          onChange={(e) => setSucursalEditar(prev => prev ? {...prev, ext: e.target.value} : null)}
                          placeholder="Ext"
                          maxLength={4}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Dirección
                        </label>
                        <textarea
                          value={sucursalEditar?.Direccion || ''}
                          onChange={(e) => setSucursalEditar(prev => prev ? {...prev, Direccion: e.target.value} : null)}
                          placeholder="Dirección completa"
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Estado de la Sucursal
                        </label>
                        <select
                          value={sucursalEditar?.estado ?? 1}
                          onChange={(e) => setSucursalEditar(prev => prev ? {...prev, estado: parseInt(e.target.value)} : null)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        >
                          <option value={1}>Activa</option>
                          <option value={0}>Inactiva</option>
                        </select>
                      </div>
                    </div>
                        </div>
                      )}
                    </div>

                  {/* Accordion: Sección 2 - Horarios */}
                  <div className="mb-2">
                    <button
                      onClick={() => toggleSeccion('horarios')}
                      className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                    >
                      <div className="flex items-center">
                        <FiClock className="mr-3 text-blue-600" />
                        <span className="text-lg font-semibold text-gray-800">Horarios de Sucursal</span>
                      </div>
                      {seccionExpandida.horarios ? (
                        <FiChevronUp className="text-gray-600" />
                      ) : (
                        <FiChevronDown className="text-gray-600" />
                      )}
                    </button>

                    {seccionExpandida.horarios && (
                      <div className="mt-3 p-4 border border-gray-200 rounded-lg bg-white">
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Horario Público
                        </label>
                        <input
                          type="text"
                          value={horarioEditar?.HorarioPublico || ''}
                          onChange={(e) => setHorarioEditar(prev => prev ? {...prev, HorarioPublico: e.target.value} : null)}
                          placeholder="Ej: Lun-Vie 9:00-18:00, Sáb 9:00-14:00"
                          maxLength={110}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Horario Interno
                        </label>
                        <input
                          type="text"
                          value={horarioEditar?.HorarioInterno || ''}
                          onChange={(e) => setHorarioEditar(prev => prev ? {...prev, HorarioInterno: e.target.value} : null)}
                          placeholder="Ej: Lun-Vie 8:00-19:00"
                          maxLength={110}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Detalle de Horarios
                        </label>
                        <textarea
                          value={horarioEditar?.Detalle || ''}
                          onChange={(e) => setHorarioEditar(prev => prev ? {...prev, Detalle: e.target.value} : null)}
                          placeholder="Notas adicionales sobre horarios"
                          rows={2}
                          maxLength={110}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        />
                      </div>
                    </div>
                      </div>
                    )}
                  </div>

                  {/* Accordion: Sección 3 - Agenda de Emergencia */}
                  <div className="mb-2">
                    <button
                      onClick={() => toggleSeccion('agenda')}
                      className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                    >
                      <div className="flex items-center">
                        <FiAlertTriangle className="mr-3 text-blue-600" />
                        <span className="text-lg font-semibold text-gray-800">Agenda de Emergencia</span>
                      </div>
                      {seccionExpandida.agenda ? (
                        <FiChevronUp className="text-gray-600" />
                      ) : (
                        <FiChevronDown className="text-gray-600" />
                      )}
                    </button>

                    {seccionExpandida.agenda && (
                      <div className="mt-3 p-4 border border-gray-200 rounded-lg bg-white">
                    
                    {/* Formulario para agregar nueva agenda */}
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                      <h5 className="text-sm font-semibold text-gray-700 mb-3">Agregar Contacto de Emergencia</h5>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Estado *
                          </label>
                          <select
                            value={nuevaAgenda.IdEstado}
                            onChange={(e) => {
                              const nuevoEstado = parseInt(e.target.value);
                              setNuevaAgenda(prev => ({
                                ...prev, 
                                IdEstado: nuevoEstado,
                                IdMunicipio: 0 // Resetear municipio al cambiar estado
                              }));
                            }}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                          >
                            <option value={0}>Seleccione un estado</option>
                            {estados.map((estado) => (
                              <option key={estado.IdEstado} value={estado.IdEstado}>
                                {estado.Estado}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Municipio * {nuevaAgenda.IdEstado !== 0 && (
                              <span className="text-gray-500 text-xs">
                                ({municipiosFiltrados.length} disponibles)
                              </span>
                            )}
                          </label>
                          <select
                            value={nuevaAgenda.IdMunicipio}
                            onChange={(e) => {
                              const valor = parseInt(e.target.value);
                              console.log('🏘️ Municipio seleccionado:', valor);
                              setNuevaAgenda(prev => ({...prev, IdMunicipio: valor}));
                            }}
                            disabled={!nuevaAgenda.IdEstado || nuevaAgenda.IdEstado === 0}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 disabled:bg-gray-100 disabled:cursor-not-allowed"
                          >
                            <option value={0}>
                              {!nuevaAgenda.IdEstado || nuevaAgenda.IdEstado === 0 
                                ? 'Primero seleccione un estado' 
                                : municipiosFiltrados.length === 0
                                  ? 'No hay municipios disponibles'
                                  : 'Seleccione un municipio'}
                            </option>
                            {municipiosFiltrados.map((municipio) => (
                              <option key={municipio.idMunicipios} value={municipio.idMunicipios}>
                                {municipio.Municipio}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Tipo de Servicio *
                          </label>
                          <select
                            value={nuevaAgenda.IdTipoServicio}
                            onChange={(e) => setNuevaAgenda(prev => ({...prev, IdTipoServicio: e.target.value}))}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                          >
                            <option value="">Seleccione tipo de servicio</option>
                            {tiposServicio.map((tipo) => (
                              <option key={tipo.idTipoServicioEmergencia} value={tipo.idTipoServicioEmergencia}>
                                {tipo.TipoServicioEmergencia}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Nombre del Servicio *
                          </label>
                          <input
                            type="text"
                            value={nuevaAgenda.Nombre}
                            onChange={(e) => setNuevaAgenda(prev => ({...prev, Nombre: e.target.value}))}
                            placeholder="Ej: Bomberos Central"
                            maxLength={45}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Teléfono 1
                          </label>
                          <input
                            type="text"
                            value={nuevaAgenda.Telefono1 || ''}
                            onChange={(e) => setNuevaAgenda(prev => ({...prev, Telefono1: e.target.value}))}
                            placeholder="10 dígitos"
                            maxLength={10}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Teléfono 2
                          </label>
                          <input
                            type="text"
                            value={nuevaAgenda.Telefono2 || ''}
                            onChange={(e) => setNuevaAgenda(prev => ({...prev, Telefono2: e.target.value}))}
                            placeholder="10 dígitos"
                            maxLength={10}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Detalle
                          </label>
                          <textarea
                            value={nuevaAgenda.Detalle || ''}
                            onChange={(e) => setNuevaAgenda(prev => ({...prev, Detalle: e.target.value}))}
                            placeholder="Información adicional"
                            rows={2}
                            maxLength={255}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <button
                          onClick={handleAgregarAgenda}
                          disabled={!nuevaAgenda.Nombre || !nuevaAgenda.IdEstado || !nuevaAgenda.IdMunicipio || !nuevaAgenda.IdTipoServicio}
                          className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Agregar Contacto
                        </button>
                      </div>
                    </div>

                    {/* Lista de agendas existentes */}
                    {agendasEmergencia.length > 0 ? (
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">Contactos de Emergencia</h5>
                        {agendasEmergencia.map((agenda) => (
                          <div key={agenda.idAgendaEmergencia} className="bg-white border border-gray-200 rounded-lg p-3">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h6 className="font-semibold text-sm text-gray-900">{agenda.Nombre}</h6>
                                <p className="text-xs text-gray-600 mt-1">
                                  <span className="font-medium">Tipo:</span> {
                                    tiposServicio.find(t => t.idTipoServicioEmergencia === agenda.IdTipoServicio)?.TipoServicioEmergencia || agenda.IdTipoServicio
                                  }
                                </p>
                                {(agenda.Telefono1 || agenda.Telefono2) && (
                                  <p className="text-xs text-gray-600 mt-1">
                                    <span className="font-medium">Tel:</span> {agenda.Telefono1}
                                    {agenda.Telefono2 && ` / ${agenda.Telefono2}`}
                                  </p>
                                )}
                                {agenda.Detalle && (
                                  <p className="text-xs text-gray-500 mt-1">{agenda.Detalle}</p>
                                )}
                              </div>
                              <button
                                onClick={() => handleEliminarAgenda(agenda.idAgendaEmergencia!)}
                                className="ml-2 text-red-600 hover:text-red-800"
                                title="Eliminar"
                              >
                                <FiX className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-sm text-gray-500">
                        No hay contactos de emergencia registrados
                      </div>
                    )}
                      </div>
                    )}
                  </div>

                  {/* Accordion: Sección 4 - Personal de Operaciones */}
                  <div className="mb-2">
                    <button
                      onClick={() => toggleSeccion('personal')}
                      className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200"
                    >
                      <div className="flex items-center">
                        <FiUser className="mr-3 text-blue-600" />
                        <span className="text-lg font-semibold text-gray-800">Personal de Operaciones</span>
                      </div>
                      {seccionExpandida.personal ? (
                        <FiChevronUp className="text-gray-600" />
                      ) : (
                        <FiChevronDown className="text-gray-600" />
                      )}
                    </button>

                    {seccionExpandida.personal && (
                      <div className="mt-3 p-4 border border-gray-200 rounded-lg bg-white">

                    {/* Botones para alternar entre crear nuevo y asignar existente */}
                    <div className="flex gap-2 mb-4">
                      <button
                        onClick={() => setModoAsignarExistente(false)}
                        className={`px-3 py-1.5 text-sm rounded-lg ${
                          !modoAsignarExistente
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Crear Nuevo
                      </button>
                      <button
                        onClick={() => setModoAsignarExistente(true)}
                        className={`px-3 py-1.5 text-sm rounded-lg ${
                          modoAsignarExistente
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        Asignar Existente
                      </button>
                    </div>
                    
                    {/* Formulario para crear/editar personal */}
                    {!modoAsignarExistente ? (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                        <h5 className="text-sm font-semibold text-gray-700 mb-3">
                          {editandoPersonal ? 'Editar Personal' : 'Agregar Nuevo Personal'}
                        </h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Nombre Completo *
                            </label>
                            <input
                              type="text"
                              value={editandoPersonal ? editandoPersonal.Nombre : nuevoPersonal.Nombre}
                              onChange={(e) => editandoPersonal 
                                ? setEditandoPersonal(prev => prev ? {...prev, Nombre: e.target.value} : null)
                                : setNuevoPersonal(prev => ({...prev, Nombre: e.target.value}))
                              }
                              placeholder="Ej: Juan Pérez García"
                              maxLength={45}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Teléfono *
                            </label>
                            <input
                              type="text"
                              value={editandoPersonal ? editandoPersonal.Telefono : nuevoPersonal.Telefono}
                              onChange={(e) => editandoPersonal 
                                ? setEditandoPersonal(prev => prev ? {...prev, Telefono: e.target.value} : null)
                                : setNuevoPersonal(prev => ({...prev, Telefono: e.target.value}))
                              }
                              placeholder="10 dígitos"
                              maxLength={10}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Correo Electrónico
                            </label>
                            <input
                              type="email"
                              value={editandoPersonal ? editandoPersonal.Correo : nuevoPersonal.Correo}
                              onChange={(e) => editandoPersonal 
                                ? setEditandoPersonal(prev => prev ? {...prev, Correo: e.target.value} : null)
                                : setNuevoPersonal(prev => ({...prev, Correo: e.target.value}))
                              }
                              placeholder="correo@ejemplo.com"
                              maxLength={45}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Cargo *
                            </label>
                            <select
                              value={editandoPersonal ? editandoPersonal.IdCargo : nuevoPersonal.IdCargo}
                              onChange={(e) => editandoPersonal 
                                ? setEditandoPersonal(prev => prev ? {...prev, IdCargo: e.target.value} : null)
                                : setNuevoPersonal(prev => ({...prev, IdCargo: e.target.value}))
                              }
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                            >
                              <option value="">Seleccione un cargo</option>
                              {cargos.map((cargo) => (
                                <option key={cargo.idCargo} value={cargo.idCargo}>
                                  {cargo.Cargo}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Estatus
                            </label>
                            <select
                              value={editandoPersonal ? editandoPersonal.Estatus : nuevoPersonal.Estatus}
                              onChange={(e) => editandoPersonal 
                                ? setEditandoPersonal(prev => prev ? {...prev, Estatus: parseInt(e.target.value)} : null)
                                : setNuevoPersonal(prev => ({...prev, Estatus: parseInt(e.target.value)}))
                              }
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                            >
                              <option value={1}>Activo</option>
                              <option value={0}>Inactivo</option>
                            </select>
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Detalle
                            </label>
                            <textarea
                              value={editandoPersonal ? (editandoPersonal.Detalle || '') : (nuevoPersonal.Detalle || '')}
                              onChange={(e) => editandoPersonal 
                                ? setEditandoPersonal(prev => prev ? {...prev, Detalle: e.target.value} : null)
                                : setNuevoPersonal(prev => ({...prev, Detalle: e.target.value}))
                              }
                              placeholder="Información adicional"
                              rows={2}
                              maxLength={110}
                              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                            />
                          </div>
                        </div>
                        <div className="mt-3 flex justify-end gap-2">
                          {editandoPersonal && (
                            <button
                              onClick={handleCancelarEdicionPersonal}
                              className="px-3 py-1.5 text-sm bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                            >
                              Cancelar
                            </button>
                          )}
                          <button
                            onClick={editandoPersonal ? handleGuardarEdicionPersonal : handleAgregarPersonal}
                            disabled={editandoPersonal 
                              ? (!editandoPersonal.Nombre || !editandoPersonal.Telefono || !editandoPersonal.Correo || !editandoPersonal.IdCargo)
                              : (!nuevoPersonal.Nombre || !nuevoPersonal.Telefono || !nuevoPersonal.Correo || !nuevoPersonal.IdCargo)
                            }
                            className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {editandoPersonal ? 'Guardar Cambios' : 'Agregar y Asignar Personal'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Formulario para asignar personal existente */
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
                        <div className="flex justify-between items-center mb-3">
                          <h5 className="text-sm font-semibold text-gray-700">Asignar Personal Existente</h5>
                          <button
                            onClick={handleAbrirAsignacionMasiva}
                            className="px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700"
                          >
                            Asignación Masiva
                          </button>
                        </div>
                        <div className="flex gap-3">
                          <select
                            value={personalSeleccionado}
                            onChange={(e) => setPersonalSeleccionado(parseInt(e.target.value))}
                            className="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                          >
                            <option value={0}>Seleccione personal...</option>
                            {personalOperaciones
                              .filter(p => !personalAsignado.some(pa => pa.idPersonalOperaciones === p.idPersonalOperaciones))
                              .sort((a, b) => a.Nombre.localeCompare(b.Nombre))
                              .map((personal) => (
                                <option key={personal.idPersonalOperaciones} value={personal.idPersonalOperaciones}>
                                  {personal.Nombre} - {cargos.find(c => c.idCargo === personal.IdCargo)?.Cargo || personal.IdCargo}
                                </option>
                              ))}
                          </select>
                          <button
                            onClick={handleAsignarPersonalExistente}
                            disabled={!personalSeleccionado}
                            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Asignar
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Lista de personal asignado */}
                    {personalAsignado.length > 0 ? (
                      <div className="space-y-2">
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">Personal Asignado a esta Sucursal</h5>
                        {personalAsignado.map((personal) => (
                          <div key={personal.idPersonalOperaciones} className="bg-white border border-gray-200 rounded-lg p-3">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <h6 className="font-semibold text-sm text-gray-900">{personal.Nombre}</h6>
                                  <span className={`px-2 py-0.5 text-xs rounded-full ${
                                    personal.Estatus === 1 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-gray-100 text-gray-800'
                                  }`}>
                                    {personal.Estatus === 1 ? 'Activo' : 'Inactivo'}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-600 mt-1">
                                  <span className="font-medium">Cargo:</span> {
                                    cargos.find(c => c.idCargo === personal.IdCargo)?.Cargo || personal.IdCargo
                                  }
                                </p>
                                <p className="text-xs text-gray-600 mt-1">
                                  <span className="font-medium">Tel:</span> {personal.Telefono} | <span className="font-medium">Email:</span> {personal.Correo}
                                </p>
                                {personal.Detalle && (
                                  <p className="text-xs text-gray-500 mt-1">{personal.Detalle}</p>
                                )}
                              </div>
                              <div className="flex gap-1 ml-2">
                                <button
                                  onClick={() => handleEditarPersonal(personal)}
                                  className="text-blue-600 hover:text-blue-800"
                                  title="Editar datos del personal"
                                >
                                  <FiEdit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDesasignarPersonal(personal.idPersonalOperaciones!)}
                                  className="text-red-600 hover:text-red-800"
                                  title="Desasignar de esta sucursal"
                                >
                                  <FiX className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-sm text-gray-500">
                        No hay personal asignado a esta sucursal
                      </div>
                    )}
                      </div>
                    )}
                  </div>

                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50">
                <button
                  onClick={() => {
                    setModalEditarOpen(false);
                    setSucursalEditar(null);
                    setHorarioEditar(null);
                  }}
                  disabled={savingEditar}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleGuardarEdicion}
                  disabled={savingEditar || loadingEditar}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {savingEditar ? (
                    <>
                      <FiRefreshCw className="animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    'Guardar Cambios'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Asignación Masiva */}
        {modalAsignacionMasiva && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setModalAsignacionMasiva(false)}
          >
            <div 
              className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="bg-purple-600 text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <FiUser className="w-6 h-6" />
                  <div>
                    <h2 className="text-xl font-bold">Asignación Masiva de Personal</h2>
                    <p className="text-purple-100 text-sm">Asignar un personal a múltiples sucursales</p>
                  </div>
                </div>
                <button
                  onClick={() => setModalAsignacionMasiva(false)}
                  className="text-purple-100 hover:text-white transition-colors"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6">
                {/* Selección de Personal */}
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Seleccionar Personal *
                  </label>
                  <select
                    value={personalParaAsignacionMasiva}
                    onChange={(e) => setPersonalParaAsignacionMasiva(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-gray-900"
                  >
                    <option value={0}>Seleccione un personal...</option>
                    {personalOperaciones
                      .sort((a, b) => a.Nombre.localeCompare(b.Nombre))
                      .map((personal) => (
                        <option key={personal.idPersonalOperaciones} value={personal.idPersonalOperaciones}>
                          {personal.Nombre} - {cargos.find(c => c.idCargo === personal.IdCargo)?.Cargo || personal.IdCargo}
                        </option>
                      ))}
                  </select>
                </div>

                {/* Selección de Sucursales */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-semibold text-gray-700">
                      Seleccionar Sucursales *
                    </label>
                    <button
                      onClick={toggleTodasLasSucursales}
                      className="text-sm text-purple-600 hover:text-purple-800 font-medium"
                    >
                      {sucursalesSeleccionadas.length === sucursales.length ? 'Deseleccionar Todas' : 'Seleccionar Todas'}
                    </button>
                  </div>
                  <div className="border border-gray-300 rounded-lg max-h-96 overflow-y-auto p-3 bg-gray-50">
                    {/* Agrupar sucursales por zona */}
                    {Object.entries(
                      sucursales.reduce((grupos, sucursal) => {
                        const zona = sucursal.Zona || 'Sin Zona';
                        if (!grupos[zona]) {
                          grupos[zona] = [];
                        }
                        grupos[zona].push(sucursal);
                        return grupos;
                      }, {} as Record<string, Sucursal[]>)
                    )
                    .sort((a, b) => a[0].localeCompare(b[0])) // Ordenar zonas alfabéticamente
                    .map(([zona, sucursalesZona]) => (
                      <div key={zona} className="mb-4 last:mb-0">
                        {/* Encabezado de Zona */}
                        <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-300">
                          <FiMapPin className="text-purple-600" />
                          <span className="font-semibold text-gray-800">{zona}</span>
                          <span className="text-xs text-gray-500">
                            ({sucursalesZona.length} sucursal{sucursalesZona.length !== 1 ? 'es' : ''})
                          </span>
                        </div>
                        {/* Sucursales de la zona */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 pl-6">
                          {sucursalesZona.map((sucursal) => (
                            <label
                              key={sucursal.IdCentro}
                              className="flex items-center p-2 hover:bg-gray-100 rounded cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={sucursalesSeleccionadas.includes(sucursal.IdCentro)}
                                onChange={() => toggleSucursalSeleccionada(sucursal.IdCentro)}
                                className="mr-2 h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                              />
                              <span className="text-sm text-gray-700">
                                {sucursal.IdCentro} - {sucursal.Sucursales}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {sucursalesSeleccionadas.length} sucursal(es) seleccionada(s)
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50">
                <button
                  onClick={() => setModalAsignacionMasiva(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAsignacionMasiva}
                  disabled={!personalParaAsignacionMasiva || sucursalesSeleccionadas.length === 0}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Asignar a {sucursalesSeleccionadas.length} Sucursal(es)
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
