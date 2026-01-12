#!/usr/bin/env python
"""
Script para verificar la conexión a la base de datos
"""
import os
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Obtener URL de la base de datos
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://root:1234@localhost:3306/siniestros_scisp?charset=utf8mb4",
)

print("=" * 70)
print("🔍 VERIFICACIÓN DE CONEXIÓN A BASE DE DATOS")
print("=" * 70)
print(f"\n📍 URL de conexión: {DATABASE_URL.replace('1234', '****')}")
print()

try:
    # Crear engine
    print("⏳ Intentando conectar...")
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=3600,
        isolation_level="READ COMMITTED",
    )
    
    # Probar conexión
    with engine.connect() as conn:
        print("✅ Conexión exitosa a la base de datos!\n")
        
        # Verificar versión de MySQL
        result = conn.execute(text("SELECT VERSION()"))
        version = result.scalar()
        print(f"📦 Versión de MySQL: {version}\n")
        
        # Verificar base de datos actual
        result = conn.execute(text("SELECT DATABASE()"))
        database = result.scalar()
        print(f"🗄️  Base de datos actual: {database}\n")
        
        # Listar tablas
        print("📋 Tablas en la base de datos:")
        result = conn.execute(text("SHOW TABLES"))
        tables = result.fetchall()
        
        if tables:
            for i, (table,) in enumerate(tables, 1):
                print(f"   {i}. {table}")
            print(f"\n✅ Total de tablas: {len(tables)}")
        else:
            print("   ⚠️  No se encontraron tablas")
        
        print()
        
        # Verificar algunas tablas importantes
        print("🔍 Verificando tablas importantes:")
        important_tables = [
            'siniestros',
            'sucursales',
            'usuarios',
            'tiposiniestro',
            'TipoPerdida',
            'zonas'
        ]
        
        for table in important_tables:
            try:
                result = conn.execute(text(f"SELECT COUNT(*) FROM {table}"))
                count = result.scalar()
                print(f"   ✅ {table}: {count} registros")
            except Exception as e:
                print(f"   ❌ {table}: Error - {str(e)[:50]}")
        
        print()
        print("=" * 70)
        print("✅ VERIFICACIÓN COMPLETADA EXITOSAMENTE")
        print("=" * 70)
        
except Exception as e:
    print(f"\n❌ Error al conectar a la base de datos:")
    print(f"   {type(e).__name__}: {str(e)}")
    print()
    print("💡 Posibles soluciones:")
    print("   1. Verifica que MySQL esté corriendo")
    print("   2. Verifica las credenciales en el archivo .env")
    print("   3. Verifica que la base de datos 'siniestros_scisp' exista")
    print("   4. Verifica los permisos del usuario root")
    print()
    print("=" * 70)
    print("❌ VERIFICACIÓN FALLIDA")
    print("=" * 70)
