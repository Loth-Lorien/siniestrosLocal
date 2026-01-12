"""
Schemas Pydantic para Bitácora
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Dict, Any


class BitacoraAccionSchema(BaseModel):
    """Schema para acciones de bitácora"""
    IdAccion: int
    CodigoAccion: str
    NombreAccion: str
    Descripcion: Optional[str] = None
    Activo: int

    class Config:
        from_attributes = True


class BitacoraModuloSchema(BaseModel):
    """Schema para módulos de bitácora"""
    IdModulo: int
    CodigoModulo: str
    NombreModulo: str
    Descripcion: Optional[str] = None
    Activo: int

    class Config:
        from_attributes = True


class BitacoraRegistroSchema(BaseModel):
    """Schema para consulta de registros de bitácora"""
    IdBitacora: int
    FechaHora: datetime
    IdUsuario: int
    NombreUsuario: Optional[str] = None
    RolUsuario: Optional[str] = None
    IdAccion: int
    CodigoAccion: Optional[str] = None
    NombreAccion: Optional[str] = None
    IdModulo: int
    CodigoModulo: Optional[str] = None
    NombreModulo: Optional[str] = None
    IdRegistro: Optional[str] = None
    Descripcion: str
    DatosAnteriores: Optional[Dict[str, Any]] = None
    DatosNuevos: Optional[Dict[str, Any]] = None
    DireccionIP: Optional[str] = None
    UserAgent: Optional[str] = None

    class Config:
        from_attributes = True


class BitacoraResumenUsuarioSchema(BaseModel):
    """Schema para resumen de actividad por usuario"""
    IdUsuarios: int
    NombreUsuario: str
    TotalAcciones: int
    UltimaActividad: Optional[datetime] = None
    TotalCreaciones: int = 0
    TotalModificaciones: int = 0
    TotalEliminaciones: int = 0
    TotalLogins: int = 0

    class Config:
        from_attributes = True


class BitacoraFiltrosSchema(BaseModel):
    """Schema para filtros de consulta de bitácora"""
    fecha_inicio: Optional[datetime] = Field(None, description="Fecha inicial del rango")
    fecha_fin: Optional[datetime] = Field(None, description="Fecha final del rango")
    id_usuario: Optional[int] = Field(None, description="Filtrar por usuario específico")
    codigo_accion: Optional[str] = Field(None, description="Filtrar por tipo de acción (CREAR, MODIFICAR, etc.)")
    codigo_modulo: Optional[str] = Field(None, description="Filtrar por módulo (SINIESTRO, USUARIO, etc.)")
    id_registro: Optional[str] = Field(None, description="Filtrar por ID de registro específico")
    limit: int = Field(100, ge=1, le=1000, description="Límite de registros a retornar")
    offset: int = Field(0, ge=0, description="Offset para paginación")

    class Config:
        from_attributes = True
