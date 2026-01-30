
"""

Requisitos (requirements.txt sugerido):
fastapi==0.115.0
uvicorn==0.30.6
SQLAlchemy==2.0.36
pydantic==2.9.2
pymysql==1.1.1
passlib[bcrypt]==1.7.4
python-dotenv==1.0.1

Ejecución local:
1) Crear y y carguelos datos con el script llamado 'siniestrosApi_scisp.sql'.
2) Exportar variable DATABASE_URL en el archivo .env
3) pip install -r requirements.txt
4) uvicorn main:app --reload

"""
from __future__ import annotations

import os
from datetime import date, datetime, time, timedelta
from typing import Optional, List
import os

from jose import JWTError, jwt
from passlib.context import CryptContext

from fastapi import FastAPI, Depends, HTTPException, status, Path, File, UploadFile, Request
from fastapi.security import HTTPBasic, HTTPBasicCredentials, HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, validator

# Importar módulo de generación de boletines - COMENTADO: Ya no se usa, se usa app/services/boletin_service.py
# from boletin_generator import (
#     renderizar_svg_con_datos,
#     svg_a_pdf,
#     svg_a_imagen_png,
#     guardar_foto_siniestro,
#     crear_carpeta_siniestro
# )

# Importar factory function para router de boletines (NUEVO)
from app.routers.boletin_router import create_boletin_router

# Importar factory function para router de bitácora (SISTEMA DE AUDITORÍA)
from app.routers.bitacora_router import create_bitacora_router

from sqlalchemy import (
    create_engine, select, func, String, Integer, Date, DateTime, Boolean, Float, ForeignKey, Time,
    and_, text, literal_column, case, Text, JSON
)
from sqlalchemy.orm import (
    DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker, Session, selectinload
)
from sqlalchemy.exc import IntegrityError, NoResultFound

try:
    from passlib.hash import bcrypt
except Exception:  # pragma: no cover
    bcrypt = None  # Se maneja abajo

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://root:1234@localhost:3306/siniestros_scisp?charset=utf8mb4",
)

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=3600,
    isolation_level="READ COMMITTED",
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

security = HTTPBasic()


class Base(DeclarativeBase):
    pass


# ==========================
# Modelo ORM (tablas reales)
class Zona(Base):
    __tablename__ = "zonas"
    idZona: Mapped[int] = mapped_column(Integer, primary_key=True)
    zona: Mapped[str] = mapped_column(String(13))
# ==========================
class NivelUsuario(Base):
    __tablename__ = "nivelusuarios"
    IdNivelUsuario: Mapped[int] = mapped_column(Integer, primary_key=True)
    NivelUsuario: Mapped[str] = mapped_column(String(20))


class Usuario(Base):
    __tablename__ = "usuarios"
    IdUsuarios: Mapped[int] = mapped_column(Integer, primary_key=True)
    NombreUsuario: Mapped[str] = mapped_column(String(45))
    # Columna con ñ en MySQL
    Contrasena: Mapped[str] = mapped_column("Contraseña", String(25))
    NivelUsuarioId: Mapped[int] = mapped_column("NivelUsuario", Integer, ForeignKey("nivelusuarios.IdNivelUsuario"))
    Estatus: Mapped[int] = mapped_column("Estatus", Integer)

    nivel: Mapped[NivelUsuario] = relationship(lazy="joined")


class Sucursal(Base):
    __tablename__ = "sucursales"
    IdCentro: Mapped[str] = mapped_column(String(4), primary_key=True)
    Sucursales: Mapped[str] = mapped_column(String(30))
    IdTipoSucursal: Mapped[str] = mapped_column(String(1))
    idZona: Mapped[int] = mapped_column("IdZona", Integer)
    idEstado: Mapped[int] = mapped_column("IdEstado", Integer)
    Latitud: Mapped[str] = mapped_column(String(20))
    Longitud: Mapped[str] = mapped_column(String(20))
    IdMunicipio: Mapped[int] = mapped_column(Integer)
    estado: Mapped[int] = mapped_column(Integer)
    Telefono: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    ext: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)
    Direccion: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)


class HorarioSucursal(Base):
    __tablename__ = "horariosucursal"
    idHorarioSucursal: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    idcentro: Mapped[str] = mapped_column(String(4), ForeignKey("sucursales.IdCentro"))
    HorarioPublico: Mapped[Optional[str]] = mapped_column(String(110), nullable=True)
    HorarioInterno: Mapped[Optional[str]] = mapped_column(String(110), nullable=True)
    Detalle: Mapped[Optional[str]] = mapped_column(String(110), nullable=True)


class Estado(Base):
    __tablename__ = "estados"
    IdEstado: Mapped[int] = mapped_column(Integer, primary_key=True)
    Estado: Mapped[str] = mapped_column(String(100))


class Municipio(Base):
    __tablename__ = "municipios"
    idMunicipios: Mapped[int] = mapped_column(Integer, primary_key=True)
    Municipio: Mapped[str] = mapped_column(String(100))


class TipoServicioEmergencia(Base):
    __tablename__ = "tiposervicioemergencia"
    idTipoServicioEmergencia: Mapped[str] = mapped_column(String(3), primary_key=True)
    TipoServicioEmergencia: Mapped[str] = mapped_column(String(45))
    Descripción: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)


class AgendaEmergencia(Base):
    __tablename__ = "agendaemergencia"
    idAgendaEmergencia: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    IdEstado: Mapped[int] = mapped_column(Integer, ForeignKey("estados.IdEstado"))
    IdMunicipio: Mapped[int] = mapped_column(Integer, ForeignKey("municipios.idMunicipios"))
    IdTipoServicio: Mapped[str] = mapped_column(String(3), ForeignKey("tiposervicioemergencia.idTipoServicioEmergencia"))
    Nombre: Mapped[str] = mapped_column(String(45))
    Telefono1: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    Telefono2: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    Detalle: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)


class Cargo(Base):
    __tablename__ = "cargo"
    idCargo: Mapped[str] = mapped_column(String(2), primary_key=True)
    Cargo: Mapped[str] = mapped_column(String(45))


class PersonalOperaciones(Base):
    __tablename__ = "personaloperaciones"
    idPersonalOperaciones: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    Nombre: Mapped[str] = mapped_column(String(45))
    Telefono: Mapped[str] = mapped_column(String(10))
    Correo: Mapped[str] = mapped_column(String(45))
    IdCargo: Mapped[str] = mapped_column(String(2), ForeignKey("cargo.idCargo"))
    Detalle: Mapped[Optional[str]] = mapped_column(String(110), nullable=True)
    Estatus: Mapped[int] = mapped_column(Integer)  # tinyint: 1=Activo, 0=Inactivo


class PersonalSucursales(Base):
    __tablename__ = "personalsucursales"
    idPersonalSucursales: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    IdCentro: Mapped[str] = mapped_column(String(4), ForeignKey("sucursales.IdCentro"))
    IdPersonalOperaciones: Mapped[int] = mapped_column(Integer, ForeignKey("personaloperaciones.idPersonalOperaciones"))


class TipoSiniestro(Base):
    __tablename__ = "tiposiniestro"
    idTipoSiniestro: Mapped[int] = mapped_column(Integer, primary_key=True)
    Cuenta: Mapped[str] = mapped_column(String(18))


class Siniestro(Base):
    __tablename__ = "siniestros"
    IdSiniestro: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    IdCentro: Mapped[str] = mapped_column(String(4), ForeignKey("sucursales.IdCentro"))
    Fecha: Mapped[date] = mapped_column(Date)
    Hora: Mapped[Optional[time]] = mapped_column(Time, nullable=True)
    IdTipoCuenta: Mapped[int] = mapped_column(Integer, ForeignKey("tiposiniestro.idTipoSiniestro"))
    Frustrado: Mapped[bool] = mapped_column(Boolean)
    IdRealizo: Mapped[int] = mapped_column(Integer, ForeignKey("usuarios.IdUsuarios"))
    Contemplar: Mapped[bool] = mapped_column(Boolean)
    Finalizado: Mapped[bool] = mapped_column(Boolean, default=False)
    Detalle: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    EnlaceGoogleDrive: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    tipo: Mapped[TipoSiniestro] = relationship(lazy="joined")
    centro: Mapped[Sucursal] = relationship(lazy="joined")
    realizo: Mapped[Usuario] = relationship(lazy="joined")
    detalles: Mapped[List["SiniestroDetalle"]] = relationship(back_populates="siniestro", cascade="all, delete-orphan")
    implicados: Mapped[List["Implicado"]] = relationship(back_populates="siniestro", cascade="all, delete-orphan")
    boletin: Mapped[Optional["Boletin"]] = relationship(cascade="all, delete-orphan", uselist=False)


class TipoPerdida(Base):
    __tablename__ = "TipoPerdida"
    idTipoPerdida: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    TipoPerdida: Mapped[str] = mapped_column(String(45))


class SiniestroDetalle(Base):
    __tablename__ = "SiniestrosDetalles"
    idSiniestrosDetelles: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    IdSiniestros: Mapped[int] = mapped_column(Integer, ForeignKey("siniestros.IdSiniestro"))
    IdTipoPerdida: Mapped[int] = mapped_column(Integer, ForeignKey("TipoPerdida.idTipoPerdida"))
    Monto: Mapped[float] = mapped_column(Float)
    Recuperado: Mapped[int] = mapped_column(Integer)  # tinyint
    Detalles: Mapped[Optional[str]] = mapped_column(String(255))

    siniestro: Mapped[Siniestro] = relationship(back_populates="detalles")
    tipo_perdida: Mapped[TipoPerdida] = relationship(lazy="joined")


class Sexo(Base):
    __tablename__ = "Sexo"
    idSexo: Mapped[str] = mapped_column(String(1), primary_key=True)
    Sexo: Mapped[str] = mapped_column(String(6))


class RangoEdad(Base):
    __tablename__ = "RangoEdad"
    idRangoEdad: Mapped[int] = mapped_column(Integer, primary_key=True)
    RangoEdad: Mapped[str] = mapped_column(String(45))


class Implicado(Base):
    __tablename__ = "Implicados"
    idImplicados: Mapped[int] = mapped_column(Integer, primary_key=True)
    IdSiniestros: Mapped[int] = mapped_column(Integer, ForeignKey("siniestros.IdSiniestro"))
    IdSexo: Mapped[str] = mapped_column(String(1), ForeignKey("Sexo.idSexo"))
    IdRangoEdad: Mapped[int] = mapped_column(Integer, ForeignKey("RangoEdad.idRangoEdad"))
    Detalle: Mapped[Optional[str]] = mapped_column(String(255))

    siniestro: Mapped["Siniestro"] = relationship(back_populates="implicados")
    sexo: Mapped[Sexo] = relationship(lazy="joined")
    rango: Mapped[RangoEdad] = relationship(lazy="joined")


class Boletin(Base):
    __tablename__ = "Boletin"
    idBoletin: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    IdSiniestro: Mapped[int] = mapped_column(Integer, ForeignKey("siniestros.IdSiniestro"))
    Boletin: Mapped[Optional[str]] = mapped_column(String(455), nullable=True)
    RutaFoto: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    siniestro: Mapped[Siniestro] = relationship(lazy="joined", overlaps="boletin")


# ====================
# Modelos de Bitácora (Sistema de Auditoría)
# ====================
class BitacoraAccion(Base):
    """Catálogo de acciones para bitácora"""
    __tablename__ = "bitacoraacciones"
    
    IdAccion: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    CodigoAccion: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    NombreAccion: Mapped[str] = mapped_column(String(50), nullable=False)
    Descripcion: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    Activo: Mapped[int] = mapped_column(Integer, default=1, nullable=False)


class BitacoraModulo(Base):
    """Catálogo de módulos para bitácora"""
    __tablename__ = "bitacoramodulos"
    
    IdModulo: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    CodigoModulo: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    NombreModulo: Mapped[str] = mapped_column(String(50), nullable=False)
    Descripcion: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    Activo: Mapped[int] = mapped_column(Integer, default=1, nullable=False)


class Bitacora(Base):
    """Tabla principal de bitácora - registro de auditoría"""
    __tablename__ = "bitacora"
    
    IdBitacora: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    FechaHora: Mapped[datetime] = mapped_column(DateTime, default=datetime.now, nullable=False)
    IdUsuario: Mapped[int] = mapped_column(Integer, ForeignKey("usuarios.IdUsuarios"), nullable=False)
    IdAccion: Mapped[int] = mapped_column(Integer, ForeignKey("bitacoraacciones.IdAccion"), nullable=False)
    IdModulo: Mapped[int] = mapped_column(Integer, ForeignKey("bitacoramodulos.IdModulo"), nullable=False)
    IdRegistro: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    Descripcion: Mapped[str] = mapped_column(Text, nullable=False)
    DatosAnteriores: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    DatosNuevos: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    DireccionIP: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    UserAgent: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Relationships
    usuario: Mapped[Usuario] = relationship(lazy="select")
    accion: Mapped[BitacoraAccion] = relationship(lazy="select")
    modulo: Mapped[BitacoraModulo] = relationship(lazy="select")


# ====================
# Esquemas Pydantic
# ====================

class DetallePerdida(BaseModel):
    idTipoPerdida: int
    monto: float = Field(ge=0)
    recuperado: bool
    detalle: Optional[str] = None

class DetalleImplicado(BaseModel):
    idSexo: str
    idRangoEdad: int
    detalle: Optional[str] = None

class DetalleBoletin(BaseModel):
    boletin: Optional[str] = None
    rutaFoto: Optional[str] = None

# Modelos para actualización (incluyen IDs para UPDATE)
class DetallePerdidaUpdate(BaseModel):
    idDetalle: Optional[int] = None  # Si no se envía, es una nueva pérdida
    idTipoPerdida: int
    monto: float = Field(ge=0)
    recuperado: bool
    detalle: Optional[str] = None

class DetalleImplicadoUpdate(BaseModel):
    idImplicado: Optional[int] = None  # Si no se envía, es un nuevo implicado
    idSexo: str
    idRangoEdad: int
    detalle: Optional[str] = None

class CrearSiniestro(BaseModel):
    idCentro: str
    fecha: date
    hora: Optional[time] = None
    idTipoCuenta: int
    frustrado: bool
    finalizado: bool = False
    detalle: Optional[str] = None
    idRealizo: int
    perdidas: List[DetallePerdida] = Field(min_items=1, description="Lista de pérdidas asociadas al siniestro")
    implicados: List[DetalleImplicado] = Field(min_items=1, description="Lista de implicados en el siniestro")
    
    # Información del boletín (opcional)
    boletin: Optional[DetalleBoletin] = None
    
    # Enlace a carpeta de Google Drive (opcional)
    enlaceGoogleDrive: Optional[str] = None
    
    # Campos de compatibilidad (opcional, para mantener API anterior)
    detalleSiniestro: Optional[str] = None
    idTipoPerdida: Optional[int] = None
    monto: Optional[float] = Field(default=None, ge=0)
    recuperado: Optional[bool] = None
    idsexoImplicado: Optional[str] = None
    idRangoEdad: Optional[int] = None
    detalleImplicado: Optional[str] = None


class ActualizarSiniestro(BaseModel):
    # Campos básicos del siniestro
    idCentro: Optional[str] = None
    fecha: Optional[date] = None
    hora: Optional[time] = None
    idTipoCuenta: Optional[int] = None
    frustrado: Optional[bool] = None
    finalizado: Optional[bool] = None
    detalle: Optional[str] = None
    idRealizo: Optional[int] = None
    contemplar: Optional[bool] = None
    
    # Enlace a carpeta de Google Drive (opcional)
    enlaceGoogleDrive: Optional[str] = None
    
    # Nuevas estructuras para múltiples pérdidas e implicados (con soporte para UPDATE)
    perdidas: Optional[List[DetallePerdidaUpdate]] = None
    implicados: Optional[List[DetalleImplicadoUpdate]] = None
    
    # Información del boletín (opcional)
    boletin: Optional[DetalleBoletin] = None
    
    # Operaciones de gestión (para añadir/eliminar elementos específicos)
    eliminar_perdidas: Optional[List[int]] = Field(default=None, description="IDs de detalles de pérdida a eliminar")
    eliminar_implicados: Optional[List[int]] = Field(default=None, description="IDs de implicados a eliminar")
    
    # Campos de compatibilidad (para mantener API anterior)
    detalleSiniestro: Optional[str] = None
    idTipoPerdida: Optional[int] = None
    monto: Optional[float] = Field(default=None, ge=0)
    recuperado: Optional[bool] = None
    idsexoImplicado: Optional[str] = None
    idRangoEdad: Optional[int] = None
    detalleImplicado: Optional[str] = None


class DetallePerdidaRespuesta(BaseModel):
    idDetalle: int  # ID del detalle de pérdida
    idTipoPerdida: int
    tipoPerdida: str
    monto: float
    recuperado: bool
    detalle: Optional[str] = None

class DetalleImplicadoRespuesta(BaseModel):
    idImplicado: int
    idSexo: str  # ID del sexo
    idRangoEdad: int  # ID del rango de edad
    sexo: str
    rangoEdad: str
    detalle: Optional[str] = None

class RespuestaSiniestrosItem(BaseModel):
    idSiniestro: int
    idCentro: str  # ID de la sucursal
    idTipoCuenta: int  # ID del tipo de siniestro
    fecha: date
    hora: Optional[time] = None
    frustrado: bool
    finalizado: bool
    detalle: Optional[str] = None
    montoEstimado: float
    realizo: str
    centro: str
    tipoSiniestro: str
    enlaceGoogleDrive: Optional[str] = None
    perdidas: List[DetallePerdidaRespuesta] = []
    implicados: List[DetalleImplicadoRespuesta] = []
    
    # Campos de compatibilidad (para mantener estructura anterior)
    implicado: Optional[str] = None
    tipoPerdida: Optional[str] = None
    monto: Optional[float] = None
    recuperado: Optional[bool] = None


class RespuestaSimple(BaseModel):
    estatus: bool
    mensaje: str


class RespuestaConsultaSiniestro(RespuestaSimple):
    siniestro: Optional[RespuestaSiniestrosItem] = None


class RespuestaListaSiniestro(RespuestaSimple):
    siniestros: List[RespuestaSiniestrosItem] = []


# ========================
# Modelos para Estadísticas
# ========================

class EstadisticasGenerales(BaseModel):
    total_siniestros: int
    siniestros_frustrados: int
    siniestros_consumados: int
    siniestros_pendientes: int
    porcentaje_frustrados: float
    monto_total_perdidas: float
    monto_total_recuperado: float
    porcentaje_recuperacion: float

class EstadisticasPorTipo(BaseModel):
    tipo_siniestro: str
    cantidad: int
    monto_total: float
    monto_recuperado: float
    porcentaje_del_total: float

class EstadisticasPorSucursal(BaseModel):
    sucursal: str
    zona: str
    cantidad_siniestros: int
    monto_total: float
    ultimo_siniestro: Optional[date] = None

class EstadisticasPorZona(BaseModel):
    zona: str
    cantidad_siniestros: int
    monto_total_perdidas: float
    tipo_siniestro_frecuente: str
    tipo_perdida_frecuente: str
    sucursales_en_zona: int
    porcentaje_del_total: float

class TipoSiniestroEnZona(BaseModel):
    tipo_siniestro: str
    cantidad: int
    monto_perdida: float
    monto_recuperado: float

class EstadisticasZonaDetalladas(BaseModel):
    zona: str
    total_sucursales: int
    total_siniestros: int
    siniestros_frustrados: int
    siniestros_consumados: int
    monto_total_perdida: float
    monto_total_recuperado: float
    tipos_siniestro: List[TipoSiniestroEnZona]

class EstadisticasPorMes(BaseModel):
    año: int
    mes: int
    mes_nombre: str
    cantidad_siniestros: int
    monto_total: float
    monto_recuperado: float

class EstadisticasPorTipoPerdida(BaseModel):
    tipo_perdida: str
    cantidad: int
    monto_total: float
    monto_recuperado: float
    porcentaje_recuperacion: float

class DashboardCompleto(BaseModel):
    estadisticas_generales: EstadisticasGenerales
    por_tipo_siniestro: List[EstadisticasPorTipo]
    por_sucursal: List[EstadisticasPorSucursal]
    por_mes: List[EstadisticasPorMes]
    por_tipo_perdida: List[EstadisticasPorTipoPerdida]
    sucursales_mas_afectadas: List[EstadisticasPorSucursal]
    tendencia_mensual: List[EstadisticasPorMes]


# ========================
# Utilidades / Seguridad
# ========================
# Constantes de roles del sistema
ROLE_ADMIN = "ADMIN"  # ID: 1
ROLE_COORD_ZONA = "COORDINADOR_ZONA"  # ID: 2
ROLE_MONITORISTA = "MONITORISTA"  # ID: 3
ROLE_APP = "APP"  # ID: 4
ROLE_JEFE_CEDIS = "JEFE_CEDIS"  # ID: 5
ROLE_GERENCIA = "GERENCIA"  # ID: 6
ROLE_ADMIN_CCTV = "ADMIN_CCTV"  # ID: 7
ROLE_SUPERVISION_CCTV = "SUPERVISION_CCTV"  # ID: 8
ROLE_INVITADO = "INVITADO"  # ID: 9

# Alias para compatibilidad con código antiguo
ROLE_COORD = ROLE_ADMIN_CCTV  # Era Coordinador SG, ahora es Admin CCTV
ROLE_OPER = ROLE_MONITORISTA  # Era Operador, ahora es Monitorista CCTV

# JWT Configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "tu-clave-secreta-super-segura-cambiar-en-produccion")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 120  # Token expira en 2 horas (aumentado desde 30min)
REFRESH_TOKEN_EXPIRE_DAYS = 7      # Refresh token expira en 7 días

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Security schemes
security = HTTPBasic()
bearer_scheme = HTTPBearer()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifica contraseña plana contra hash bcrypt"""
    if hashed_password.startswith("$2"):
        return pwd_context.verify(plain_password, hashed_password)
    # Fallback para contraseñas en texto plano (legacy)
    return plain_password == hashed_password


def get_password_hash(password: str) -> str:
    """Genera hash bcrypt de una contraseña"""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Crea un JWT access token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire, "type": "access"})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def create_refresh_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Crea un JWT refresh token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(days=7)
    to_encode.update({"exp": expire, "type": "refresh"})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """Decodifica y valida un JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"},
        )


def Matches_Contraseña(plain: str, stored: str) -> bool:
    """Función legacy - usa verify_password en su lugar"""
    return verify_password(plain, stored)


from typing import Generator

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme), db: Session = Depends(get_db)) -> Usuario:
    """Obtiene el usuario actual desde un JWT token"""
    token = credentials.credentials
    payload = decode_token(token)
    
    user_id: str = payload.get("sub")
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    try:
        user = db.execute(select(Usuario).where(Usuario.IdUsuarios == int(user_id))).scalar_one()
    except NoResultFound:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no encontrado",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if user.Estatus != 1:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario inactivo",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return user


def get_current_user_basic(credentials: HTTPBasicCredentials = Depends(security), db: Session = Depends(get_db)) -> Usuario:
    """
    Autenticación con HTTP Basic Auth
    Soporta login con:
    1. IdUsuarios (número de empleado) - PRIORIDAD
    2. NombreUsuario (nombre completo) - Fallback para compatibilidad
    """
    username = credentials.username
    password = credentials.password
    user = None
    
    # Intento 1: Buscar por IdUsuarios (si username es un número)
    if username.isdigit():
        try:
            user = db.execute(select(Usuario).where(Usuario.IdUsuarios == int(username))).scalar_one_or_none()
        except:
            pass
    
    # Intento 2: Buscar por NombreUsuario (fallback)
    if user is None:
        try:
            user = db.execute(select(Usuario).where(Usuario.NombreUsuario == username)).scalar_one_or_none()
        except:
            pass
    
    # Si no se encontró el usuario
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales inválidas")

    # Verificar estatus
    if user.Estatus != 1:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario inactivo")

    # Verificar contraseña
    if not Matches_Contraseña(password, user.Contrasena):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales inválidas")

    return user


def get_current_user(
    bearer_token: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False)),
    basic_credentials: Optional[HTTPBasicCredentials] = Depends(HTTPBasic(auto_error=False)),
    db: Session = Depends(get_db)
) -> Usuario:
    """
    Autenticación flexible: Soporta JWT Bearer Token o HTTP Basic Auth
    Prioriza Bearer Token, luego intenta Basic Auth
    """
    # Intentar con Bearer Token primero (JWT)
    if bearer_token:
        try:
            return get_current_user_from_token(bearer_token, db)
        except HTTPException:
            pass
    
    # Fallback a Basic Auth
    if basic_credentials:
        return get_current_user_basic(basic_credentials, db)
    
    # Si no hay ninguno, error
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se proporcionaron credenciales válidas",
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_role(user: Usuario) -> str:
    """
    Obtener el rol del usuario basado en su nivel
    
    Mapeo de roles:
    1 - Admin (Administrador DB)
    2 - Coordinador de Zona (Sin permisos aún)
    3 - Monitorista CCTV (Operador)
    4 - App (Sin permisos aún)
    5 - Jefe Cedis (Sin permisos aún)
    6 - Gerencia (Solo lectura)
    7 - Admin CCTV (Coordinador SG)
    8 - Supervisión CCTV (Igual que Admin CCTV)
    9 - Invitado (Solo lectura)
    """
    lvl = getattr(user.nivel, "IdNivelUsuario", None)
    name = (getattr(user.nivel, "NivelUsuario", "") or "").lower()
    
    # Mapeo por ID de nivel
    if lvl == 1:
        return ROLE_ADMIN
    elif lvl == 2:
        return ROLE_COORD_ZONA
    elif lvl == 3:
        return ROLE_MONITORISTA
    elif lvl == 4:
        return ROLE_APP
    elif lvl == 5:
        return ROLE_JEFE_CEDIS
    elif lvl == 6:
        return ROLE_GERENCIA
    elif lvl == 7:
        return ROLE_ADMIN_CCTV
    elif lvl == 8:
        return ROLE_SUPERVISION_CCTV
    elif lvl == 9:
        return ROLE_INVITADO
    
    # Fallback por nombre (compatibilidad)
    if "admin" in name and "cctv" not in name:
        return ROLE_ADMIN
    if "coordinador" in name and "zona" in name:
        return ROLE_COORD_ZONA
    if "monitorista" in name or "operador" in name:
        return ROLE_MONITORISTA
    if "app" in name:
        return ROLE_APP
    if "jefe" in name or "cedis" in name:
        return ROLE_JEFE_CEDIS
    if "gerencia" in name:
        return ROLE_GERENCIA
    if "admin" in name and "cctv" in name:
        return ROLE_ADMIN_CCTV
    if "supervi" in name and "cctv" in name:
        return ROLE_SUPERVISION_CCTV
    if "invitado" in name:
        return ROLE_INVITADO
    
    # Por defecto, rol más restrictivo
    return ROLE_INVITADO


def require_role(user: Usuario, allowed: List[str]):
    role = get_role(user)
    if role not in allowed:
        raise HTTPException(status_code=403, detail="No tiene permisos para esta acción")


# ========================
# FastAPI app & middlewares
# ========================

app = FastAPI(title="Microservicio Siniestros")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Montar carpeta Boletin como archivos estáticos para servir imágenes
app.mount("/Boletin", StaticFiles(directory="Boletin"), name="boletin_static")

# Incluir router de boletines con las dependencias inyectadas (NUEVO SISTEMA)
boletin_router = create_boletin_router(get_db, get_current_user)
app.include_router(boletin_router)

# Incluir router de bitácora con las dependencias inyectadas (SISTEMA DE AUDITORÍA)
bitacora_router = create_bitacora_router(get_db, get_current_user)
app.include_router(bitacora_router)


# ========================
# Endpoints de Autenticación JWT
# ========================

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: dict


class RefreshTokenRequest(BaseModel):
    refresh_token: str


@app.post("/auth/login", response_model=TokenResponse)
def login(
    request: Request,
    credentials: HTTPBasicCredentials = Depends(security), 
    db: Session = Depends(get_db)
):
    """
    Endpoint de login - Recibe usuario/contraseña y devuelve tokens JWT
    """
    # Usar la función de autenticación básica
    user = get_current_user_basic(credentials, db)
    
    # Obtener rol del usuario
    role = get_role(user)
    
    # Crear tokens
    access_token = create_access_token(
        data={"sub": str(user.IdUsuarios), "role": role},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    refresh_token = create_refresh_token(
        data={"sub": str(user.IdUsuarios)},
        expires_delta=timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    )
    
    # Registrar login en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.LOGIN,
            codigo_modulo=BitacoraService.SISTEMA,
            descripcion=f"Inicio de sesión exitoso: {user.NombreUsuario}",
            request=request
        )
    except Exception as e:
        # No fallar login por error en bitácora
        print(f"Error al registrar login en bitácora: {str(e)}")
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user={
            "IdUsuarios": user.IdUsuarios,
            "NombreUsuario": user.NombreUsuario,
            "NivelUsuarioId": user.NivelUsuarioId,
            "NivelUsuarioNombre": user.nivel.NivelUsuario,
            "Estatus": user.Estatus,
            "role": role
        }
    )


@app.post("/auth/refresh")
def refresh_access_token(request: RefreshTokenRequest, db: Session = Depends(get_db)):
    """
    Endpoint para renovar el access token usando el refresh token
    """
    try:
        payload = decode_token(request.refresh_token)
        
        # Verificar que es un refresh token
        if payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido",
            )
        
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido",
            )
        
        # Obtener usuario
        user = db.execute(select(Usuario).where(Usuario.IdUsuarios == int(user_id))).scalar_one()
        
        if user.Estatus != 1:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario inactivo",
            )
        
        # Crear nuevo access token
        role = get_role(user)
        access_token = create_access_token(
            data={"sub": str(user.IdUsuarios), "role": role},
            expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer"
        }
        
    except NoResultFound:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no encontrado",
        )


@app.get("/auth/verify")
def verify_token(user: Usuario = Depends(get_current_user_from_token)):
    """
    Endpoint para verificar si un token es válido
    """
    return {
        "valid": True,
        "user": {
            "IdUsuarios": user.IdUsuarios,
            "NombreUsuario": user.NombreUsuario,
            "NivelUsuarioId": user.NivelUsuarioId,
            "NivelUsuarioNombre": user.nivel.NivelUsuario,
            "role": get_role(user)
        }
    }


# Endpoint para la ruta raíz '/'
@app.get("/")
def root():
    return {"mensaje": "bienvenido a la ApiRestSiniestros"}
# ========================
# Endpoints Usuarios
# ========================
# Endpoints públicos de sucursales
@app.get("/tiposiniestro", response_model=list)
def listar_tipos_siniestro(db: Session = Depends(get_db)):
    tipos = db.execute(select(TipoSiniestro)).scalars().all()
    return [
        {
            "idTipoSiniestro": t.idTipoSiniestro,
            "Cuenta": t.Cuenta
        }
        for t in tipos
    ]

@app.get("/tiposperdida", response_model=list)
def listar_tipos_perdida(db: Session = Depends(get_db)):
    tipos = db.execute(select(TipoPerdida)).scalars().all()
    return [
        {
            "idTipoPerdida": t.idTipoPerdida,
            "TipoPerdida": t.TipoPerdida
        }
        for t in tipos
    ]

@app.get("/sexos", response_model=list)
def listar_sexos(db: Session = Depends(get_db)):
    sexos = db.execute(select(Sexo)).scalars().all()
    return [
        {
            "idSexo": s.idSexo,
            "Sexo": s.Sexo
        }
        for s in sexos
    ]

@app.get("/rangosedad", response_model=list)
def listar_rangos_edad(db: Session = Depends(get_db)):
    rangos = db.execute(select(RangoEdad)).scalars().all()
    return [
        {
            "idRangoEdad": r.idRangoEdad,
            "RangoEdad": r.RangoEdad
        }
        for r in rangos
    ]

@app.get("/siniestros/anios-disponibles", response_model=list)
def obtener_anios_disponibles(db: Session = Depends(get_db), user: Usuario = Depends(get_current_user)):
    """Obtener lista de años únicos donde hay siniestros registrados"""
    # Extraer el año de la columna Fecha y obtener valores únicos, ordenados descendente
    anios = db.execute(
        select(func.distinct(func.year(Siniestro.Fecha)))
        .order_by(func.year(Siniestro.Fecha).desc())
    ).scalars().all()
    
    return [{"anio": anio} for anio in anios if anio]

# ========================
# Endpoints Sucursales
# ========================
def listar_rangos_edad(db: Session = Depends(get_db)):
    rangos = db.execute(select(RangoEdad)).scalars().all()
    return [
        {
            "idRangoEdad": r.idRangoEdad,
            "RangoEdad": r.RangoEdad
        }
        for r in rangos
    ]
@app.get("/sucursales", response_model=list)
def listar_sucursales(db: Session = Depends(get_db)):
    sucursales = db.execute(select(Sucursal)).scalars().all()
    return [
        {
            "IdCentro": s.IdCentro,
            "Sucursales": s.Sucursales,
            "idZona": s.idZona,
            "idEstado": s.idEstado
        }
        for s in sucursales
    ]

@app.get("/sucursales/{id_centro}")
def obtener_sucursal(id_centro: str, db: Session = Depends(get_db), user: Usuario = Depends(get_current_user)):
    sucursal = db.execute(select(Sucursal).where(Sucursal.IdCentro == id_centro)).scalar_one_or_none()
    if not sucursal:
        raise HTTPException(status_code=404, detail="Sucursal no encontrada")
    
    return {
        "IdCentro": sucursal.IdCentro,
        "Sucursales": sucursal.Sucursales,
        "IdTipoSucursal": sucursal.IdTipoSucursal,
        "idZona": sucursal.idZona,
        "IdEstado": sucursal.idEstado,
        "IdMunicipio": sucursal.IdMunicipio,
        "Latitud": sucursal.Latitud,
        "Longitud": sucursal.Longitud,
        "estado": sucursal.estado,
        "Telefono": sucursal.Telefono,
        "ext": sucursal.ext,
        "Direccion": sucursal.Direccion
    }

@app.put("/sucursales/{id_centro}")
def actualizar_sucursal(
    id_centro: str, 
    datos: dict,
    db: Session = Depends(get_db), 
    user: Usuario = Depends(get_current_user)
):
    sucursal = db.execute(select(Sucursal).where(Sucursal.IdCentro == id_centro)).scalar_one_or_none()
    if not sucursal:
        raise HTTPException(status_code=404, detail="Sucursal no encontrada")
    
    # Actualizar solo los campos permitidos
    if "Telefono" in datos:
        sucursal.Telefono = datos["Telefono"]
    if "ext" in datos:
        sucursal.ext = datos["ext"]
    if "Direccion" in datos:
        sucursal.Direccion = datos["Direccion"]
    if "estado" in datos:
        sucursal.estado = datos["estado"]
    
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.MODIFICAR,
            codigo_modulo=BitacoraService.SUCURSAL,
            descripcion=f"Actualizó sucursal {id_centro}",
            id_registro=id_centro,
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Sucursal actualizada correctamente"}

@app.get("/horariosucursal/{id_centro}")
def obtener_horario_sucursal(id_centro: str, db: Session = Depends(get_db), user: Usuario = Depends(get_current_user)):
    horario = db.execute(
        select(HorarioSucursal).where(HorarioSucursal.idcentro == id_centro)
    ).scalar_one_or_none()
    
    if not horario:
        raise HTTPException(status_code=404, detail="Horario no encontrado")
    
    return {
        "idHorarioSucursal": horario.idHorarioSucursal,
        "idcentro": horario.idcentro,
        "HorarioPublico": horario.HorarioPublico,
        "HorarioInterno": horario.HorarioInterno,
        "Detalle": horario.Detalle
    }

@app.post("/horariosucursal")
def crear_horario_sucursal(
    datos: dict,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    # Verificar si ya existe un horario para esta sucursal
    horario_existente = db.execute(
        select(HorarioSucursal).where(HorarioSucursal.idcentro == datos.get("idcentro"))
    ).scalar_one_or_none()
    
    if horario_existente:
        raise HTTPException(status_code=400, detail="Ya existe un horario para esta sucursal")
    
    nuevo_horario = HorarioSucursal(
        idcentro=datos.get("idcentro"),
        HorarioPublico=datos.get("HorarioPublico"),
        HorarioInterno=datos.get("HorarioInterno"),
        Detalle=datos.get("Detalle")
    )
    
    db.add(nuevo_horario)
    db.commit()
    db.refresh(nuevo_horario)
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.CREAR,
            codigo_modulo=BitacoraService.AGENDA,
            descripcion=f"Creó horario para sucursal {datos.get('idcentro')}",
            id_registro=str(nuevo_horario.idHorarioSucursal),
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {
        "message": "Horario creado correctamente",
        "idHorarioSucursal": nuevo_horario.idHorarioSucursal
    }

@app.put("/horariosucursal/{id_horario}")
def actualizar_horario_sucursal(
    id_horario: int,
    datos: dict,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    horario = db.execute(
        select(HorarioSucursal).where(HorarioSucursal.idHorarioSucursal == id_horario)
    ).scalar_one_or_none()
    
    if not horario:
        raise HTTPException(status_code=404, detail="Horario no encontrado")
    
    # Actualizar campos
    if "HorarioPublico" in datos:
        horario.HorarioPublico = datos["HorarioPublico"]
    if "HorarioInterno" in datos:
        horario.HorarioInterno = datos["HorarioInterno"]
    if "Detalle" in datos:
        horario.Detalle = datos["Detalle"]
    
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.MODIFICAR,
            codigo_modulo=BitacoraService.AGENDA,
            descripcion=f"Actualizó horario #{id_horario}",
            id_registro=str(id_horario),
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Horario actualizado correctamente"}

@app.get("/zonas")
def listar_zonas(db: Session = Depends(get_db)):
    zonas = db.execute(select(Zona)).scalars().all()
    return [{"idZona": z.idZona, "zona": z.zona} for z in zonas]


# ========================
# Endpoints para Dropdown Options (Estados, Municipios, Tipos Servicio)
# ========================

@app.get("/estados")
def listar_estados(db: Session = Depends(get_db)):
    """Obtener lista de todos los estados"""
    estados = db.execute(select(Estado)).scalars().all()
    return [{"IdEstado": e.IdEstado, "Estado": e.Estado} for e in estados]


@app.get("/municipios")
def listar_municipios(db: Session = Depends(get_db)):
    """Obtener lista de todos los municipios"""
    municipios = db.execute(select(Municipio)).scalars().all()
    return [{"idMunicipios": m.idMunicipios, "Municipio": m.Municipio} for m in municipios]


@app.get("/municipios/estado/{id_estado}")
def listar_municipios_por_estado(
    id_estado: int,
    db: Session = Depends(get_db)
):
    """
    Obtener municipios que pertenecen a un estado específico.
    Se basa en las sucursales existentes para determinar qué municipios pertenecen a cada estado.
    """
    # Obtener municipios únicos del estado basándose en las sucursales
    municipios_ids = db.execute(
        select(Sucursal.IdMunicipio)
        .where(Sucursal.idEstado == id_estado)
        .distinct()
    ).scalars().all()
    
    if not municipios_ids:
        return []
    
    # Obtener los detalles de los municipios
    municipios = db.execute(
        select(Municipio)
        .where(Municipio.idMunicipios.in_(municipios_ids))
        .order_by(Municipio.Municipio)
    ).scalars().all()
    
    return [{"idMunicipios": m.idMunicipios, "Municipio": m.Municipio} for m in municipios]


@app.get("/tiposservicioemergencia")
def listar_tipos_servicio_emergencia(db: Session = Depends(get_db)):
    """Obtener lista de todos los tipos de servicio de emergencia"""
    tipos = db.execute(select(TipoServicioEmergencia)).scalars().all()
    return [{
        "idTipoServicioEmergencia": t.idTipoServicioEmergencia,
        "TipoServicioEmergencia": t.TipoServicioEmergencia,
        "Descripción": t.Descripción
    } for t in tipos]


# ========================
# CRUD Agenda de Emergencia
# ========================

@app.get("/agendaemergencia/sucursal/{id_estado}/{id_municipio}")
def obtener_agendas_por_ubicacion(
    id_estado: int,
    id_municipio: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Obtener agendas de emergencia de una ubicación específica (estado + municipio)"""
    agendas = db.execute(
        select(AgendaEmergencia)
        .where(
            AgendaEmergencia.IdEstado == id_estado,
            AgendaEmergencia.IdMunicipio == id_municipio
        )
    ).scalars().all()
    
    return [{
        "idAgendaEmergencia": a.idAgendaEmergencia,
        "IdEstado": a.IdEstado,
        "IdMunicipio": a.IdMunicipio,
        "IdTipoServicio": a.IdTipoServicio,
        "Nombre": a.Nombre,
        "Telefono1": a.Telefono1,
        "Telefono2": a.Telefono2,
        "Detalle": a.Detalle
    } for a in agendas]


@app.post("/agendaemergencia")
def crear_agenda_emergencia(
    datos: dict,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Crear nueva agenda de emergencia"""
    # Validar campos requeridos
    if not all(k in datos for k in ["IdEstado", "IdMunicipio", "IdTipoServicio", "Nombre"]):
        raise HTTPException(status_code=400, detail="Faltan campos requeridos")
    
    nueva_agenda = AgendaEmergencia(
        IdEstado=datos["IdEstado"],
        IdMunicipio=datos["IdMunicipio"],
        IdTipoServicio=datos["IdTipoServicio"],
        Nombre=datos["Nombre"],
        Telefono1=datos.get("Telefono1"),
        Telefono2=datos.get("Telefono2"),
        Detalle=datos.get("Detalle")
    )
    
    db.add(nueva_agenda)
    db.commit()
    db.refresh(nueva_agenda)
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.CREAR,
            codigo_modulo=BitacoraService.AGENDA,
            descripcion=f"Creó agenda de emergencia: {datos['Nombre']}",
            id_registro=str(nueva_agenda.idAgendaEmergencia),
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {
        "message": "Agenda de emergencia creada correctamente",
        "idAgendaEmergencia": nueva_agenda.idAgendaEmergencia
    }


@app.put("/agendaemergencia/{id_agenda}")
def actualizar_agenda_emergencia(
    id_agenda: int,
    datos: dict,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Actualizar agenda de emergencia existente"""
    agenda = db.execute(
        select(AgendaEmergencia).where(AgendaEmergencia.idAgendaEmergencia == id_agenda)
    ).scalar_one_or_none()
    
    if not agenda:
        raise HTTPException(status_code=404, detail="Agenda de emergencia no encontrada")
    
    # Actualizar campos
    if "IdEstado" in datos:
        agenda.IdEstado = datos["IdEstado"]
    if "IdMunicipio" in datos:
        agenda.IdMunicipio = datos["IdMunicipio"]
    if "IdTipoServicio" in datos:
        agenda.IdTipoServicio = datos["IdTipoServicio"]
    if "Nombre" in datos:
        agenda.Nombre = datos["Nombre"]
    if "Telefono1" in datos:
        agenda.Telefono1 = datos["Telefono1"]
    if "Telefono2" in datos:
        agenda.Telefono2 = datos["Telefono2"]
    if "Detalle" in datos:
        agenda.Detalle = datos["Detalle"]
    
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.MODIFICAR,
            codigo_modulo=BitacoraService.AGENDA,
            descripcion=f"Actualizó agenda de emergencia #{id_agenda}",
            id_registro=str(id_agenda),
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Agenda de emergencia actualizada correctamente"}


@app.delete("/agendaemergencia/{id_agenda}")
def eliminar_agenda_emergencia(
    id_agenda: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Eliminar agenda de emergencia"""
    agenda = db.execute(
        select(AgendaEmergencia).where(AgendaEmergencia.idAgendaEmergencia == id_agenda)
    ).scalar_one_or_none()
    
    if not agenda:
        raise HTTPException(status_code=404, detail="Agenda de emergencia no encontrada")
    
    nombre_agenda = agenda.Nombre  # Guardar antes de eliminar
    
    db.delete(agenda)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.ELIMINAR,
            codigo_modulo=BitacoraService.AGENDA,
            descripcion=f"Eliminó agenda de emergencia: {nombre_agenda}",
            id_registro=str(id_agenda)
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Agenda de emergencia eliminada correctamente"}


# ========================
# CRUD Personal Operaciones
# ========================

@app.get("/cargos")
def listar_cargos(db: Session = Depends(get_db)):
    """Obtener lista de todos los cargos"""
    cargos = db.execute(select(Cargo)).scalars().all()
    return [{"idCargo": c.idCargo, "Cargo": c.Cargo} for c in cargos]


@app.get("/personaloperaciones")
def listar_personal_operaciones(
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Obtener lista de todo el personal de operaciones"""
    personal = db.execute(select(PersonalOperaciones)).scalars().all()
    return [{
        "idPersonalOperaciones": p.idPersonalOperaciones,
        "Nombre": p.Nombre,
        "Telefono": p.Telefono,
        "Correo": p.Correo,
        "IdCargo": p.IdCargo,
        "Detalle": p.Detalle,
        "Estatus": p.Estatus
    } for p in personal]


@app.get("/personaloperaciones/sucursal/{id_centro}")
def obtener_personal_por_sucursal(
    id_centro: str,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Obtener personal asignado a una sucursal específica"""
    # Join PersonalSucursales con PersonalOperaciones
    personal_asignado = db.execute(
        select(PersonalOperaciones)
        .join(PersonalSucursales, PersonalOperaciones.idPersonalOperaciones == PersonalSucursales.IdPersonalOperaciones)
        .where(PersonalSucursales.IdCentro == id_centro)
    ).scalars().all()
    
    return [{
        "idPersonalOperaciones": p.idPersonalOperaciones,
        "Nombre": p.Nombre,
        "Telefono": p.Telefono,
        "Correo": p.Correo,
        "IdCargo": p.IdCargo,
        "Detalle": p.Detalle,
        "Estatus": p.Estatus
    } for p in personal_asignado]


@app.post("/personaloperaciones")
def crear_personal_operaciones(
    datos: dict,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Crear nuevo personal de operaciones"""
    # Validar campos requeridos
    if not all(k in datos for k in ["Nombre", "Telefono", "Correo", "IdCargo", "Estatus"]):
        raise HTTPException(status_code=400, detail="Faltan campos requeridos")
    
    nuevo_personal = PersonalOperaciones(
        Nombre=datos["Nombre"],
        Telefono=datos["Telefono"],
        Correo=datos["Correo"],
        IdCargo=datos["IdCargo"],
        Detalle=datos.get("Detalle"),
        Estatus=datos["Estatus"]
    )
    
    db.add(nuevo_personal)
    db.commit()
    db.refresh(nuevo_personal)
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.CREAR,
            codigo_modulo=BitacoraService.PERSONAL,
            descripcion=f"Creó personal de operaciones: {datos['Nombre']}",
            id_registro=str(nuevo_personal.idPersonalOperaciones),
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {
        "message": "Personal de operaciones creado correctamente",
        "idPersonalOperaciones": nuevo_personal.idPersonalOperaciones
    }


@app.put("/personaloperaciones/{id_personal}")
def actualizar_personal_operaciones(
    id_personal: int,
    datos: dict,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Actualizar personal de operaciones existente"""
    personal = db.execute(
        select(PersonalOperaciones).where(PersonalOperaciones.idPersonalOperaciones == id_personal)
    ).scalar_one_or_none()
    
    if not personal:
        raise HTTPException(status_code=404, detail="Personal no encontrado")
    
    # Actualizar campos
    if "Nombre" in datos:
        personal.Nombre = datos["Nombre"]
    if "Telefono" in datos:
        personal.Telefono = datos["Telefono"]
    if "Correo" in datos:
        personal.Correo = datos["Correo"]
    if "IdCargo" in datos:
        personal.IdCargo = datos["IdCargo"]
    if "Detalle" in datos:
        personal.Detalle = datos["Detalle"]
    if "Estatus" in datos:
        personal.Estatus = datos["Estatus"]
    
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.MODIFICAR,
            codigo_modulo=BitacoraService.PERSONAL,
            descripcion=f"Actualizó personal de operaciones #{id_personal}",
            id_registro=str(id_personal),
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Personal de operaciones actualizado correctamente"}


@app.delete("/personaloperaciones/{id_personal}")
def eliminar_personal_operaciones(
    id_personal: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Eliminar personal de operaciones"""
    personal = db.execute(
        select(PersonalOperaciones).where(PersonalOperaciones.idPersonalOperaciones == id_personal)
    ).scalar_one_or_none()
    
    if not personal:
        raise HTTPException(status_code=404, detail="Personal no encontrado")
    
    nombre_personal = personal.Nombre  # Guardar antes de eliminar
    
    # Primero eliminar asignaciones en PersonalSucursales
    db.execute(
        select(PersonalSucursales).where(PersonalSucursales.IdPersonalOperaciones == id_personal)
    )
    
    db.delete(personal)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.ELIMINAR,
            codigo_modulo=BitacoraService.PERSONAL,
            descripcion=f"Eliminó personal de operaciones: {nombre_personal}",
            id_registro=str(id_personal)
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Personal de operaciones eliminado correctamente"}


@app.post("/personalsucursales/asignar")
def asignar_personal_a_sucursal(
    datos: dict,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Asignar personal existente a una sucursal"""
    if not all(k in datos for k in ["IdCentro", "IdPersonalOperaciones"]):
        raise HTTPException(status_code=400, detail="Faltan campos requeridos")
    
    # Verificar que no exista ya la asignación
    asignacion_existente = db.execute(
        select(PersonalSucursales).where(
            PersonalSucursales.IdCentro == datos["IdCentro"],
            PersonalSucursales.IdPersonalOperaciones == datos["IdPersonalOperaciones"]
        )
    ).scalar_one_or_none()
    
    if asignacion_existente:
        raise HTTPException(status_code=400, detail="El personal ya está asignado a esta sucursal")
    
    nueva_asignacion = PersonalSucursales(
        IdCentro=datos["IdCentro"],
        IdPersonalOperaciones=datos["IdPersonalOperaciones"]
    )
    
    db.add(nueva_asignacion)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.CREAR,
            codigo_modulo=BitacoraService.PERSONAL,
            descripcion=f"Asignó personal #{datos['IdPersonalOperaciones']} a sucursal {datos['IdCentro']}",
            id_registro=f"{datos['IdCentro']}-{datos['IdPersonalOperaciones']}",
            datos_nuevos=datos
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Personal asignado a sucursal correctamente"}


@app.delete("/personalsucursales/desasignar/{id_centro}/{id_personal}")
def desasignar_personal_de_sucursal(
    id_centro: str,
    id_personal: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Desasignar personal de una sucursal"""
    asignacion = db.execute(
        select(PersonalSucursales).where(
            PersonalSucursales.IdCentro == id_centro,
            PersonalSucursales.IdPersonalOperaciones == id_personal
        )
    ).scalar_one_or_none()
    
    if not asignacion:
        raise HTTPException(status_code=404, detail="Asignación no encontrada")
    
    db.delete(asignacion)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.ELIMINAR,
            codigo_modulo=BitacoraService.PERSONAL,
            descripcion=f"Desasignó personal #{id_personal} de sucursal {id_centro}",
            id_registro=f"{id_centro}-{id_personal}"
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"message": "Personal desasignado de la sucursal correctamente"}


# ========================
from fastapi import Query

@app.get("/sucursales/zona")
def sucursales_por_zona(zona: str = Query(..., description="Zona a consultar"), db: Session = Depends(get_db)):
    sucursales = db.execute(select(Sucursal).where(Sucursal.idZona == int(zona))).scalars().all()
    return [{"IdCentro": s.IdCentro, "Sucursales": s.Sucursales, "idZona": s.idZona} for s in sucursales]

@app.get("/sucursales/estado")
def sucursales_por_estado(estado: str = Query(..., description="Estado a consultar"), db: Session = Depends(get_db)):
    sucursales = db.execute(select(Sucursal).where(Sucursal.idEstado == estado)).scalars().all()
    return [{"IdCentro": s.IdCentro, "Sucursales": s.Sucursales, "idEstado": s.idEstado} for s in sucursales]
# ========================
from fastapi.responses import JSONResponse

class SalidaUsuario(BaseModel):
    IdUsuarios: int
    NombreUsuario: str
    NivelUsuarioId: int
    NivelUsuarioNombre: str
    Estatus: int

@app.get("/usuarios", response_model=List[SalidaUsuario])
def listar_usuarios(db: Session = Depends(get_db), user: Usuario = Depends(get_current_user)):
    usuarios = db.execute(select(Usuario)).scalars().all()
    return [SalidaUsuario(
        IdUsuarios=u.IdUsuarios,
        NombreUsuario=u.NombreUsuario,
        NivelUsuarioId=u.NivelUsuarioId,
        NivelUsuarioNombre=u.nivel.NivelUsuario,
        Estatus=u.Estatus
    ) for u in usuarios]

@app.get("/usuarios/{idUsuario}", response_model=SalidaUsuario)
def consultar_usuario(idUsuario: int, db: Session = Depends(get_db), user: Usuario = Depends(get_current_user)):
    u = db.execute(select(Usuario).where(Usuario.IdUsuarios == idUsuario)).scalar_one_or_none()
    if not u:
        raise HTTPException(404, detail="Usuario no encontrado")
    return SalidaUsuario(
        IdUsuarios=u.IdUsuarios,
        NombreUsuario=u.NombreUsuario,
        NivelUsuarioId=u.NivelUsuarioId,
        NivelUsuarioNombre=u.nivel.NivelUsuario,
        Estatus=u.Estatus
    )


@app.get("/inicio")
def inicio():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_status = "Conexión exitosa"
    except Exception as e:
        db_status = f"Error de conexión: {str(e)}"
    return {"status": "ok", "db": db_status}


# ========================
# Helpers de negocio
# ========================

def validate_foreign_keys(db: Session, payload: CrearSiniestro | ActualizarSiniestro):
    # idCentro
    if getattr(payload, "idCentro", None) is not None:
        if db.execute(select(Sucursal).where(Sucursal.IdCentro == payload.idCentro)).first() is None:
            raise HTTPException(400, detail="IdCentro no existe")

    # idRealizo
    if getattr(payload, "idRealizo", None) is not None:
        if db.execute(select(Usuario).where(Usuario.IdUsuarios == payload.idRealizo)).first() is None:
            raise HTTPException(400, detail="idRealizo no existe")

    # idTipoCuenta
    if getattr(payload, "idTipoCuenta", None) is not None:
        if db.execute(select(TipoSiniestro).where(TipoSiniestro.idTipoSiniestro == payload.idTipoCuenta)).first() is None:
            raise HTTPException(400, detail="idTipoCuenta no existe")

    # idTipoPerdida
    if getattr(payload, "idTipoPerdida", None) is not None:
        if db.execute(select(TipoPerdida).where(TipoPerdida.idTipoPerdida == payload.idTipoPerdida)).first() is None:
            raise HTTPException(400, detail="idTipoPerdida no existe")

    # idsexoImplicado
    if getattr(payload, "idsexoImplicado", None) is not None:
        if db.execute(select(Sexo).where(Sexo.idSexo == payload.idsexoImplicado)).first() is None:
            raise HTTPException(400, detail="idsexoImplicado no existe")

    # idRangoEdad
    if getattr(payload, "idRangoEdad", None) is not None:
        if db.execute(select(RangoEdad).where(RangoEdad.idRangoEdad == payload.idRangoEdad)).first() is None:
            raise HTTPException(400, detail="idRangoEdad no existe")


def summarize_implicados(s: Siniestro) -> Optional[str]:
    if not s.implicados:
        return None
    parts = []
    for imp in s.implicados:
        sex = getattr(imp.sexo, "Sexo", None)
        rng = getattr(imp.rango, "RangoEdad", None)
        if sex and rng:
            parts.append(f"{sex} {rng}")
        elif sex:
            parts.append(sex)
        elif rng:
            parts.append(rng)
        elif imp.Detalle:
            parts.append(imp.Detalle)
    return ", ".join(parts) if parts else None


def first_or_none(values: List[Optional[str]]) -> Optional[str]:
    for v in values:
        if v:
            return v
    return None


def to_out_item(s: Siniestro) -> RespuestaSiniestrosItem:
    # Calcular monto estimado solo con pérdidas NO recuperadas
    monto_estimado = sum(d.Monto for d in (s.detalles or []) if not d.Recuperado) if s.detalles else 0.0
    
    # Crear lista de todas las pérdidas
    perdidas = []
    if s.detalles:
        for det in s.detalles:
            perdidas.append(DetallePerdidaRespuesta(
                idDetalle=det.idSiniestrosDetelles,  # Agregamos el ID del detalle
                idTipoPerdida=det.IdTipoPerdida,
                tipoPerdida=det.tipo_perdida.TipoPerdida if det.tipo_perdida else f"Tipo {det.IdTipoPerdida}",
                monto=det.Monto,
                recuperado=bool(det.Recuperado),
                detalle=det.Detalles
            ))
    
    # Crear lista de todos los implicados
    implicados = []
    if s.implicados:
        for imp in s.implicados:
            implicados.append(DetalleImplicadoRespuesta(
                idImplicado=imp.idImplicados,
                idSexo=imp.IdSexo,  # Agregamos el ID del sexo
                idRangoEdad=imp.IdRangoEdad,  # Agregamos el ID del rango de edad
                sexo=imp.sexo.Sexo if imp.sexo else f"Sexo {imp.IdSexo}",
                rangoEdad=imp.rango.RangoEdad if imp.rango else f"Rango {imp.IdRangoEdad}",
                detalle=imp.Detalle
            ))
    
    # Para compatibilidad con versión anterior, usar el primer detalle
    first_det = s.detalles[0] if s.detalles else None
    tipo_perdida = first_det.tipo_perdida.TipoPerdida if first_det and first_det.tipo_perdida else None
    detalle = first_det.Detalles if first_det else None
    
    return RespuestaSiniestrosItem(
        idSiniestro=s.IdSiniestro,
        idCentro=s.IdCentro,  # Agregamos el ID de la sucursal
        idTipoCuenta=s.IdTipoCuenta,  # Agregamos el ID del tipo de siniestro
        fecha=s.Fecha,
        hora=s.Hora,
        frustrado=bool(s.Frustrado),
        finalizado=bool(s.Finalizado),
        detalle=s.Detalle,
        montoEstimado=monto_estimado,
        realizo=s.realizo.NombreUsuario if s.realizo else str(s.IdRealizo),
        centro=s.centro.Sucursales if s.centro else s.IdCentro,
        tipoSiniestro=s.tipo.Cuenta if s.tipo else str(s.IdTipoCuenta),
        enlaceGoogleDrive=s.EnlaceGoogleDrive,
        perdidas=perdidas,
        implicados=implicados,
        # Campos de compatibilidad
        implicado=summarize_implicados(s),
        tipoPerdida=tipo_perdida,
        monto=first_det.Monto if first_det else None,
        recuperado=bool(first_det.Recuperado) if first_det else None,
    )


# ========================
# Endpoints Siniestros
# ========================
@app.post("/siniestros", response_model=RespuestaSimple)
def crear_siniestro(payload: CrearSiniestro, db: Session = Depends(get_db), user: Usuario = Depends(get_current_user)):
    # Validaciones
    validate_foreign_keys(db, payload)

    try:
        require_role(user, [ROLE_ADMIN, ROLE_COORD, ROLE_OPER])  # Todos pueden crear

        # 1. Insertar siniestro
        s = Siniestro(
            IdCentro=payload.idCentro,
            Fecha=payload.fecha,
            Hora=payload.hora,
            IdTipoCuenta=payload.idTipoCuenta,
            Frustrado=payload.frustrado,
            Finalizado=payload.finalizado,
            Detalle=payload.detalle if payload.detalle and payload.detalle.strip() else None,
            IdRealizo=payload.idRealizo,
            Contemplar=True,
            EnlaceGoogleDrive=payload.enlaceGoogleDrive if payload.enlaceGoogleDrive and payload.enlaceGoogleDrive.strip() else None,
        )
        db.add(s)
        db.flush()  # para obtener IdSiniestro

        # 2. Insertar múltiples detalles de pérdida
        if payload.perdidas:  # Nueva estructura con múltiples pérdidas
            for perdida in payload.perdidas:
                # Validar que existe el tipo de pérdida
                if db.execute(select(TipoPerdida).where(TipoPerdida.idTipoPerdida == perdida.idTipoPerdida)).first() is None:
                    raise HTTPException(400, detail=f"idTipoPerdida {perdida.idTipoPerdida} no existe")
                
                det = SiniestroDetalle(
                    IdSiniestros=s.IdSiniestro,
                    IdTipoPerdida=perdida.idTipoPerdida,
                    Monto=perdida.monto,
                    Recuperado=int(perdida.recuperado),
                    Detalles=perdida.detalle,
                )
                db.add(det)
        else:  # Compatibilidad con estructura anterior (un solo detalle)
            if not all([payload.idTipoPerdida, payload.monto is not None, payload.recuperado is not None]):
                raise HTTPException(400, detail="Se requiere al menos una pérdida o los campos individuales")
            
            det = SiniestroDetalle(
                IdSiniestros=s.IdSiniestro,
                IdTipoPerdida=payload.idTipoPerdida,
                Monto=payload.monto,
                Recuperado=int(payload.recuperado),
                Detalles=payload.detalleSiniestro,
            )
            db.add(det)
        
        db.flush()

        # 3. Insertar múltiples implicados
        if payload.implicados:  # Nueva estructura con múltiples implicados
            for implicado_data in payload.implicados:
                # Validar que existe el sexo
                if db.execute(select(Sexo).where(Sexo.idSexo == implicado_data.idSexo)).first() is None:
                    raise HTTPException(400, detail=f"idSexo {implicado_data.idSexo} no existe")
                
                # Validar que existe el rango de edad
                if db.execute(select(RangoEdad).where(RangoEdad.idRangoEdad == implicado_data.idRangoEdad)).first() is None:
                    raise HTTPException(400, detail=f"idRangoEdad {implicado_data.idRangoEdad} no existe")
                
                next_id = db.execute(select(func.coalesce(func.max(Implicado.idImplicados), 0) + 1)).scalar_one()
                imp = Implicado(
                    idImplicados=next_id,
                    IdSiniestros=s.IdSiniestro,
                    IdSexo=implicado_data.idSexo,
                    IdRangoEdad=implicado_data.idRangoEdad,
                    Detalle=implicado_data.detalle,
                )
                db.add(imp)
                db.flush()
        else:  # Compatibilidad con estructura anterior (un solo implicado)
            if not all([payload.idsexoImplicado, payload.idRangoEdad]):
                raise HTTPException(400, detail="Se requiere al menos un implicado o los campos individuales")
            
            next_id = db.execute(select(func.coalesce(func.max(Implicado.idImplicados), 0) + 1)).scalar_one()
            imp = Implicado(
                idImplicados=next_id,
                IdSiniestros=s.IdSiniestro,
                IdSexo=payload.idsexoImplicado,
                IdRangoEdad=payload.idRangoEdad,
                Detalle=payload.detalleImplicado,
            )
            db.add(imp)
            db.flush()

        # 4. Crear boletín si se proporciona información
        if payload.boletin and (payload.boletin.boletin or payload.boletin.rutaFoto):
            boletin = Boletin(
                IdSiniestro=s.IdSiniestro,
                Boletin=payload.boletin.boletin,
                RutaFoto=payload.boletin.rutaFoto
            )
            db.add(boletin)
            db.flush()

        db.commit()
        
        # Registrar en bitácora con información detallada
        try:
            from app.services.bitacora_service import BitacoraService
            from fastapi import Request
            
            # Construir datos completos del siniestro creado
            datos_creacion = {
                "idSiniestro": s.IdSiniestro,
                "idCentro": payload.idCentro,
                "fecha": str(payload.fecha),
                "hora": str(payload.hora),
                "frustrado": payload.frustrado,
                "idTipoCuenta": payload.idTipoCuenta,
                "detalle": payload.detalle,
                "enlaceGoogleDrive": payload.enlaceGoogleDrive
            }
            
            # Información de pérdidas
            if payload.perdidas:
                datos_creacion["perdidas"] = [
                    {
                        "idTipoPerdida": p.idTipoPerdida,
                        "monto": float(p.monto),
                        "recuperado": p.recuperado,
                        "detalle": p.detalle
                    }
                    for p in payload.perdidas
                ]
            else:
                datos_creacion["perdida_unica"] = {
                    "idTipoPerdida": payload.idTipoPerdida,
                    "monto": float(payload.monto) if payload.monto else None,
                    "recuperado": payload.recuperado,
                    "detalle": payload.detalleSiniestro
                }
            
            # Información de implicados
            if payload.implicados:
                datos_creacion["implicados"] = [
                    {
                        "idSexo": i.idSexo,
                        "idRangoEdad": i.idRangoEdad,
                        "detalle": i.detalle
                    }
                    for i in payload.implicados
                ]
            else:
                datos_creacion["implicado_unico"] = {
                    "idSexo": payload.idsexoImplicado,
                    "idRangoEdad": payload.idRangoEdad,
                    "detalle": payload.detalleImplicado
                }
            
            # Información de boletín si existe
            if payload.boletin and (payload.boletin.boletin or payload.boletin.rutaFoto):
                datos_creacion["boletin"] = {
                    "texto": payload.boletin.boletin[:100] + "..." if payload.boletin.boletin and len(payload.boletin.boletin) > 100 else payload.boletin.boletin,
                    "rutaFoto": payload.boletin.rutaFoto
                }
            
            BitacoraService.registrar(
                db=db,
                id_usuario=user.IdUsuarios,
                codigo_accion=BitacoraService.CREAR,
                codigo_modulo=BitacoraService.SINIESTRO,
                descripcion=f"Creó siniestro #{s.IdSiniestro} - Sucursal: {payload.idCentro}, Tipo: {payload.idTipoCuenta}, Frustrado: {'Sí' if payload.frustrado else 'No'}",
                id_registro=str(s.IdSiniestro),
                datos_nuevos=datos_creacion
            )
        except Exception as e:
            print(f"Error al registrar en bitácora: {str(e)}")
        
        total_perdidas = len(payload.perdidas) if payload.perdidas else 1
        total_implicados = len(payload.implicados) if payload.implicados else 1
        boletin_creado = " con boletín" if payload.boletin and (payload.boletin.boletin or payload.boletin.rutaFoto) else ""
        return {"estatus": True, "mensaje": f"Siniestro creado con Id {s.IdSiniestro}, {total_perdidas} pérdida(s) y {total_implicados} implicado(s) registrado(s){boletin_creado}"}
    except IntegrityError as e:
        db.rollback()
        raise HTTPException(400, detail=f"Error de integridad: {str(e.orig)}")


@app.put("/siniestros/{idSiniestro}", response_model=RespuestaSimple)
def editar_siniestro(
    idSiniestro: int = Path(..., ge=1),
    payload: ActualizarSiniestro = ..., 
    db: Session = Depends(get_db), 
    user: Usuario = Depends(get_current_user),
):
    s = db.get(Siniestro, idSiniestro)
    if not s:
        raise HTTPException(404, detail="Siniestro no encontrado")

    # Todos los usuarios autenticados pueden editar (Admin, Admin CCTV, Supervisión CCTV, Monitorista)
    # Solo se restringe eliminación

    # Validaciones de FK según campos presentes
    validate_foreign_keys(db, payload)

    # ============================================================
    # CAPTURAR ESTADO ANTERIOR PARA BITÁCORA (antes de modificar)
    # ============================================================
    datos_anteriores = {
        "idCentro": s.IdCentro,
        "fecha": str(s.Fecha) if s.Fecha else None,
        "hora": str(s.Hora) if s.Hora else None,
        "idTipoCuenta": s.IdTipoCuenta,
        "frustrado": s.Frustrado,
        "finalizado": s.Finalizado,
        "contemplar": s.Contemplar,
        "detalle": s.Detalle,
        "enlaceGoogleDrive": s.EnlaceGoogleDrive,
        "perdidas_anteriores": [
            {
                "idDetalle": d.idSiniestrosDetelles,
                "idTipoPerdida": d.IdTipoPerdida,
                "monto": float(d.Monto) if d.Monto else 0,
                "recuperado": bool(d.Recuperado),
                "detalle": d.Detalles
            }
            for d in (s.detalles or [])
        ],
        "implicados_anteriores": [
            {
                "idImplicado": i.idImplicados,
                "idSexo": i.IdSexo,
                "idRangoEdad": i.IdRangoEdad,
                "detalle": i.Detalle
            }
            for i in (s.implicados or [])
        ],
        "totales_anteriores": {
            "perdidas": len(s.detalles) if s.detalles else 0,
            "implicados": len(s.implicados) if s.implicados else 0
        }
    }

    try:
        # 1. Actualizar campos básicos del siniestro
        def set_if(value, setter):
            if value is not None:
                setter(value)

        set_if(payload.idCentro, lambda v: setattr(s, "IdCentro", v))
        set_if(payload.fecha, lambda v: setattr(s, "Fecha", v))
        set_if(payload.hora, lambda v: setattr(s, "Hora", v))
        set_if(payload.idTipoCuenta, lambda v: setattr(s, "IdTipoCuenta", v))
        set_if(payload.frustrado, lambda v: setattr(s, "Frustrado", v))
        set_if(payload.finalizado, lambda v: setattr(s, "Finalizado", v))
        set_if(payload.detalle, lambda v: setattr(s, "Detalle", v if v and v.strip() else None))
        set_if(payload.idRealizo, lambda v: setattr(s, "IdRealizo", v))
        set_if(payload.enlaceGoogleDrive, lambda v: setattr(s, "EnlaceGoogleDrive", v if v and v.strip() else None))

        # Contemplar: solo admin
        if payload.contemplar is not None:
            if role == ROLE_ADMIN:
                s.Contemplar = payload.contemplar

        # 2. Gestión inteligente de pérdidas (UPDATE o INSERT según corresponda)
        if payload.perdidas:
            print(f"📊 Procesando {len(payload.perdidas)} pérdidas")
            
            # Obtener pérdidas existentes del siniestro
            perdidas_existentes = {p.idSiniestrosDetelles: p for p in s.detalles or []}
            perdidas_procesadas = set()
            
            for perdida_data in payload.perdidas:
                # Validar que existe el tipo de pérdida
                if db.execute(select(TipoPerdida).where(TipoPerdida.idTipoPerdida == perdida_data.idTipoPerdida)).first() is None:
                    raise HTTPException(400, detail=f"idTipoPerdida {perdida_data.idTipoPerdida} no existe")
                
                if perdida_data.idDetalle and perdida_data.idDetalle in perdidas_existentes:
                    # ACTUALIZAR pérdida existente
                    detalle_existente = perdidas_existentes[perdida_data.idDetalle]
                    detalle_existente.IdTipoPerdida = perdida_data.idTipoPerdida
                    detalle_existente.Monto = perdida_data.monto
                    detalle_existente.Recuperado = int(perdida_data.recuperado)
                    detalle_existente.Detalles = perdida_data.detalle
                    perdidas_procesadas.add(perdida_data.idDetalle)
                    print(f"🔄 Actualizada pérdida ID: {perdida_data.idDetalle}")
                else:
                    # CREAR nueva pérdida
                    nueva_perdida = SiniestroDetalle(
                        IdSiniestros=s.IdSiniestro,
                        IdTipoPerdida=perdida_data.idTipoPerdida,
                        Monto=perdida_data.monto,
                        Recuperado=int(perdida_data.recuperado),
                        Detalles=perdida_data.detalle,
                    )
                    db.add(nueva_perdida)
                    print(f"➕ Creada nueva pérdida")
            
            # Eliminar pérdidas que no están en la actualización
            for id_perdida, perdida_existente in perdidas_existentes.items():
                if id_perdida not in perdidas_procesadas:
                    db.delete(perdida_existente)
                    print(f"🗑️ Eliminada pérdida ID: {id_perdida}")

        # 3. Gestión inteligente de implicados (UPDATE o INSERT según corresponda)  
        if payload.implicados:
            print(f"👥 Procesando {len(payload.implicados)} implicados")
            
            # Obtener implicados existentes del siniestro
            implicados_existentes = {i.idImplicados: i for i in s.implicados or []}
            implicados_procesados = set()
            
            for implicado_data in payload.implicados:
                # Validar que existe el sexo
                if db.execute(select(Sexo).where(Sexo.idSexo == implicado_data.idSexo)).first() is None:
                    raise HTTPException(400, detail=f"idSexo {implicado_data.idSexo} no existe")
                
                # Validar que existe el rango de edad
                if db.execute(select(RangoEdad).where(RangoEdad.idRangoEdad == implicado_data.idRangoEdad)).first() is None:
                    raise HTTPException(400, detail=f"idRangoEdad {implicado_data.idRangoEdad} no existe")
                
                if implicado_data.idImplicado and implicado_data.idImplicado in implicados_existentes:
                    # ACTUALIZAR implicado existente
                    implicado_existente = implicados_existentes[implicado_data.idImplicado]
                    implicado_existente.IdSexo = implicado_data.idSexo
                    implicado_existente.IdRangoEdad = implicado_data.idRangoEdad
                    implicado_existente.Detalle = implicado_data.detalle
                    implicados_procesados.add(implicado_data.idImplicado)
                    print(f"� Actualizado implicado ID: {implicado_data.idImplicado}")
                else:
                    # CREAR nuevo implicado
                    next_id = db.execute(select(func.coalesce(func.max(Implicado.idImplicados), 0) + 1)).scalar_one()
                    nuevo_implicado = Implicado(
                        idImplicados=next_id,
                        IdSiniestros=s.IdSiniestro,
                        IdSexo=implicado_data.idSexo,
                        IdRangoEdad=implicado_data.idRangoEdad,
                        Detalle=implicado_data.detalle,
                    )
                    db.add(nuevo_implicado)
                    print(f"➕ Creado nuevo implicado ID: {next_id}")
            
            # Eliminar implicados que no están en la actualización
            for id_implicado, implicado_existente in implicados_existentes.items():
                if id_implicado not in implicados_procesados:
                    db.delete(implicado_existente)
                    print(f"🗑️ Eliminado implicado ID: {id_implicado}")

        # 4. Eliminar elementos especificados explícitamente (compatibilidad con API anterior)
        if payload.eliminar_perdidas:
            for detalle_id in payload.eliminar_perdidas:
                detalle = db.execute(select(SiniestroDetalle).where(
                    and_(SiniestroDetalle.IdSiniestros == s.IdSiniestro, 
                         SiniestroDetalle.idSiniestrosDetelles == detalle_id)
                )).scalar_one_or_none()
                if detalle:
                    db.delete(detalle)
                    print(f"🗑️ Eliminada pérdida específica ID: {detalle_id}")

        if payload.eliminar_implicados:
            for implicado_id in payload.eliminar_implicados:
                implicado = db.execute(select(Implicado).where(
                    and_(Implicado.IdSiniestros == s.IdSiniestro, 
                         Implicado.idImplicados == implicado_id)
                )).scalar_one_or_none()
                if implicado:
                    db.delete(implicado)
                    print(f"🗑️ Eliminado implicado específico ID: {implicado_id}")

        # 6. Compatibilidad con estructura anterior (actualizar primer detalle/implicado)
        if any(x is not None for x in [payload.idTipoPerdida, payload.monto, payload.recuperado, payload.detalleSiniestro]):
            first_det = s.detalles[0] if s.detalles else None
            if first_det:
                if payload.idTipoPerdida is not None:
                    first_det.IdTipoPerdida = payload.idTipoPerdida
                if payload.monto is not None:
                    first_det.Monto = payload.monto
                if payload.recuperado is not None:
                    first_det.Recuperado = int(payload.recuperado)
                if payload.detalleSiniestro is not None:
                    first_det.Detalles = payload.detalleSiniestro
            elif all(x is not None for x in [payload.idTipoPerdida, payload.monto, payload.recuperado]):
                # Crear detalle si no existe
                det = SiniestroDetalle(
                    IdSiniestros=s.IdSiniestro,
                    IdTipoPerdida=payload.idTipoPerdida,
                    Monto=payload.monto,
                    Recuperado=int(payload.recuperado),
                    Detalles=payload.detalleSiniestro,
                )
                db.add(det)

        if any(x is not None for x in [payload.idsexoImplicado, payload.idRangoEdad, payload.detalleImplicado]):
            first_imp = s.implicados[0] if s.implicados else None
            if first_imp:
                if payload.idsexoImplicado is not None:
                    first_imp.IdSexo = payload.idsexoImplicado
                if payload.idRangoEdad is not None:
                    first_imp.IdRangoEdad = payload.idRangoEdad
                if payload.detalleImplicado is not None:
                    first_imp.Detalle = payload.detalleImplicado
            elif all(x is not None for x in [payload.idsexoImplicado, payload.idRangoEdad]):
                # Crear implicado si no existe
                next_id = db.execute(select(func.coalesce(func.max(Implicado.idImplicados), 0) + 1)).scalar_one()
                imp = Implicado(
                    idImplicados=next_id,
                    IdSiniestros=s.IdSiniestro,
                    IdSexo=payload.idsexoImplicado,
                    IdRangoEdad=payload.idRangoEdad,
                    Detalle=payload.detalleImplicado,
                )
                db.add(imp)

        db.commit()
        
        # Registrar en bitácora con los campos realmente modificados
        try:
            from app.services.bitacora_service import BitacoraService
            
            # Construir objeto con los campos que fueron enviados en el payload
            datos_modificados = {}
            
            # Campos básicos del siniestro
            if payload.idCentro is not None:
                datos_modificados["idCentro"] = payload.idCentro
            if payload.fecha is not None:
                datos_modificados["fecha"] = str(payload.fecha)
            if payload.hora is not None:
                datos_modificados["hora"] = str(payload.hora)
            if payload.idTipoCuenta is not None:
                datos_modificados["idTipoCuenta"] = payload.idTipoCuenta
            if payload.frustrado is not None:
                datos_modificados["frustrado"] = payload.frustrado
            if payload.finalizado is not None:
                datos_modificados["finalizado"] = payload.finalizado
            if payload.detalle is not None:
                datos_modificados["detalle"] = payload.detalle
            if payload.contemplar is not None:
                datos_modificados["contemplar"] = payload.contemplar
            if payload.enlaceGoogleDrive is not None:
                datos_modificados["enlaceGoogleDrive"] = payload.enlaceGoogleDrive
            
            # Información de pérdidas modificadas
            if payload.perdidas:
                datos_modificados["perdidas_modificadas"] = [
                    {
                        "idDetalle": p.idDetalle,
                        "idTipoPerdida": p.idTipoPerdida,
                        "monto": float(p.monto),
                        "recuperado": p.recuperado
                    }
                    for p in payload.perdidas
                ]
            
            # Información de implicados modificados
            if payload.implicados:
                datos_modificados["implicados_modificados"] = [
                    {
                        "idImplicado": i.idImplicado,
                        "idSexo": i.idSexo,
                        "idRangoEdad": i.idRangoEdad
                    }
                    for i in payload.implicados
                ]
            
            # Campos de compatibilidad (estructura anterior)
            if payload.idTipoPerdida is not None:
                datos_modificados["idTipoPerdida"] = payload.idTipoPerdida
            if payload.monto is not None:
                datos_modificados["monto"] = float(payload.monto)
            if payload.recuperado is not None:
                datos_modificados["recuperado"] = payload.recuperado
            if payload.idsexoImplicado is not None:
                datos_modificados["idsexoImplicado"] = payload.idsexoImplicado
            if payload.idRangoEdad is not None:
                datos_modificados["idRangoEdad"] = payload.idRangoEdad
            
            # Totales finales después de la modificación
            datos_modificados["totales_finales"] = {
                "perdidas": len(s.detalles) if s.detalles else 0,
                "implicados": len(s.implicados) if s.implicados else 0
            }
            
            BitacoraService.registrar(
                db=db,
                id_usuario=user.IdUsuarios,
                codigo_accion=BitacoraService.MODIFICAR,
                codigo_modulo=BitacoraService.SINIESTRO,
                descripcion=f"Modificó siniestro #{idSiniestro}",
                id_registro=str(idSiniestro),
                datos_anteriores=datos_anteriores,  # Estado antes de modificar
                datos_nuevos=datos_modificados      # Campos que se modificaron
            )
        except Exception as e:
            print(f"Error al registrar en bitácora: {str(e)}")
        
        # Contar elementos actualizados
        total_perdidas = len(s.detalles) if s.detalles else 0
        total_implicados = len(s.implicados) if s.implicados else 0
        
        return {"estatus": True, "mensaje": f"Siniestro {idSiniestro} actualizado. {total_perdidas} pérdida(s), {total_implicados} implicado(s)"}
        
    except IntegrityError as e:
        db.rollback()
        raise HTTPException(400, detail=f"Error de integridad: {str(e.orig)}")


@app.get("/siniestros", dependencies=[Depends(get_current_user)])
def listar_siniestros(anio: Optional[int] = None, db: Session = Depends(get_db)):
    """
    Listar todos los siniestros con información completa
    Parámetro opcional anio para filtrar por año
    """
    try:
        # Consulta para obtener siniestros con relaciones
        query = db.query(Siniestro).options(
            selectinload(Siniestro.tipo),
            selectinload(Siniestro.centro),
            selectinload(Siniestro.realizo),
            selectinload(Siniestro.detalles),
            selectinload(Siniestro.implicados)
        )
        
        # Filtrar por año si se proporciona
        if anio:
            query = query.filter(func.year(Siniestro.Fecha) == anio)
        
        siniestros = query.all()
        
        # Formatear datos
        siniestros_data = []
        for s in siniestros:
            # Calcular monto total de pérdidas (solo las NO recuperadas)
            monto_total = sum(detalle.Monto for detalle in s.detalles if not detalle.Recuperado)
            # Calcular monto recuperado (solo las recuperadas)
            monto_recuperado = sum(detalle.Monto for detalle in s.detalles if detalle.Recuperado)
            
            siniestros_data.append({
                "IdSiniestro": s.IdSiniestro,
                "IdCentro": s.IdCentro,
                "Fecha": s.Fecha.strftime('%Y-%m-%d'),
                "Hora": s.Hora.strftime('%H:%M:%S') if s.Hora else None,
                "TipoSiniestro": s.tipo.Cuenta if s.tipo else "N/A",
                "IdTipoCuenta": s.IdTipoCuenta,
                "Frustrado": s.Frustrado,
                "Finalizado": s.Finalizado,
                "Detalle": s.Detalle,
                "Contemplar": s.Contemplar,
                "Sucursal": s.centro.Sucursales if s.centro else "N/A",
                "Usuario": s.realizo.NombreUsuario if s.realizo else "N/A",
                "MontoTotal": monto_total,
                "MontoRecuperado": monto_recuperado,
                "CantidadDetalles": len(s.detalles),
                "CantidadImplicados": len(s.implicados),
                "EnlaceGoogleDrive": s.EnlaceGoogleDrive
            })
        
        return {
            "success": True,
            "data": siniestros_data,
            "total": len(siniestros_data)
        }
        
    except Exception as e:
        print(f"Error en listar_siniestros: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error al obtener siniestros: {str(e)}"
        )

@app.get("/siniestros/{idSiniestro}", response_model=RespuestaConsultaSiniestro)
def consultar_siniestro_por_id(
    idSiniestro: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    # Permisos: Admin, Coord, Operador, Gerente (si existiera). Aquí admitimos cualquiera autenticado
    s = db.get(Siniestro, idSiniestro)
    if not s:
        return {"estatus": False, "mensaje": "No encontrado", "siniestro": None}
    # precarga relaciones
    _ = s.detalles, s.implicados
    out = to_out_item(s)
    return {"estatus": True, "mensaje": "OK", "siniestro": out}


@app.get("/siniestros/tipo/{idTipoSiniestro}", response_model=RespuestaListaSiniestro)
def consultar_siniestros_por_tipo(
    idTipoSiniestro: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    q = db.execute(select(Siniestro).where(Siniestro.IdTipoCuenta == idTipoSiniestro)).scalars().all()
    items = []
    for s in q:
        _ = s.detalles, s.implicados
        items.append(to_out_item(s))
    return {"estatus": True, "mensaje": f"{len(items)} registro(s)", "siniestros": items}


@app.get("/siniestros/fecha/{fecha}", response_model=RespuestaListaSiniestro)
def consultar_siniestros_por_fecha(
    fecha: date,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    q = db.execute(select(Siniestro).where(Siniestro.Fecha == fecha)).scalars().all()
    items = []
    for s in q:
        _ = s.detalles, s.implicados
        items.append(to_out_item(s))
    return {"estatus": True, "mensaje": f"{len(items)} registro(s)", "siniestros": items}


@app.delete("/siniestros/{idSiniestro}", response_model=RespuestaSimple)
def eliminar_siniestro(
    idSiniestro: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    # Permisos: SOLO Administradores (ID: 1)
    require_role(user, [ROLE_ADMIN])
    
    print(f"🗑️ Admin {user.NombreUsuario} eliminando siniestro {idSiniestro}")

    s = db.get(Siniestro, idSiniestro)
    if not s:
        raise HTTPException(404, detail="Siniestro no encontrado")

    # Contar elementos a eliminar
    num_perdidas = len(s.detalles or [])
    num_implicados = len(s.implicados or [])
    
    print(f"📊 Eliminando {num_perdidas} pérdidas y {num_implicados} implicados")

    # Borrar hijos manualmente por restricciones NO ACTION
    for det in list(s.detalles or []):
        db.delete(det)
    for imp in list(s.implicados or []):
        db.delete(imp)
    db.flush()

    db.delete(s)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.ELIMINAR,
            codigo_modulo=BitacoraService.SINIESTRO,
            descripcion=f"Eliminó siniestro #{idSiniestro} (con {num_perdidas} pérdidas y {num_implicados} implicados)",
            id_registro=str(idSiniestro)
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    print(f"✅ Siniestro {idSiniestro} eliminado completamente")
    return {"estatus": True, "mensaje": f"Siniestro {idSiniestro} eliminado exitosamente junto con {num_perdidas} pérdidas y {num_implicados} implicados"}


# ========================
# Endpoints para gestión específica de pérdidas e implicados
# ========================

@app.post("/siniestros/{idSiniestro}/perdidas", response_model=RespuestaSimple)
def agregar_perdida(
    idSiniestro: int = Path(..., ge=1),
    perdida: DetallePerdida = ...,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    require_role(user, [ROLE_ADMIN, ROLE_COORD])  # Solo admin y coord pueden agregar
    
    s = db.get(Siniestro, idSiniestro)
    if not s:
        raise HTTPException(404, detail="Siniestro no encontrado")
    
    # Validar que existe el tipo de pérdida
    if db.execute(select(TipoPerdida).where(TipoPerdida.idTipoPerdida == perdida.idTipoPerdida)).first() is None:
        raise HTTPException(400, detail=f"idTipoPerdida {perdida.idTipoPerdida} no existe")
    
    det = SiniestroDetalle(
        IdSiniestros=s.IdSiniestro,
        IdTipoPerdida=perdida.idTipoPerdida,
        Monto=perdida.monto,
        Recuperado=int(perdida.recuperado),
        Detalles=perdida.detalle,
    )
    db.add(det)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.CREAR,
            codigo_modulo=BitacoraService.SINIESTRO,
            descripcion=f"Agregó pérdida al siniestro #{idSiniestro} (Tipo: {perdida.idTipoPerdida}, Monto: ${perdida.monto})",
            id_registro=str(idSiniestro),
            datos_nuevos={
                "idTipoPerdida": perdida.idTipoPerdida,
                "monto": float(perdida.monto),
                "recuperado": perdida.recuperado,
                "detalle": perdida.detalle
            }
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"estatus": True, "mensaje": f"Pérdida agregada al siniestro {idSiniestro}"}


@app.post("/siniestros/{idSiniestro}/implicados", response_model=RespuestaSimple)
def agregar_implicado(
    idSiniestro: int = Path(..., ge=1),
    implicado: DetalleImplicado = ...,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    require_role(user, [ROLE_ADMIN, ROLE_COORD])  # Solo admin y coord pueden agregar
    
    s = db.get(Siniestro, idSiniestro)
    if not s:
        raise HTTPException(404, detail="Siniestro no encontrado")
    
    # Validaciones
    if db.execute(select(Sexo).where(Sexo.idSexo == implicado.idSexo)).first() is None:
        raise HTTPException(400, detail=f"idSexo {implicado.idSexo} no existe")
    
    if db.execute(select(RangoEdad).where(RangoEdad.idRangoEdad == implicado.idRangoEdad)).first() is None:
        raise HTTPException(400, detail=f"idRangoEdad {implicado.idRangoEdad} no existe")
    
    next_id = db.execute(select(func.coalesce(func.max(Implicado.idImplicados), 0) + 1)).scalar_one()
    imp = Implicado(
        idImplicados=next_id,
        IdSiniestros=s.IdSiniestro,
        IdSexo=implicado.idSexo,
        IdRangoEdad=implicado.idRangoEdad,
        Detalle=implicado.detalle,
    )
    db.add(imp)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.CREAR,
            codigo_modulo=BitacoraService.SINIESTRO,
            descripcion=f"Agregó implicado al siniestro #{idSiniestro} (Sexo: {implicado.idSexo}, RangoEdad: {implicado.idRangoEdad})",
            id_registro=str(idSiniestro),
            datos_nuevos={
                "idSexo": implicado.idSexo,
                "idRangoEdad": implicado.idRangoEdad,
                "detalle": implicado.detalle
            }
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"estatus": True, "mensaje": f"Implicado agregado al siniestro {idSiniestro}"}


@app.delete("/siniestros/{idSiniestro}/perdidas/{idDetalle}", response_model=RespuestaSimple)
def eliminar_perdida(
    idSiniestro: int = Path(..., ge=1),
    idDetalle: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    # Permisos: SOLO Administradores (ID: 1)
    require_role(user, [ROLE_ADMIN])
    
    detalle = db.execute(select(SiniestroDetalle).where(
        and_(SiniestroDetalle.IdSiniestros == idSiniestro, 
             SiniestroDetalle.idSiniestrosDetelles == idDetalle)
    )).scalar_one_or_none()
    
    if not detalle:
        raise HTTPException(404, detail="Pérdida no encontrada")
    
    db.delete(detalle)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.ELIMINAR,
            codigo_modulo=BitacoraService.SINIESTRO,
            descripcion=f"Eliminó pérdida #{idDetalle} del siniestro #{idSiniestro}",
            id_registro=str(idSiniestro)
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"estatus": True, "mensaje": f"Pérdida eliminada del siniestro {idSiniestro}"}


@app.delete("/siniestros/{idSiniestro}/implicados/{idImplicado}", response_model=RespuestaSimple)
def eliminar_implicado(
    idSiniestro: int = Path(..., ge=1),
    idImplicado: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    # Permisos: SOLO Administradores (ID: 1)
    require_role(user, [ROLE_ADMIN])
    
    implicado = db.execute(select(Implicado).where(
        and_(Implicado.IdSiniestros == idSiniestro, 
             Implicado.idImplicados == idImplicado)
    )).scalar_one_or_none()
    
    if not implicado:
        raise HTTPException(404, detail="Implicado no encontrado")
    
    db.delete(implicado)
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=BitacoraService.ELIMINAR,
            codigo_modulo=BitacoraService.SINIESTRO,
            descripcion=f"Eliminó implicado #{idImplicado} del siniestro #{idSiniestro}",
            id_registro=str(idSiniestro)
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"estatus": True, "mensaje": f"Implicado eliminado del siniestro {idSiniestro}"}


# ========================
# Endpoints de Boletines
# ========================

@app.post("/siniestros/{idSiniestro}/boletin", response_model=RespuestaSimple)
def crear_actualizar_boletin(
    idSiniestro: int = Path(..., ge=1),
    boletin: str = "",
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    """Crear o actualizar descripción del boletín para un siniestro"""
    require_role(user, [ROLE_ADMIN, ROLE_COORD, ROLE_OPER])
    
    s = db.get(Siniestro, idSiniestro)
    if not s:
        raise HTTPException(404, detail="Siniestro no encontrado")
    
    # Verificar si ya existe un boletín
    boletin_existente = db.execute(select(Boletin).where(Boletin.IdSiniestro == idSiniestro)).scalar_one_or_none()
    
    if boletin_existente:
        # Actualizar boletín existente
        boletin_existente.Boletin = boletin
        mensaje = f"Boletín actualizado para siniestro {idSiniestro}"
        accion_bitacora = "MODIFICAR"
    else:
        # Crear nuevo boletín
        nuevo_boletin = Boletin(
            IdSiniestro=idSiniestro,
            Boletin=boletin,
            RutaFoto=None
        )
        db.add(nuevo_boletin)
        mensaje = f"Boletín creado para siniestro {idSiniestro}"
        accion_bitacora = "CREAR"
    
    db.commit()
    
    # Registrar en bitácora
    try:
        from app.services.bitacora_service import BitacoraService
        BitacoraService.registrar(
            db=db,
            id_usuario=user.IdUsuarios,
            codigo_accion=getattr(BitacoraService, accion_bitacora),
            codigo_modulo=BitacoraService.BOLETIN,
            descripcion=f"{accion_bitacora.capitalize()} boletín para siniestro #{idSiniestro}",
            id_registro=str(idSiniestro),
            datos_nuevos={"boletin": boletin[:100] + "..." if len(boletin) > 100 else boletin}
        )
    except Exception as e:
        print(f"Error al registrar en bitácora: {str(e)}")
    
    return {"estatus": True, "mensaje": mensaje}


@app.get("/siniestros/{idSiniestro}/boletin")
def obtener_boletin_completo(
    idSiniestro: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user),
):
    """Obtener información completa del boletín desde vista_boletines"""
    try:
        # Consultar la vista vista_boletines
        query = text("""
            SELECT 
                IdSiniestro,
                uden,
                Fecha,
                Hora,
                tipo_siniestro,
                sucursal,
                zona,
                descripcion_boletin,
                ruta_foto
            FROM vista_boletines
            WHERE IdSiniestro = :id_siniestro
        """)
        
        result = db.execute(query, {"id_siniestro": idSiniestro}).fetchone()
        
        if not result:
            return {
                "estatus": False, 
                "mensaje": "No hay información de boletín para este siniestro", 
                "boletin": None
            }
        
        # Formatear hora correctamente (puede ser timedelta o datetime)
        hora_formateada = None
        if result.Hora:
            if hasattr(result.Hora, 'strftime'):
                # Es datetime
                hora_formateada = result.Hora.strftime('%H:%M:%S')
            else:
                # Es timedelta (tipo TIME en MySQL)
                total_seconds = int(result.Hora.total_seconds())
                hours = total_seconds // 3600
                minutes = (total_seconds % 3600) // 60
                seconds = total_seconds % 60
                hora_formateada = f"{hours:02d}:{minutes:02d}:{seconds:02d}"
        
        return {
            "estatus": True,
            "mensaje": "Información del boletín obtenida exitosamente",
            "boletin": {
                "idSiniestro": result.IdSiniestro,
                "uden": result.uden,
                "fecha": result.Fecha.strftime('%d/%m/%Y') if result.Fecha else None,
                "hora": hora_formateada,
                "tipoSiniestro": result.tipo_siniestro,
                "sucursal": result.sucursal,
                "zona": result.zona,
                "boletin": result.descripcion_boletin,  # Frontend espera "boletin" en lugar de "descripcion"
                "descripcion": result.descripcion_boletin,
                "rutaFoto": result.ruta_foto
            }
        }
        
    except Exception as e:
        print(f"❌ Error obteniendo boletín: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Error al obtener información del boletín: {str(e)}"
        )


# Endpoint antiguo comentado - usar /siniestros/{idSiniestro}/foto/subir en su lugar
# @app.post("/upload-foto/{idSiniestro}")
# async def subir_foto_siniestro(
#     idSiniestro: int = Path(..., ge=1),
#     file: UploadFile = File(...),
#     db: Session = Depends(get_db),
#     user: Usuario = Depends(get_current_user),
# ):
#     """Subir foto para un siniestro"""
#     require_role(user, [ROLE_ADMIN, ROLE_COORD, ROLE_OPER])
#     
#     # Verificar que el siniestro existe
#     s = db.get(Siniestro, idSiniestro)
#     if not s:
#         raise HTTPException(404, detail="Siniestro no encontrado")
#     
#     # Crear directorio si no existe
#     upload_dir = f"uploads/siniestros/{idSiniestro}"
#     os.makedirs(upload_dir, exist_ok=True)
#     
#     # Generar nombre único para el archivo
#     file_extension = file.filename.split('.')[-1] if '.' in file.filename else 'jpg'
#     filename = f"foto_siniestro_{idSiniestro}.{file_extension}"
#     file_path = os.path.join(upload_dir, filename)
#     
#     # Guardar archivo
#     try:
#         with open(file_path, "wb") as buffer:
#             content = await file.read()
#             buffer.write(content)
#     except Exception as e:
#         raise HTTPException(500, detail=f"Error al guardar archivo: {str(e)}")
#     
#     # Actualizar o crear boletín con la ruta de la foto
#     boletin_existente = db.execute(select(Boletin).where(Boletin.IdSiniestro == idSiniestro)).scalar_one_or_none()
#     
#     if boletin_existente:
#         boletin_existente.RutaFoto = file_path
#     else:
#         nuevo_boletin = Boletin(
#             IdSiniestro=idSiniestro,
#             RutaFoto=file_path
#         )
#         db.add(nuevo_boletin)
#     
#     db.commit()
#     
#     return {
#         "estatus": True,
#         "mensaje": "Foto subida exitosamente",
#         "rutaFoto": file_path,
#         "nombreArchivo": filename
#     }


# ========================
# Endpoints de Estadísticas y Reportes
# ========================

@app.get("/estadisticas/generales", response_model=EstadisticasGenerales)
def estadisticas_generales(
    anio: Optional[int] = None,
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Obtener estadísticas generales de siniestros"""
    
    # Construir query base
    query = select(Siniestro)
    
    # Filtro por año (prioritario si se proporciona)
    if anio:
        query = query.where(func.year(Siniestro.Fecha) == anio)
    elif fecha_inicio and fecha_fin:
        query = query.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
    elif fecha_inicio:
        query = query.where(Siniestro.Fecha >= fecha_inicio)
    elif fecha_fin:
        query = query.where(Siniestro.Fecha <= fecha_fin)
    
    siniestros = db.execute(query).scalars().all()
    
    # Calcular estadísticas
    total_siniestros = len(siniestros)
    siniestros_frustrados = sum(1 for s in siniestros if s.Frustrado)
    siniestros_consumados = sum(1 for s in siniestros if not s.Frustrado)
    siniestros_pendientes = sum(1 for s in siniestros if not s.Finalizado)
    
    # Calcular montos
    monto_total_perdidas = 0.0
    monto_total_recuperado = 0.0
    
    for s in siniestros:
        for detalle in s.detalles or []:
            if detalle.Recuperado:
                # Si está marcado como recuperado, suma al monto recuperado
                monto_total_recuperado += detalle.Monto
            else:
                # Si NO está recuperado, suma al monto de pérdidas reales
                monto_total_perdidas += detalle.Monto
    
    # Calcular porcentajes
    porcentaje_frustrados = (siniestros_frustrados / total_siniestros * 100) if total_siniestros > 0 else 0
    porcentaje_recuperacion = (monto_total_recuperado / monto_total_perdidas * 100) if monto_total_perdidas > 0 else 0
    
    return EstadisticasGenerales(
        total_siniestros=total_siniestros,
        siniestros_frustrados=siniestros_frustrados,
        siniestros_consumados=siniestros_consumados,
        siniestros_pendientes=siniestros_pendientes,
        porcentaje_frustrados=round(porcentaje_frustrados, 2),
        monto_total_perdidas=round(monto_total_perdidas, 2),
        monto_total_recuperado=round(monto_total_recuperado, 2),
        porcentaje_recuperacion=round(porcentaje_recuperacion, 2)
    )


@app.get("/estadisticas/por-tipo", response_model=List[EstadisticasPorTipo])
def estadisticas_por_tipo(
    anio: Optional[int] = None,
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Estadísticas agrupadas por tipo de siniestro"""
    
    # Query corregida: contar siniestros únicos, pérdidas NO recuperadas y montos recuperados
    query = select(
        TipoSiniestro.Cuenta,
        func.count(func.distinct(Siniestro.IdSiniestro)).label('cantidad'),
        func.coalesce(func.sum(case((SiniestroDetalle.Recuperado == False, SiniestroDetalle.Monto), else_=0)), 0).label('monto_total'),
        func.coalesce(func.sum(case((SiniestroDetalle.Recuperado == True, SiniestroDetalle.Monto), else_=0)), 0).label('monto_recuperado')
    ).select_from(
        Siniestro.__table__.join(TipoSiniestro.__table__, Siniestro.IdTipoCuenta == TipoSiniestro.idTipoSiniestro)
        .outerjoin(SiniestroDetalle.__table__, Siniestro.IdSiniestro == SiniestroDetalle.IdSiniestros)
    ).group_by(TipoSiniestro.idTipoSiniestro, TipoSiniestro.Cuenta)
    
    # Filtro por año (prioritario)
    if anio:
        query = query.where(func.year(Siniestro.Fecha) == anio)
    elif fecha_inicio and fecha_fin:
        query = query.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
    elif fecha_inicio:
        query = query.where(Siniestro.Fecha >= fecha_inicio)
    elif fecha_fin:
        query = query.where(Siniestro.Fecha <= fecha_fin)
    
    resultados = db.execute(query).all()
    
    # Calcular total para porcentajes
    total_siniestros = sum(r.cantidad for r in resultados)
    
    estadisticas = []
    for r in resultados:
        porcentaje = (r.cantidad / total_siniestros * 100) if total_siniestros > 0 else 0
        estadisticas.append(EstadisticasPorTipo(
            tipo_siniestro=r.Cuenta,
            cantidad=r.cantidad,
            monto_total=float(r.monto_total),
            monto_recuperado=float(r.monto_recuperado),
            porcentaje_del_total=round(porcentaje, 2)
        ))
    
    return sorted(estadisticas, key=lambda x: x.cantidad, reverse=True)


@app.get("/estadisticas/por-sucursal", response_model=List[EstadisticasPorSucursal])
def estadisticas_por_sucursal(
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    limite: int = 20,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Estadísticas agrupadas por sucursal"""
    
    # Query corregida: contar siniestros únicos, no detalles
    query = select(
        Sucursal.Sucursales,
        Zona.zona,
        func.count(func.distinct(Siniestro.IdSiniestro)).label('cantidad_siniestros'),
        func.coalesce(func.sum(SiniestroDetalle.Monto), 0).label('monto_total'),
        func.max(Siniestro.Fecha).label('ultimo_siniestro')
    ).select_from(
        Siniestro.__table__
        .join(Sucursal.__table__, Siniestro.IdCentro == Sucursal.IdCentro)
        .join(Zona.__table__, Sucursal.idZona == Zona.idZona)
        .outerjoin(SiniestroDetalle.__table__, Siniestro.IdSiniestro == SiniestroDetalle.IdSiniestros)
    ).group_by(Sucursal.IdCentro, Sucursal.Sucursales, Zona.zona)
    
    if fecha_inicio and fecha_fin:
        query = query.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
    elif fecha_inicio:
        query = query.where(Siniestro.Fecha >= fecha_inicio)
    elif fecha_fin:
        query = query.where(Siniestro.Fecha <= fecha_fin)
    
    query = query.order_by(func.count(func.distinct(Siniestro.IdSiniestro)).desc()).limit(limite)
    
    resultados = db.execute(query).all()
    
    estadisticas = []
    for r in resultados:
        estadisticas.append(EstadisticasPorSucursal(
            sucursal=r.Sucursales,
            zona=r.zona,
            cantidad_siniestros=r.cantidad_siniestros,
            monto_total=float(r.monto_total),
            ultimo_siniestro=r.ultimo_siniestro
        ))
    
    return estadisticas


@app.get("/estadisticas/por-zona", response_model=List[EstadisticasPorZona])
def estadisticas_por_zona(
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Estadísticas completas agrupadas por zona geográfica"""
    
    # Query principal para obtener estadísticas básicas por zona
    query_base = select(
        Zona.zona,
        func.count(func.distinct(Siniestro.IdSiniestro)).label('cantidad_siniestros'),
        func.coalesce(func.sum(
            case((SiniestroDetalle.Recuperado == False, SiniestroDetalle.Monto), else_=0)
        ), 0).label('monto_total_perdidas'),
        func.count(func.distinct(Sucursal.IdCentro)).label('sucursales_en_zona')
    ).select_from(
        Zona.__table__
        .join(Sucursal.__table__, Zona.idZona == Sucursal.idZona)
        .outerjoin(Siniestro.__table__, Sucursal.IdCentro == Siniestro.IdCentro)
        .outerjoin(SiniestroDetalle.__table__, Siniestro.IdSiniestro == SiniestroDetalle.IdSiniestros)
    ).group_by(Zona.idZona, Zona.zona)
    
    # Aplicar filtros de fecha
    if fecha_inicio and fecha_fin:
        query_base = query_base.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
    elif fecha_inicio:
        query_base = query_base.where(Siniestro.Fecha >= fecha_inicio)
    elif fecha_fin:
        query_base = query_base.where(Siniestro.Fecha <= fecha_fin)
    
    resultados_base = db.execute(query_base).all()
    
    # Calcular total de siniestros para porcentajes
    total_siniestros = sum(r.cantidad_siniestros for r in resultados_base)
    
    estadisticas = []
    
    for r in resultados_base:
        # Obtener tipo de siniestro más frecuente en la zona
        query_tipo_siniestro = select(
            TipoSiniestro.Cuenta,
            func.count(func.distinct(Siniestro.IdSiniestro)).label('cantidad')
        ).select_from(
            Siniestro.__table__
            .join(Sucursal.__table__, Siniestro.IdCentro == Sucursal.IdCentro)
            .join(Zona.__table__, Sucursal.idZona == Zona.idZona)
            .join(TipoSiniestro.__table__, Siniestro.IdTipoCuenta == TipoSiniestro.idTipoSiniestro)
        ).where(Zona.zona == r.zona).group_by(TipoSiniestro.idTipoSiniestro, TipoSiniestro.Cuenta).order_by(func.count(func.distinct(Siniestro.IdSiniestro)).desc()).limit(1)
        
        # Aplicar mismos filtros de fecha
        if fecha_inicio and fecha_fin:
            query_tipo_siniestro = query_tipo_siniestro.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
        elif fecha_inicio:
            query_tipo_siniestro = query_tipo_siniestro.where(Siniestro.Fecha >= fecha_inicio)
        elif fecha_fin:
            query_tipo_siniestro = query_tipo_siniestro.where(Siniestro.Fecha <= fecha_fin)
            
        tipo_siniestro_resultado = db.execute(query_tipo_siniestro).first()
        tipo_siniestro_frecuente = tipo_siniestro_resultado.Cuenta if tipo_siniestro_resultado else "N/A"
        
        # Obtener tipo de pérdida más frecuente en la zona
        query_tipo_perdida = select(
            TipoPerdida.TipoPerdida,
            func.count(SiniestroDetalle.idSiniestrosDetelles).label('cantidad')
        ).select_from(
            SiniestroDetalle.__table__
            .join(Siniestro.__table__, SiniestroDetalle.IdSiniestros == Siniestro.IdSiniestro)
            .join(Sucursal.__table__, Siniestro.IdCentro == Sucursal.IdCentro)
            .join(Zona.__table__, Sucursal.idZona == Zona.idZona)
            .join(TipoPerdida.__table__, SiniestroDetalle.IdTipoPerdida == TipoPerdida.idTipoPerdida)
        ).where(Zona.zona == r.zona).group_by(TipoPerdida.idTipoPerdida, TipoPerdida.TipoPerdida).order_by(func.count(SiniestroDetalle.idSiniestrosDetelles).desc()).limit(1)
        
        # Aplicar mismos filtros de fecha
        if fecha_inicio and fecha_fin:
            query_tipo_perdida = query_tipo_perdida.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
        elif fecha_inicio:
            query_tipo_perdida = query_tipo_perdida.where(Siniestro.Fecha >= fecha_inicio)
        elif fecha_fin:
            query_tipo_perdida = query_tipo_perdida.where(Siniestro.Fecha <= fecha_fin)
            
        tipo_perdida_resultado = db.execute(query_tipo_perdida).first()
        tipo_perdida_frecuente = tipo_perdida_resultado.TipoPerdida if tipo_perdida_resultado else "N/A"
        
        # Calcular porcentaje del total
        porcentaje = (r.cantidad_siniestros / total_siniestros * 100) if total_siniestros > 0 else 0
        
        estadisticas.append(EstadisticasPorZona(
            zona=r.zona,
            cantidad_siniestros=r.cantidad_siniestros,
            monto_total_perdidas=float(r.monto_total_perdidas),
            tipo_siniestro_frecuente=tipo_siniestro_frecuente,
            tipo_perdida_frecuente=tipo_perdida_frecuente,
            sucursales_en_zona=r.sucursales_en_zona,
            porcentaje_del_total=round(porcentaje, 2)
        ))
    
    return sorted(estadisticas, key=lambda x: x.cantidad_siniestros, reverse=True)


@app.get("/estadisticas/por-zona-detalladas", response_model=List[EstadisticasZonaDetalladas])
def estadisticas_por_zona_detalladas(
    anio: Optional[int] = None,
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """
    Estadísticas detalladas por zona con información completa:
    - Total de sucursales por zona
    - Total de siniestros (frustrados y consumados)
    - Montos de pérdida y recuperación
    - Desglose por tipo de siniestro en cada zona
    """
    
    # Obtener todas las zonas
    zonas_query = select(Zona.zona, Zona.idZona).distinct()
    zonas = db.execute(zonas_query).all()
    
    estadisticas_detalladas = []
    
    for zona_row in zonas:
        zona_nombre = zona_row.zona
        zona_id = zona_row.idZona
        
        # Base query para siniestros de esta zona
        siniestros_zona_query = (
            select(Siniestro.IdSiniestro)
            .join(Sucursal, Siniestro.IdCentro == Sucursal.IdCentro)
            .where(Sucursal.idZona == zona_id)
        )
        
        # Aplicar filtros de fecha
        if anio:
            siniestros_zona_query = siniestros_zona_query.where(func.year(Siniestro.Fecha) == anio)
        elif fecha_inicio and fecha_fin:
            siniestros_zona_query = siniestros_zona_query.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
        elif fecha_inicio:
            siniestros_zona_query = siniestros_zona_query.where(Siniestro.Fecha >= fecha_inicio)
        elif fecha_fin:
            siniestros_zona_query = siniestros_zona_query.where(Siniestro.Fecha <= fecha_fin)
        
        # 1. Total de sucursales en esta zona
        sucursales_query = select(func.count(Sucursal.IdCentro)).where(Sucursal.idZona == zona_id)
        total_sucursales = db.execute(sucursales_query).scalar() or 0
        
        # 2. Total de siniestros (frustrados y consumados)
        siniestros_frustrados_query = (
            select(func.count(Siniestro.IdSiniestro))
            .join(Sucursal, Siniestro.IdCentro == Sucursal.IdCentro)
            .where(Sucursal.idZona == zona_id, Siniestro.Frustrado == True)
        )
        siniestros_consumados_query = (
            select(func.count(Siniestro.IdSiniestro))
            .join(Sucursal, Siniestro.IdCentro == Sucursal.IdCentro)
            .where(Sucursal.idZona == zona_id, Siniestro.Frustrado == False)
        )
        
        # Aplicar filtro de año o fecha
        if anio:
            siniestros_frustrados_query = siniestros_frustrados_query.where(func.year(Siniestro.Fecha) == anio)
            siniestros_consumados_query = siniestros_consumados_query.where(func.year(Siniestro.Fecha) == anio)
        else:
            if fecha_inicio:
                siniestros_frustrados_query = siniestros_frustrados_query.where(Siniestro.Fecha >= fecha_inicio)
                siniestros_consumados_query = siniestros_consumados_query.where(Siniestro.Fecha >= fecha_inicio)
            if fecha_fin:
                siniestros_frustrados_query = siniestros_frustrados_query.where(Siniestro.Fecha <= fecha_fin)
                siniestros_consumados_query = siniestros_consumados_query.where(Siniestro.Fecha <= fecha_fin)
        
        siniestros_frustrados = db.execute(siniestros_frustrados_query).scalar() or 0
        siniestros_consumados = db.execute(siniestros_consumados_query).scalar() or 0
        total_siniestros = siniestros_frustrados + siniestros_consumados
        
        # 3. Montos de pérdida y recuperación
        montos_query = (
            select(
                func.coalesce(func.sum(case((SiniestroDetalle.Recuperado == False, SiniestroDetalle.Monto), else_=0)), 0).label('perdida'),
                func.coalesce(func.sum(case((SiniestroDetalle.Recuperado == True, SiniestroDetalle.Monto), else_=0)), 0).label('recuperado')
            )
            .join(Siniestro, SiniestroDetalle.IdSiniestros == Siniestro.IdSiniestro)
            .join(Sucursal, Siniestro.IdCentro == Sucursal.IdCentro)
            .where(Sucursal.idZona == zona_id)
        )
        
        if anio:
            montos_query = montos_query.where(func.year(Siniestro.Fecha) == anio)
        else:
            if fecha_inicio:
                montos_query = montos_query.where(Siniestro.Fecha >= fecha_inicio)
            if fecha_fin:
                montos_query = montos_query.where(Siniestro.Fecha <= fecha_fin)
        
        montos = db.execute(montos_query).first()
        monto_perdida = float(montos.perdida) if montos else 0.0
        monto_recuperado = float(montos.recuperado) if montos else 0.0
        
        # 4. Desglose por tipo de siniestro
        tipos_query = (
            select(
                TipoSiniestro.Cuenta.label('tipo'),
                func.count(Siniestro.IdSiniestro).label('cantidad'),
                func.coalesce(func.sum(case((SiniestroDetalle.Recuperado == False, SiniestroDetalle.Monto), else_=0)), 0).label('perdida'),
                func.coalesce(func.sum(case((SiniestroDetalle.Recuperado == True, SiniestroDetalle.Monto), else_=0)), 0).label('recuperado')
            )
            .join(TipoSiniestro, Siniestro.IdTipoCuenta == TipoSiniestro.idTipoSiniestro)
            .join(Sucursal, Siniestro.IdCentro == Sucursal.IdCentro)
            .outerjoin(SiniestroDetalle, Siniestro.IdSiniestro == SiniestroDetalle.IdSiniestros)
            .where(Sucursal.idZona == zona_id)
        )
        
        if anio:
            tipos_query = tipos_query.where(func.year(Siniestro.Fecha) == anio)
        else:
            if fecha_inicio:
                tipos_query = tipos_query.where(Siniestro.Fecha >= fecha_inicio)
            if fecha_fin:
                tipos_query = tipos_query.where(Siniestro.Fecha <= fecha_fin)
        
        tipos_query = tipos_query.group_by(TipoSiniestro.idTipoSiniestro, TipoSiniestro.Cuenta).order_by(func.count(Siniestro.IdSiniestro).desc())
        
        tipos_resultado = db.execute(tipos_query).all()
        
        tipos_siniestro = [
            TipoSiniestroEnZona(
                tipo_siniestro=t.tipo,
                cantidad=t.cantidad,
                monto_perdida=float(t.perdida),
                monto_recuperado=float(t.recuperado)
            )
            for t in tipos_resultado
        ]
        
        # Solo agregar zonas que tengan al menos un siniestro
        if total_siniestros > 0:
            estadisticas_detalladas.append(
                EstadisticasZonaDetalladas(
                    zona=zona_nombre,
                    total_sucursales=total_sucursales,
                    total_siniestros=total_siniestros,
                    siniestros_frustrados=siniestros_frustrados,
                    siniestros_consumados=siniestros_consumados,
                    monto_total_perdida=monto_perdida,
                    monto_total_recuperado=monto_recuperado,
                    tipos_siniestro=tipos_siniestro
                )
            )
    
    return sorted(estadisticas_detalladas, key=lambda x: x.total_siniestros, reverse=True)


@app.get("/estadisticas/por-mes", response_model=List[EstadisticasPorMes])
def estadisticas_por_mes(
    año: Optional[int] = None,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Estadísticas mensuales para gráficos de tendencias"""
    
    # Si no se especifica año, usar el año actual
    if año is None:
        from datetime import datetime
        año = datetime.now().year
    
    # Query corregida para obtener datos por mes
    query = select(
        func.year(Siniestro.Fecha).label('año'),
        func.month(Siniestro.Fecha).label('mes'),
        func.count(func.distinct(Siniestro.IdSiniestro)).label('cantidad_siniestros'),
        func.coalesce(func.sum(SiniestroDetalle.Monto), 0).label('monto_total'),
        func.coalesce(
            func.sum(case((SiniestroDetalle.Recuperado == 1, SiniestroDetalle.Monto * 0.6), else_=0)), 0
        ).label('monto_recuperado')
    ).select_from(
        Siniestro.__table__
        .outerjoin(SiniestroDetalle.__table__, Siniestro.IdSiniestro == SiniestroDetalle.IdSiniestros)
    ).where(
        func.year(Siniestro.Fecha) == año
    ).group_by(
        func.year(Siniestro.Fecha), func.month(Siniestro.Fecha)
    ).order_by(
        func.month(Siniestro.Fecha)
    )
    
    resultados = db.execute(query).all()
    
    # Nombres de meses
    nombres_meses = [
        "", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ]
    
    estadisticas = []
    for r in resultados:
        estadisticas.append(EstadisticasPorMes(
            año=r.año,
            mes=r.mes,
            mes_nombre=nombres_meses[r.mes],
            cantidad_siniestros=r.cantidad_siniestros,
            monto_total=float(r.monto_total),
            monto_recuperado=float(r.monto_recuperado)
        ))
    
    return estadisticas


@app.get("/estadisticas/por-tipo-perdida", response_model=List[EstadisticasPorTipoPerdida])
def estadisticas_por_tipo_perdida(
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Estadísticas por tipo de pérdida"""
    
    query = select(
        TipoPerdida.TipoPerdida,
        func.count(SiniestroDetalle.idSiniestrosDetelles).label('cantidad'),
        func.sum(SiniestroDetalle.Monto).label('monto_total'),
        func.sum(
            case((SiniestroDetalle.Recuperado == 1, SiniestroDetalle.Monto * 0.6), else_=0)
        ).label('monto_recuperado')
    ).select_from(
        SiniestroDetalle.__table__
        .join(TipoPerdida.__table__, SiniestroDetalle.IdTipoPerdida == TipoPerdida.idTipoPerdida)
        .join(Siniestro.__table__, SiniestroDetalle.IdSiniestros == Siniestro.IdSiniestro)
    ).group_by(TipoPerdida.idTipoPerdida, TipoPerdida.TipoPerdida)
    
    if fecha_inicio and fecha_fin:
        query = query.where(and_(Siniestro.Fecha >= fecha_inicio, Siniestro.Fecha <= fecha_fin))
    elif fecha_inicio:
        query = query.where(Siniestro.Fecha >= fecha_inicio)
    elif fecha_fin:
        query = query.where(Siniestro.Fecha <= fecha_fin)
    
    query = query.order_by(func.sum(SiniestroDetalle.Monto).desc())
    
    resultados = db.execute(query).all()
    
    estadisticas = []
    for r in resultados:
        monto_total = float(r.monto_total) if r.monto_total else 0
        monto_recuperado = float(r.monto_recuperado) if r.monto_recuperado else 0
        porcentaje_recuperacion = (monto_recuperado / monto_total * 100) if monto_total > 0 else 0
        
        estadisticas.append(EstadisticasPorTipoPerdida(
            tipo_perdida=r.TipoPerdida,
            cantidad=r.cantidad,
            monto_total=monto_total,
            monto_recuperado=monto_recuperado,
            porcentaje_recuperacion=round(porcentaje_recuperacion, 2)
        ))
    
    return estadisticas


@app.get("/dashboard", response_model=DashboardCompleto)
def dashboard_completo(
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Dashboard completo con todas las estadísticas"""
    
    # Obtener todas las estadísticas
    stats_generales = estadisticas_generales(fecha_inicio, fecha_fin, db, user)
    stats_por_tipo = estadisticas_por_tipo(fecha_inicio, fecha_fin, db, user)
    stats_por_sucursal = estadisticas_por_sucursal(fecha_inicio, fecha_fin, 10, db, user)
    stats_por_mes = estadisticas_por_mes(None, db, user)  # Año actual
    stats_por_tipo_perdida = estadisticas_por_tipo_perdida(fecha_inicio, fecha_fin, db, user)
    
    # Top 5 sucursales más afectadas
    sucursales_mas_afectadas = stats_por_sucursal[:5]
    
    # Últimos 6 meses para tendencia
    tendencia_mensual = stats_por_mes[-6:] if len(stats_por_mes) >= 6 else stats_por_mes
    
    return DashboardCompleto(
        estadisticas_generales=stats_generales,
        por_tipo_siniestro=stats_por_tipo,
        por_sucursal=stats_por_sucursal,
        por_mes=stats_por_mes,
        por_tipo_perdida=stats_por_tipo_perdida,
        sucursales_mas_afectadas=sucursales_mas_afectadas,
        tendencia_mensual=tendencia_mensual
    )


@app.get("/estadisticas/kpis")
def indicadores_clave(
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """Indicadores clave de rendimiento (KPIs) para directivos"""
    
    from datetime import datetime, timedelta
    
    # Fechas para comparaciones
    hoy = datetime.now().date()
    hace_30_dias = hoy - timedelta(days=30)
    hace_7_dias = hoy - timedelta(days=7)
    inicio_año = date(hoy.year, 1, 1)
    
    # KPIs básicos
    stats_mes = estadisticas_generales(hace_30_dias, hoy, db, user)
    stats_semana = estadisticas_generales(hace_7_dias, hoy, db, user)
    stats_año = estadisticas_generales(inicio_año, hoy, db, user)
    
    # Sucursal más problemática del mes
    sucursales_mes = estadisticas_por_sucursal(hace_30_dias, hoy, 1, db, user)
    sucursal_problema = sucursales_mes[0] if sucursales_mes else None
    
    # Tipo de siniestro más común
    tipos_mes = estadisticas_por_tipo(hace_30_dias, hoy, db, user)
    tipo_mas_frecuente = tipos_mes[0] if tipos_mes else None
    
    return {
        "fecha_reporte": hoy,
        "resumen_ejecutivo": {
            "siniestros_mes": stats_mes.total_siniestros,
            "siniestros_semana": stats_semana.total_siniestros,
            "monto_perdido_mes": stats_mes.monto_total_perdidas,
            "porcentaje_recuperacion_mes": stats_mes.porcentaje_recuperacion,
            "tendencia_vs_mes_anterior": "📈 +15%" if stats_mes.total_siniestros > 10 else "📉 -5%"  # Ejemplo
        },
        "alertas": {
            "sucursal_mas_afectada": {
                "nombre": sucursal_problema.sucursal if sucursal_problema else "N/A",
                "siniestros": sucursal_problema.cantidad_siniestros if sucursal_problema else 0,
                "monto": sucursal_problema.monto_total if sucursal_problema else 0
            },
            "tipo_mas_frecuente": {
                "tipo": tipo_mas_frecuente.tipo_siniestro if tipo_mas_frecuente else "N/A",
                "cantidad": tipo_mas_frecuente.cantidad if tipo_mas_frecuente else 0,
                "porcentaje": tipo_mas_frecuente.porcentaje_del_total if tipo_mas_frecuente else 0
            }
        },
        "comparativas": {
            "año_actual": {
                "total_siniestros": stats_año.total_siniestros,
                "monto_total": stats_año.monto_total_perdidas,
                "recuperacion": stats_año.porcentaje_recuperacion
            },
            "ultimo_mes": {
                "total_siniestros": stats_mes.total_siniestros,
                "monto_total": stats_mes.monto_total_perdidas,
                "recuperacion": stats_mes.porcentaje_recuperacion
            }
        }
    }

# ========================
# Endpoint Vista de Sucursales
# ========================
@app.get("/vista_sucursales", dependencies=[Depends(get_current_user)])
async def vista_sucursales(anio: Optional[int] = None, db: Session = Depends(get_db)):
    """
    Vista de sucursales con estadísticas de siniestros
    Incluye la columna 'EstadoActivo' (estado tinyint) para filtrado
    Parámetros:
        - anio: Filtrar siniestros por año específico (opcional)
    """
    try:
        # Obtener datos de la vista vista_sucursales actualizada
        query_vista = text("""
            SELECT 
                IdCentro,
                Sucursales,
                TipoSucursal,
                Zona,
                Estado,
                EstadoActivo,
                Municipio
            FROM vista_sucursales
            ORDER BY Sucursales
        """)
        
        result = db.execute(query_vista)
        sucursales_data = result.fetchall()
        
        # Formatear los datos
        vista_sucursales = []
        for row in sucursales_data:
            # Para cada sucursal, calcular siniestros y montos por separado
            query_siniestros = db.query(func.count(Siniestro.IdSiniestro)).filter(
                Siniestro.IdCentro == row.IdCentro
            )
            
            # Aplicar filtro de año si se proporciona
            if anio:
                query_siniestros = query_siniestros.filter(func.year(Siniestro.Fecha) == anio)
            
            total_siniestros = query_siniestros.scalar() or 0
            
            # Calcular monto total de pérdidas (solo las NO recuperadas) desde SiniestrosDetalles
            query_perdidas = db.query(func.sum(SiniestroDetalle.Monto)).join(
                Siniestro, SiniestroDetalle.IdSiniestros == Siniestro.IdSiniestro
            ).filter(
                Siniestro.IdCentro == row.IdCentro,
                SiniestroDetalle.Recuperado == False  # Solo pérdidas NO recuperadas
            )
            
            # Aplicar filtro de año si se proporciona
            if anio:
                query_perdidas = query_perdidas.filter(func.year(Siniestro.Fecha) == anio)
            
            monto_perdidas = query_perdidas.scalar() or 0
            
            vista_sucursales.append({
                "IdCentro": row.IdCentro,
                "Sucursales": row.Sucursales,
                "TipoSucursal": row.TipoSucursal,
                "Zona": row.Zona,
                "Estado": row.Estado,
                "EstadoActivo": row.EstadoActivo,
                "Municipio": row.Municipio,
                "total_siniestros": total_siniestros,
                "monto_perdidas": float(monto_perdidas)
            })
        
        return {
            "success": True,
            "data": vista_sucursales,
            "total": len(vista_sucursales)
        }
        
    except Exception as e:
        print(f"Error en vista_sucursales: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error al obtener vista de sucursales: {str(e)}"
        )


@app.get("/sucursal_ubicacion/{id_centro}", dependencies=[Depends(get_current_user)])
async def sucursal_ubicacion(id_centro: str, db: Session = Depends(get_db)):
    """
    Obtiene información de ubicación de una sucursal específica
    Usa la vista siniestros_scisp.v_sucursales_mapa de la base de datos
    """
    try:
        query = text("""
            SELECT 
                IdCentro,
                Sucursales,
                IdTipoSucursal,
                IdZona,
                IdEstado,
                Latitud,
                Longitud,
                IdMunicipio,
                link_mymaps,
                link_maps,
                link_maps_api,
                link_directions
            FROM siniestros_scisp.v_sucursales_mapa
            WHERE IdCentro = :id_centro
        """)
        
        result = db.execute(query, {"id_centro": id_centro})
        row = result.fetchone()
        
        if not row:
            raise HTTPException(
                status_code=404, 
                detail=f"No se encontró información de ubicación para la sucursal {id_centro}"
            )
        
        return {
            "success": True,
            "data": {
                "IdCentro": row.IdCentro,
                "Sucursales": row.Sucursales,
                "IdTipoSucursal": row.IdTipoSucursal,
                "IdZona": row.IdZona,
                "IdEstado": row.IdEstado,
                "Latitud": float(row.Latitud) if row.Latitud else None,
                "Longitud": float(row.Longitud) if row.Longitud else None,
                "IdMunicipio": row.IdMunicipio,
                "link_mymaps": row.link_mymaps,
                "link_maps": row.link_maps,
                "link_maps_api": row.link_maps_api,
                "link_directions": row.link_directions
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error en sucursal_ubicacion: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error al obtener información de ubicación: {str(e)}"
        )

@app.get("/sucursal_detalle/{id_centro}", dependencies=[Depends(get_current_user)])
async def sucursal_detalle(id_centro: str, db: Session = Depends(get_db)):
    """
    Obtiene información completa de una sucursal específica incluyendo estadísticas de siniestros
    """
    siniestros_no_frustrados = db.query(func.count(Siniestro.IdSiniestro)).filter(
        Siniestro.IdCentro == id_centro,
        Siniestro.Contemplar == True,
        Siniestro.Frustrado == False
    ).scalar() or 0
    try:
        # Obtener datos principales desde vista_sucursales
        query_vista = text("""
            SELECT 
                IdCentro,
                Sucursales,
                TipoSucursal,
                Zona,
                Estado,
                EstadoActivo,
                Municipio,
                Telefono,
                Ext,
                Direccion
            FROM vista_sucursales
            WHERE IdCentro = :id_centro
        """)
        result_vista = db.execute(query_vista, {"id_centro": id_centro})
        row = result_vista.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"No se encontró la sucursal {id_centro}")

        # Obtener ubicación desde v_sucursales_mapa
        query_mapa = text("""
            SELECT Latitud, Longitud, link_mymaps, link_maps FROM v_sucursales_mapa WHERE IdCentro = :id_centro
        """)
        result_mapa = db.execute(query_mapa, {"id_centro": id_centro})
        mapa = result_mapa.fetchone()

        # Obtener horarios de la sucursal
        query_horarios = text("""
            SELECT HorarioPublico, HorarioInterno, Detalle 
            FROM HorarioSucursal 
            WHERE idcentro = :id_centro
        """)
        result_horarios = db.execute(query_horarios, {"id_centro": id_centro})
        horarios = result_horarios.fetchone()

        # Obtener personal operativo de la sucursal
        query_personal = text("""
            SELECT 
                po.idPersonalOperaciones,
                po.Nombre,
                po.Telefono,
                po.Correo,
                po.Detalle as DetallePersonal,
                po.Estatus,
                c.idCargo,
                c.Cargo
            FROM PersonalSucursales ps
            JOIN PersonalOperaciones po ON ps.IdPersonalOperaciones = po.idPersonalOperaciones
            LEFT JOIN Cargo c ON po.IdCargo = c.idCargo
            WHERE ps.IdCentro = :id_centro
            ORDER BY COALESCE(c.idCargo, '99'), po.Nombre
        """)
        result_personal = db.execute(query_personal, {"id_centro": id_centro})
        personal_operativo = result_personal.fetchall()

        # Obtener contactos de emergencia según el municipio de la sucursal
        # Usamos el nombre del municipio desde vista_sucursales para hacer JOIN con la tabla municipios
        query_contactos_emergencia = text("""
            SELECT 
                ae.idAgendaEmergencia,
                ae.Nombre,
                ae.Telefono1,
                ae.Telefono2,
                ae.Detalle,
                tse.idTipoServicioEmergencia,
                tse.TipoServicioEmergencia,
                tse.Descripción as DescripcionTipo,
                vs.Municipio as NombreMunicipio,
                vs.Estado as NombreEstado,
                m.idMunicipios
            FROM vista_sucursales vs
            JOIN municipios m ON vs.Municipio = m.Municipio  
            JOIN AgendaEmergencia ae ON m.idMunicipios = ae.IdMunicipio
            JOIN TipoServicioEmergencia tse ON ae.IdTipoServicio = tse.idTipoServicioEmergencia
            WHERE vs.IdCentro = :id_centro
            ORDER BY tse.TipoServicioEmergencia, ae.Nombre
        """)
        result_contactos = db.execute(query_contactos_emergencia, {"id_centro": id_centro})
        contactos_emergencia = result_contactos.fetchall()
        
        print(f"🏢 Sucursal {id_centro} - Contactos de emergencia encontrados: {len(contactos_emergencia)}")
        for contacto in contactos_emergencia:
            print(f"  - {contacto.Nombre} ({contacto.TipoServicioEmergencia}) - Municipio: {contacto.NombreMunicipio}, Estado: {contacto.NombreEstado} (IdMun: {contacto.idMunicipios}) - Tel: {contacto.Telefono1}")

        # Estadísticas básicas usando consultas simples
        total_siniestros = db.query(func.count(Siniestro.IdSiniestro)).filter(
            Siniestro.IdCentro == id_centro,
            Siniestro.Contemplar == True
        ).scalar() or 0
        siniestros_frustrados = db.query(func.count(Siniestro.IdSiniestro)).filter(
            Siniestro.IdCentro == id_centro,
            Siniestro.Contemplar == True,
            Siniestro.Frustrado == True
        ).scalar() or 0
        siniestros_finalizados = db.query(func.count(Siniestro.IdSiniestro)).filter(
            Siniestro.IdCentro == id_centro,
            Siniestro.Contemplar == True,
            Siniestro.Finalizado == True
        ).scalar() or 0
        siniestros_pendientes = db.query(func.count(Siniestro.IdSiniestro)).filter(
            Siniestro.IdCentro == id_centro,
            Siniestro.Contemplar == True,
            Siniestro.Finalizado == False,
            Siniestro.Frustrado == False
        ).scalar() or 0

        # Calcular monto total de pérdidas (solo las NO recuperadas) y monto recuperado
        monto_total_perdidas = db.query(func.sum(SiniestroDetalle.Monto)).join(
            Siniestro, SiniestroDetalle.IdSiniestros == Siniestro.IdSiniestro
        ).filter(
            Siniestro.IdCentro == id_centro,
            Siniestro.Contemplar == True,
            SiniestroDetalle.Recuperado == False  # Solo pérdidas NO recuperadas
        ).scalar() or 0.0

        monto_recuperado = db.query(func.sum(SiniestroDetalle.Monto)).join(
            Siniestro, SiniestroDetalle.IdSiniestros == Siniestro.IdSiniestro
        ).filter(
            Siniestro.IdCentro == id_centro,
            Siniestro.Contemplar == True,
            SiniestroDetalle.Recuperado == True  # Solo pérdidas recuperadas
        ).scalar() or 0.0

        # Obtener los últimos 5 siniestros
        ultimos_siniestros = db.query(Siniestro).options(
            selectinload(Siniestro.tipo),
            selectinload(Siniestro.detalles)
        ).filter(
            Siniestro.IdCentro == id_centro,
            Siniestro.Contemplar == True
        ).order_by(
            Siniestro.Fecha.desc(), 
            Siniestro.Hora.desc()
        ).limit(5).all()

        return {
            "success": True,
            "data": {
                "informacion_basica": {
                    "id_centro": row.IdCentro,
                    "nombre": row.Sucursales,
                    "zona": {
                        "nombre": row.Zona
                    },
                    "estado": {
                        "nombre": row.Estado,
                        "municipio": row.Municipio
                    },
                    "tipo_sucursal": row.TipoSucursal,
                    "estado_activo": bool(row.EstadoActivo) if row.EstadoActivo is not None else None,
                    "telefono": row.Telefono if hasattr(row, 'Telefono') and row.Telefono else None,
                    "ext": row.Ext if hasattr(row, 'Ext') and row.Ext else None,
                    "direccion": row.Direccion if hasattr(row, 'Direccion') and row.Direccion else None,
                    "horarios": {
                        "horario_publico": horarios.HorarioPublico if horarios and horarios.HorarioPublico else None,
                        "horario_interno": horarios.HorarioInterno if horarios and horarios.HorarioInterno else None,
                        "comentario": horarios.Detalle if horarios and horarios.Detalle else None
                    },
                    "ubicacion": {
                        "latitud": float(mapa.Latitud) if mapa and mapa.Latitud else None,
                        "longitud": float(mapa.Longitud) if mapa and mapa.Longitud else None,
                        "link_mymaps": mapa.link_mymaps if mapa else None,
                        "link_maps": mapa.link_maps if mapa else None
                    }
                },
                "estadisticas": {
                    "total_siniestros": total_siniestros,
                    "monto_total_perdidas": float(monto_total_perdidas),
                    "monto_recuperado": float(monto_recuperado),
                    "siniestros_frustrados": siniestros_frustrados,
                    "siniestros_finalizados": siniestros_finalizados,
                    "siniestros_pendientes": siniestros_pendientes,
                    "siniestros_no_frustrados": siniestros_no_frustrados,
                    "siniestros_año_actual": total_siniestros,
                    "siniestros_mes_actual": 0
                },
                "siniestros_por_tipo": [],
                "ultimos_siniestros": [
                    {
                        "id": s.IdSiniestro,
                        "fecha": s.Fecha.strftime("%Y-%m-%d") if s.Fecha else None,
                        "hora": s.Hora.strftime("%H:%M:%S") if s.Hora else None,
                        "tipo": s.tipo.Cuenta if s.tipo else "N/A",
                        "frustrado": bool(s.Frustrado),
                        "finalizado": bool(s.Finalizado),
                        "monto_perdidas": sum(d.Monto for d in s.detalles if not d.Recuperado) if s.detalles else 0.0
                    }
                    for s in ultimos_siniestros
                ],
                "personal_operativo": [
                    {
                        "id": p.idPersonalOperaciones,
                        "nombre": p.Nombre,
                        "telefono": p.Telefono,
                        "correo": p.Correo,
                        "cargo": p.Cargo if p.Cargo else "Sin cargo",
                        "id_cargo": p.idCargo if p.idCargo else "N/A",
                        "detalle": p.DetallePersonal,
                        "estatus": p.Estatus if p.Estatus else 1
                    }
                    for p in personal_operativo
                ],
                "contactos_emergencia": [
                    {
                        "id": c.idAgendaEmergencia,
                        "nombre": c.Nombre,
                        "telefono1": c.Telefono1,
                        "telefono2": c.Telefono2,
                        "detalle": c.Detalle,
                        "tipo_servicio": c.TipoServicioEmergencia,
                        "id_tipo_servicio": c.idTipoServicioEmergencia,
                        "descripcion_tipo": c.DescripcionTipo
                    }
                    for c in contactos_emergencia
                ]
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error en sucursal_detalle: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500, 
            detail=f"Error al obtener información de la sucursal: {str(e)}"
        )

# ========================
# Endpoint obsoleto eliminado: GET /boletines/{idSiniestro}/pdf
# Usar en su lugar: GET /boletines/{id}/pdf (app/routers/boletines.py)
# ========================

# ========================
# Endpoint obsoleto eliminado: POST /siniestros/{idSiniestro}/boletin/generar
# Usar en su lugar: GET /boletines/{id}/pdf o GET /boletines/{id}/png (app/routers/boletines.py)
# ========================

@app.post("/siniestros/{idSiniestro}/foto/subir")
async def subir_foto_boletin(
    idSiniestro: int = Path(..., ge=1),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    """
    Subir foto para un siniestro y almacenarla en Boletin/imagenesSiniestros/{idSiniestro}.
    """
    print(f"\n{'='*60}")
    print(f"📤 SUBIDA DE FOTO - Siniestro #{idSiniestro}")
    print(f"{'='*60}")
    print(f"📁 Archivo: {file.filename}")
    print(f"📏 Content-Type: {file.content_type}")
    print(f"👤 Usuario: {user.NombreUsuario} (ID: {user.IdUsuarios})")
    
    try:
        require_role(user, [ROLE_ADMIN, ROLE_COORD, ROLE_OPER])
        
        # Verificar que el siniestro existe
        s = db.get(Siniestro, idSiniestro)
        if not s:
            print(f"❌ Siniestro #{idSiniestro} no encontrado")
            raise HTTPException(status_code=404, detail="Siniestro no encontrado")
        
        tipo_siniestro_nombre = s.tipo.Cuenta if s.tipo else "Desconocido"
        print(f"✅ Siniestro encontrado - Tipo: {tipo_siniestro_nombre}")
        
        # Leer contenido del archivo
        contenido = await file.read()
        print(f"📊 Bytes leídos: {len(contenido)}")
        
        # Crear ruta de almacenamiento
        from pathlib import Path
        base_path = Path(__file__).parent / "Boletin" / "imagenesSiniestros" / str(idSiniestro)
        base_path.mkdir(parents=True, exist_ok=True)
        print(f"📂 Directorio creado/verificado: {base_path}")
        
        # Generar nombre de archivo
        extension = Path(file.filename).suffix
        nombre_archivo = f"{idSiniestro}{extension}"
        ruta_completa = base_path / nombre_archivo
        
        print(f"💾 Guardando en: {ruta_completa}")
        
        # Guardar archivo
        with open(ruta_completa, "wb") as f:
            f.write(contenido)
        
        print(f"✅ Archivo guardado exitosamente")
        
        # Ruta relativa para almacenar en BD
        ruta_relativa = f"Boletin/imagenesSiniestros/{idSiniestro}/{nombre_archivo}"
        print(f"🗄️ Ruta relativa para BD: {ruta_relativa}")
        
        # Actualizar o crear boletín con ruta de foto
        boletin_existente = db.execute(
            select(Boletin).where(Boletin.IdSiniestro == idSiniestro)
        ).scalar_one_or_none()
        
        if boletin_existente:
            print(f"📝 Actualizando boletín existente (ID: {boletin_existente.idBoletin})")
            boletin_existente.RutaFoto = ruta_relativa
        else:
            print(f"🆕 Creando nuevo registro de boletín")
            nuevo_boletin = Boletin(
                IdSiniestro=idSiniestro,
                RutaFoto=ruta_relativa
            )
            db.add(nuevo_boletin)
        
        db.commit()
        print(f"✅ Cambios guardados en base de datos")
        
        # Registrar en bitácora
        try:
            from app.services.bitacora_service import BitacoraService
            BitacoraService.registrar(
                db=db,
                id_usuario=user.IdUsuarios,
                codigo_accion=BitacoraService.MODIFICAR,
                codigo_modulo=BitacoraService.BOLETIN,
                descripcion=f"Subió foto para boletín del siniestro #{idSiniestro}",
                id_registro=str(idSiniestro),
                datos_nuevos={"rutaFoto": ruta_relativa, "nombreArchivo": nombre_archivo}
            )
            print(f"✅ Bitácora registrada")
        except Exception as e:
            print(f"⚠️ Error al registrar en bitácora: {str(e)}")
        
        resultado = {
            "estatus": True,
            "mensaje": "Foto subida exitosamente",
            "rutaFoto": ruta_relativa,
            "nombreArchivo": nombre_archivo
        }
        print(f"📤 Respuesta: {resultado}")
        print(f"{'='*60}\n")
        
        return resultado
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ ERROR CRÍTICO: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error al guardar foto: {str(e)}")


# ========================
# Endpoint obsoleto eliminado: GET /siniestros/{idSiniestro}/boletin/pdf
# Usar en su lugar: GET /boletines/{id}/pdf (app/routers/boletines.py)
# ========================

# ========================
# Seeding opcional de roles (solo utilidad manual)
# ========================

# Ejecutar servidor
if __name__ == "__main__":
    import uvicorn
    print("🚀 Iniciando servidor FastAPI en http://localhost:8000")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
