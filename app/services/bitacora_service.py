"""
Servicio para gestión de Bitácora - Sistema de Auditoría
"""
from datetime import datetime
from typing import Optional, Dict, Any, List, TYPE_CHECKING
from sqlalchemy.orm import Session
from sqlalchemy import select, and_, func, text
from fastapi import Request
import json

# TYPE_CHECKING ayuda a evitar importación circular
if TYPE_CHECKING:
    from main import Bitacora, BitacoraAccion, BitacoraModulo


class BitacoraService:
    """Servicio para registrar y consultar bitácora"""
    
    # Códigos de acciones disponibles
    CREAR = "CREAR"
    MODIFICAR = "MODIFICAR"
    ELIMINAR = "ELIMINAR"
    CONSULTAR = "CONSULTAR"
    LOGIN = "LOGIN"
    LOGOUT = "LOGOUT"
    GENERAR = "GENERAR"
    EXPORTAR = "EXPORTAR"
    
    # Códigos de módulos disponibles
    SINIESTRO = "SINIESTRO"
    SUCURSAL = "SUCURSAL"
    USUARIO = "USUARIO"
    BOLETIN = "BOLETIN"
    AGENDA = "AGENDA"
    PERSONAL = "PERSONAL"
    ESTADISTICAS = "ESTADISTICAS"
    SISTEMA = "SISTEMA"
    
    @staticmethod
    def extraer_ip_cliente(request: Request) -> str:
        """Extraer la dirección IP real del cliente"""
        # Intentar obtener IP real si está detrás de proxy
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        
        real_ip = request.headers.get("X-Real-IP")
        if real_ip:
            return real_ip
        
        # IP directa
        if request.client:
            return request.client.host
        
        return "unknown"
    
    @staticmethod
    def extraer_user_agent(request: Request) -> str:
        """Extraer el User-Agent del navegador"""
        return request.headers.get("User-Agent", "unknown")
    
    @staticmethod
    def _obtener_id_accion(db: Session, codigo_accion: str) -> Optional[int]:
        """Obtener ID de acción por código"""
        from main import BitacoraAccion
        stmt = select(BitacoraAccion.IdAccion).where(
            BitacoraAccion.CodigoAccion == codigo_accion
        )
        result = db.execute(stmt).scalar_one_or_none()
        return result
    
    @staticmethod
    def _obtener_id_modulo(db: Session, codigo_modulo: str) -> Optional[int]:
        """Obtener ID de módulo por código"""
        from main import BitacoraModulo
        stmt = select(BitacoraModulo.IdModulo).where(
            BitacoraModulo.CodigoModulo == codigo_modulo
        )
        result = db.execute(stmt).scalar_one_or_none()
        return result
    
    @staticmethod
    def registrar(
        db: Session,
        id_usuario: int,
        codigo_accion: str,
        codigo_modulo: str,
        descripcion: str,
        request: Optional[Request] = None,
        id_registro: Optional[str] = None,
        datos_anteriores: Optional[Dict[str, Any]] = None,
        datos_nuevos: Optional[Dict[str, Any]] = None,
    ):
        """
        Registrar una acción en la bitácora
        
        Args:
            db: Sesión de base de datos
            id_usuario: ID del usuario que realiza la acción
            codigo_accion: Código de la acción (CREAR, MODIFICAR, etc.)
            codigo_modulo: Código del módulo (SINIESTRO, USUARIO, etc.)
            descripcion: Descripción legible de la acción
            request: Request de FastAPI para extraer IP y UserAgent
            id_registro: ID del registro afectado (opcional)
            datos_anteriores: Estado anterior del registro (opcional)
            datos_nuevos: Estado nuevo del registro (opcional)
            
        Returns:
            Registro de bitácora creado o None si hay error
        """
        try:
            # Importar modelos aquí para evitar circular import
            from main import Bitacora
            
            # Obtener IDs de catálogos
            id_accion = BitacoraService._obtener_id_accion(db, codigo_accion)
            id_modulo = BitacoraService._obtener_id_modulo(db, codigo_modulo)
            
            if not id_accion:
                raise ValueError(f"Acción no encontrada: {codigo_accion}")
            if not id_modulo:
                raise ValueError(f"Módulo no encontrado: {codigo_modulo}")
            
            # Extraer información de request si está disponible
            direccion_ip = None
            user_agent = None
            if request:
                direccion_ip = BitacoraService.extraer_ip_cliente(request)
                user_agent = BitacoraService.extraer_user_agent(request)
            
            # Crear registro de bitácora
            registro = Bitacora(
                FechaHora=datetime.now(),
                IdUsuario=id_usuario,
                IdAccion=id_accion,
                IdModulo=id_modulo,
                IdRegistro=str(id_registro) if id_registro else None,
                Descripcion=descripcion,
                DatosAnteriores=datos_anteriores,
                DatosNuevos=datos_nuevos,
                DireccionIP=direccion_ip,
                UserAgent=user_agent
            )
            
            db.add(registro)
            db.commit()
            db.refresh(registro)
            
            return registro
            
        except Exception as e:
            db.rollback()
            # No fallar la operación principal por error en bitácora
            print(f"Error al registrar en bitácora: {str(e)}")
            return None
    
    @staticmethod
    def consultar_registros(
        db: Session,
        fecha_inicio: Optional[datetime] = None,
        fecha_fin: Optional[datetime] = None,
        id_usuario: Optional[int] = None,
        codigo_accion: Optional[str] = None,
        codigo_modulo: Optional[str] = None,
        id_registro: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """
        Consultar registros de bitácora con filtros usando la vista vw_BitacoraCompleta
        
        Returns:
            Lista de registros de bitácora con información completa
        """
        try:
            # Usar la vista que ya tiene los JOINs
            query = """
                SELECT 
                    IdBitacora,
                    FechaHora,
                    IdUsuario,
                    NombreUsuario,
                    RolUsuario,
                    IdAccion,
                    CodigoAccion,
                    Accion as NombreAccion,
                    IdModulo,
                    CodigoModulo,
                    Modulo as NombreModulo,
                    IdRegistro,
                    Descripcion,
                    DatosAnteriores,
                    DatosNuevos,
                    DireccionIP,
                    UserAgent
                FROM vw_BitacoraCompleta
                WHERE 1=1
            """
            
            params = {}
            
            # Aplicar filtros
            if fecha_inicio:
                query += " AND FechaHora >= :fecha_inicio"
                params['fecha_inicio'] = fecha_inicio
            
            if fecha_fin:
                query += " AND FechaHora <= :fecha_fin"
                params['fecha_fin'] = fecha_fin
            
            if id_usuario:
                query += " AND IdUsuario = :id_usuario"
                params['id_usuario'] = id_usuario
            
            if codigo_accion:
                query += " AND CodigoAccion = :codigo_accion"
                params['codigo_accion'] = codigo_accion
            
            if codigo_modulo:
                query += " AND CodigoModulo = :codigo_modulo"
                params['codigo_modulo'] = codigo_modulo
            
            if id_registro:
                query += " AND IdRegistro = :id_registro"
                params['id_registro'] = id_registro
            
            # Ordenar y paginar
            query += " ORDER BY FechaHora DESC LIMIT :limit OFFSET :offset"
            params['limit'] = limit
            params['offset'] = offset
            
            # Ejecutar query
            result = db.execute(text(query), params)
            
            # Convertir a lista de diccionarios
            registros = []
            for row in result:
                registro = {
                    'IdBitacora': row.IdBitacora,
                    'FechaHora': row.FechaHora.isoformat() if row.FechaHora else None,
                    'IdUsuario': row.IdUsuario,
                    'NombreUsuario': row.NombreUsuario,
                    'RolUsuario': row.RolUsuario,
                    'IdAccion': row.IdAccion,
                    'CodigoAccion': row.CodigoAccion,
                    'NombreAccion': row.NombreAccion,
                    'IdModulo': row.IdModulo,
                    'CodigoModulo': row.CodigoModulo,
                    'NombreModulo': row.NombreModulo,
                    'IdRegistro': row.IdRegistro,
                    'Descripcion': row.Descripcion,
                    'DatosAnteriores': row.DatosAnteriores,
                    'DatosNuevos': row.DatosNuevos,
                    'DireccionIP': row.DireccionIP,
                    'UserAgent': row.UserAgent
                }
                registros.append(registro)
            
            return registros
            
        except Exception as e:
            print(f"Error al consultar bitácora: {str(e)}")
            return []
    
    @staticmethod
    def consultar_resumen_usuario(db: Session, id_usuario: Optional[int] = None) -> List[Dict[str, Any]]:
        """
        Consultar resumen de actividad por usuario usando la vista vw_BitacoraResumenUsuario
        """
        try:
            query = "SELECT * FROM vw_BitacoraResumenUsuario"
            params = {}
            
            if id_usuario:
                query += " WHERE IdUsuarios = :id_usuario"
                params['id_usuario'] = id_usuario
            
            query += " ORDER BY TotalAcciones DESC"
            
            result = db.execute(text(query), params)
            
            resumenes = []
            for row in result:
                resumen = {
                    'IdUsuarios': row.IdUsuarios,
                    'NombreUsuario': row.NombreUsuario,
                    'TotalAcciones': row.TotalAcciones or 0,
                    'UltimaActividad': row.UltimaActividad.isoformat() if row.UltimaActividad else None,
                    'TotalCreaciones': row.TotalCreaciones or 0,
                    'TotalModificaciones': row.TotalModificaciones or 0,
                    'TotalEliminaciones': row.TotalEliminaciones or 0,
                    'TotalLogins': row.TotalLogins or 0
                }
                resumenes.append(resumen)
            
            return resumenes
            
        except Exception as e:
            print(f"Error al consultar resumen de usuario: {str(e)}")
            return []
    
    @staticmethod
    def consultar_actividad_reciente(db: Session, horas: int = 24) -> List[Dict[str, Any]]:
        """
        Consultar actividad reciente (últimas N horas) usando la vista vw_BitacoraReciente
        """
        try:
            # La vista ya filtra por 24 horas, pero podemos usar la consulta directa para personalizar
            query = """
                SELECT * FROM vw_BitacoraCompleta
                WHERE FechaHora >= DATE_SUB(NOW(), INTERVAL :horas HOUR)
                ORDER BY FechaHora DESC
                LIMIT 100
            """
            
            result = db.execute(text(query), {'horas': horas})
            
            registros = []
            for row in result:
                registro = {
                    'IdBitacora': row.IdBitacora,
                    'FechaHora': row.FechaHora.isoformat() if row.FechaHora else None,
                    'NombreUsuario': row.NombreUsuario,
                    'NombreAccion': row.Accion,
                    'NombreModulo': row.Modulo,
                    'Descripcion': row.Descripcion,
                    'IdRegistro': row.IdRegistro
                }
                registros.append(registro)
            
            return registros
            
        except Exception as e:
            print(f"Error al consultar actividad reciente: {str(e)}")
            return []
