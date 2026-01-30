"""
Router de endpoints para Bitácora - Sistema de Auditoría
ACCESO: Solo para Administrador DB
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime

from app.services.bitacora_service import BitacoraService
from app.schemas.bitacora import (
    BitacoraRegistroSchema,
    BitacoraResumenUsuarioSchema,
    BitacoraFiltrosSchema
)


def create_bitacora_router(get_db, get_current_user):
    """
    Factory function para crear el router de bitácora
    
    Args:
        get_db: Dependency para obtener sesión de base de datos
        get_current_user: Dependency para autenticación de usuario
    """
    router = APIRouter(prefix="/bitacora", tags=["Bitácora"])
    
    def verificar_admin_db(current_user = Depends(get_current_user)):
        """Verificar que el usuario sea Administrador DB"""
        # Verificar si el usuario tiene nivel de Administrador DB
        if hasattr(current_user, 'nivel'):
            rol = current_user.nivel.NivelUsuario if hasattr(current_user.nivel, 'NivelUsuario') else None
            nivel_id = current_user.nivel.IdNivelUsuario if hasattr(current_user.nivel, 'IdNivelUsuario') else None
        else:
            rol = None
            nivel_id = None
        
        # Verificar por ID (más confiable) o por nombre
        if nivel_id != 1 and rol not in ["Administrador Db", "Admin"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Acceso denegado. Solo disponible para Administrador DB"
            )
        return current_user
    
    @router.get(
        "/registros",
        summary="Consultar registros de bitácora",
        description="Obtener registros de bitácora con filtros opcionales. Solo accesible para Administrador DB.",
        response_model=List[dict]
    )
    def consultar_bitacora(
        request: Request,
        fecha_inicio: Optional[datetime] = Query(None, description="Fecha inicial (YYYY-MM-DD HH:MM:SS)"),
        fecha_fin: Optional[datetime] = Query(None, description="Fecha final (YYYY-MM-DD HH:MM:SS)"),
        id_usuario: Optional[int] = Query(None, description="Filtrar por ID de usuario"),
        codigo_accion: Optional[str] = Query(None, description="Filtrar por acción (CREAR, MODIFICAR, etc.)"),
        codigo_modulo: Optional[str] = Query(None, description="Filtrar por módulo (SINIESTRO, USUARIO, etc.)"),
        id_registro: Optional[str] = Query(None, description="Filtrar por ID de registro específico"),
        limit: int = Query(100, ge=1, le=1000, description="Límite de registros"),
        offset: int = Query(0, ge=0, description="Offset para paginación"),
        db: Session = Depends(get_db),
        current_user = Depends(verificar_admin_db)
    ):
        """Consultar registros de bitácora con filtros"""
        registros = BitacoraService.consultar_registros(
            db=db,
            fecha_inicio=fecha_inicio,
            fecha_fin=fecha_fin,
            id_usuario=id_usuario,
            codigo_accion=codigo_accion,
            codigo_modulo=codigo_modulo,
            id_registro=id_registro,
            limit=limit,
            offset=offset
        )
        
        return registros
    
    @router.get(
        "/resumen-usuarios",
        summary="Resumen de actividad por usuario",
        description="Obtener estadísticas de actividad por usuario. Solo accesible para Administrador DB.",
        response_model=List[dict]
    )
    def consultar_resumen_usuarios(
        id_usuario: Optional[int] = Query(None, description="Filtrar por ID de usuario específico"),
        db: Session = Depends(get_db),
        current_user = Depends(verificar_admin_db)
    ):
        """Consultar resumen de actividad por usuario"""
        resumenes = BitacoraService.consultar_resumen_usuario(db, id_usuario)
        return resumenes
    
    @router.get(
        "/actividad-reciente",
        summary="Actividad reciente",
        description="Obtener actividad de las últimas N horas. Solo accesible para Administrador DB.",
        response_model=List[dict]
    )
    def consultar_actividad_reciente(
        horas: int = Query(24, ge=1, le=168, description="Horas hacia atrás (máximo 1 semana)"),
        db: Session = Depends(get_db),
        current_user = Depends(verificar_admin_db)
    ):
        """Consultar actividad reciente"""
        registros = BitacoraService.consultar_actividad_reciente(db, horas)
        return registros
    
    @router.get(
        "/usuario/{id_usuario}",
        summary="Historial de un usuario específico",
        description="Obtener todo el historial de acciones de un usuario. Solo accesible para Administrador DB.",
        response_model=List[dict]
    )
    def consultar_historial_usuario(
        id_usuario: int,
        fecha_inicio: Optional[datetime] = Query(None),
        fecha_fin: Optional[datetime] = Query(None),
        codigo_accion: Optional[str] = Query(None),
        codigo_modulo: Optional[str] = Query(None),
        limit: int = Query(100, ge=1, le=1000),
        offset: int = Query(0, ge=0),
        db: Session = Depends(get_db),
        current_user = Depends(verificar_admin_db)
    ):
        """Consultar historial completo de un usuario"""
        registros = BitacoraService.consultar_registros(
            db=db,
            id_usuario=id_usuario,
            fecha_inicio=fecha_inicio,
            fecha_fin=fecha_fin,
            codigo_accion=codigo_accion,
            codigo_modulo=codigo_modulo,
            limit=limit,
            offset=offset
        )
        return registros
    
    @router.get(
        "/registro/{id_registro}",
        summary="Historial de un registro específico",
        description="Obtener todas las acciones realizadas sobre un registro específico. Solo accesible para Administrador DB.",
        response_model=List[dict]
    )
    def consultar_historial_registro(
        id_registro: str,
        codigo_modulo: Optional[str] = Query(None, description="Módulo del registro (SINIESTRO, USUARIO, etc.)"),
        db: Session = Depends(get_db),
        current_user = Depends(verificar_admin_db)
    ):
        """Consultar historial de un registro específico"""
        registros = BitacoraService.consultar_registros(
            db=db,
            id_registro=id_registro,
            codigo_modulo=codigo_modulo,
            limit=1000,  # Sin límite estricto para ver todo el historial
            offset=0
        )
        return registros
    
    @router.get(
        "/acciones",
        summary="Listar acciones disponibles",
        description="Obtener catálogo de acciones para filtros. Solo accesible para Administrador DB."
    )
    def listar_acciones(
        db: Session = Depends(get_db),
        current_user = Depends(verificar_admin_db)
    ):
        """Listar todas las acciones disponibles"""
        from main import BitacoraAccion
        from sqlalchemy import select
        
        stmt = select(BitacoraAccion).where(BitacoraAccion.Activo == 1)
        result = db.execute(stmt).scalars().all()
        
        return [
            {
                "IdAccion": accion.IdAccion,
                "CodigoAccion": accion.CodigoAccion,
                "NombreAccion": accion.NombreAccion,
                "Descripcion": accion.Descripcion
            }
            for accion in result
        ]
    
    @router.get(
        "/modulos",
        summary="Listar módulos disponibles",
        description="Obtener catálogo de módulos para filtros. Solo accesible para Administrador DB."
    )
    def listar_modulos(
        db: Session = Depends(get_db),
        current_user = Depends(verificar_admin_db)
    ):
        """Listar todos los módulos disponibles"""
        from main import BitacoraModulo
        from sqlalchemy import select
        
        stmt = select(BitacoraModulo).where(BitacoraModulo.Activo == 1)
        result = db.execute(stmt).scalars().all()
        
        return [
            {
                "IdModulo": modulo.IdModulo,
                "CodigoModulo": modulo.CodigoModulo,
                "NombreModulo": modulo.NombreModulo,
                "Descripcion": modulo.Descripcion
            }
            for modulo in result
        ]
    
    return router
