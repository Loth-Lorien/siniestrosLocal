"""
Modelos ORM para el sistema de Bitácora
"""
from sqlalchemy import Integer, String, DateTime, Text, JSON, ForeignKey, Index
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from datetime import datetime
from typing import Optional


# Base declarativa (se debe definir aquí para evitar importación circular)
class Base(DeclarativeBase):
    pass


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
    IdRegistro: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, 
                                                       comment="ID del registro afectado (si aplica)")
    Descripcion: Mapped[str] = mapped_column(Text, nullable=False, 
                                             comment="Descripción legible de lo que se hizo")
    DatosAnteriores: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True,
                                                            comment="Estado anterior del registro")
    DatosNuevos: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True,
                                                        comment="Estado nuevo del registro")
    DireccionIP: Mapped[Optional[str]] = mapped_column(String(45), nullable=True,
                                                       comment="Dirección IP del usuario")
    UserAgent: Mapped[Optional[str]] = mapped_column(Text, nullable=True,
                                                     comment="Navegador y sistema operativo")
    
    # Relationships (lazy para evitar cargas innecesarias)
    usuario: Mapped["Usuario"] = relationship("Usuario", lazy="select")
    accion: Mapped[BitacoraAccion] = relationship(BitacoraAccion, lazy="select")
    modulo: Mapped[BitacoraModulo] = relationship(BitacoraModulo, lazy="select")
    
    # Índices (ya definidos en SQL, pero se pueden especificar aquí también)
    __table_args__ = (
        Index('idx_fecha', 'FechaHora'),
        Index('idx_usuario', 'IdUsuario'),
        Index('idx_accion', 'IdAccion'),
        Index('idx_modulo', 'IdModulo'),
        Index('idx_registro', 'IdRegistro'),
        Index('idx_usuario_fecha', 'IdUsuario', 'FechaHora'),
        Index('idx_modulo_fecha', 'IdModulo', 'FechaHora'),
        Index('idx_usuario_modulo_fecha', 'IdUsuario', 'IdModulo', 'FechaHora'),
        {'comment': 'Registro de auditoría de todas las acciones del sistema'}
    )
