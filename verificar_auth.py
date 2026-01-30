"""
Script para verificar y depurar problemas de autenticación
"""
import sys
sys.path.insert(0, '.')

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from main import Usuario, NivelUsuario, verify_password, get_password_hash
import os
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Configurar conexión a la base de datos
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "siniestros_scisp")

DATABASE_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
engine = create_engine(DATABASE_URL, echo=False)

def verificar_usuarios():
    """Verificar todos los usuarios en la base de datos"""
    print("=" * 80)
    print("VERIFICACIÓN DE USUARIOS EN LA BASE DE DATOS")
    print("=" * 80)
    
    with Session(engine) as db:
        usuarios = db.execute(select(Usuario)).scalars().all()
        
        if not usuarios:
            print("❌ No se encontraron usuarios en la base de datos")
            return
        
        print(f"\n✅ Se encontraron {len(usuarios)} usuarios:\n")
        
        for user in usuarios:
            nivel_nombre = user.nivel.NivelUsuario if user.nivel else "N/A"
            nivel_id = user.NivelUsuarioId
            estatus = "ACTIVO" if user.Estatus == 1 else "INACTIVO"
            password_length = len(user.Contrasena) if user.Contrasena else 0
            es_hash = user.Contrasena.startswith("$2") if user.Contrasena else False
            
            print(f"ID: {user.IdUsuarios}")
            print(f"  Usuario: {user.NombreUsuario}")
            print(f"  Nivel ID: {nivel_id} -> {nivel_nombre}")
            print(f"  Estatus: {estatus}")
            print(f"  Contraseña: {'Hash bcrypt' if es_hash else 'Texto plano'} (longitud: {password_length})")
            print("-" * 40)

def verificar_niveles():
    """Verificar niveles de usuario"""
    print("\n" + "=" * 80)
    print("VERIFICACIÓN DE NIVELES DE USUARIO")
    print("=" * 80)
    
    with Session(engine) as db:
        niveles = db.execute(select(NivelUsuario)).scalars().all()
        
        if not niveles:
            print("❌ No se encontraron niveles de usuario")
            return
        
        print(f"\n✅ Se encontraron {len(niveles)} niveles:\n")
        
        for nivel in niveles:
            print(f"ID: {nivel.IdNivelUsuario} -> {nivel.NivelUsuario}")

def probar_login(username: str, password: str):
    """Probar login con credenciales específicas"""
    print("\n" + "=" * 80)
    print(f"PROBANDO LOGIN: {username}")
    print("=" * 80)
    
    with Session(engine) as db:
        try:
            # Buscar usuario
            user = db.execute(select(Usuario).where(Usuario.NombreUsuario == username)).scalar_one_or_none()
            
            if not user:
                print(f"❌ Usuario '{username}' no encontrado en la base de datos")
                return False
            
            print(f"✅ Usuario encontrado:")
            print(f"   ID: {user.IdUsuarios}")
            print(f"   Nombre: {user.NombreUsuario}")
            print(f"   Nivel: {user.nivel.NivelUsuario if user.nivel else 'N/A'}")
            print(f"   Estatus: {'ACTIVO' if user.Estatus == 1 else 'INACTIVO'}")
            
            # Verificar estatus
            if user.Estatus != 1:
                print(f"❌ El usuario está INACTIVO")
                return False
            
            # Verificar contraseña
            password_match = verify_password(password, user.Contrasena)
            
            if password_match:
                print(f"✅ Contraseña CORRECTA")
                return True
            else:
                print(f"❌ Contraseña INCORRECTA")
                print(f"   Contraseña almacenada: {user.Contrasena[:50]}...")
                print(f"   Es hash bcrypt: {user.Contrasena.startswith('$2')}")
                return False
                
        except Exception as e:
            print(f"❌ Error al probar login: {str(e)}")
            import traceback
            traceback.print_exc()
            return False

def hashear_password(username: str, new_password: str):
    """Actualizar contraseña de un usuario con hash bcrypt"""
    print("\n" + "=" * 80)
    print(f"ACTUALIZANDO CONTRASEÑA PARA: {username}")
    print("=" * 80)
    
    with Session(engine) as db:
        try:
            user = db.execute(select(Usuario).where(Usuario.NombreUsuario == username)).scalar_one_or_none()
            
            if not user:
                print(f"❌ Usuario '{username}' no encontrado")
                return False
            
            # Generar hash
            hashed = get_password_hash(new_password)
            print(f"✅ Hash generado: {hashed[:50]}...")
            
            # Actualizar
            user.Contrasena = hashed
            db.commit()
            
            print(f"✅ Contraseña actualizada exitosamente para '{username}'")
            return True
            
        except Exception as e:
            print(f"❌ Error al actualizar contraseña: {str(e)}")
            db.rollback()
            return False

if __name__ == "__main__":
    print("\n🔍 HERRAMIENTA DE DIAGNÓSTICO DE AUTENTICACIÓN\n")
    
    # Verificar usuarios y niveles
    verificar_niveles()
    verificar_usuarios()
    
    # Menú interactivo
    print("\n" + "=" * 80)
    print("OPCIONES:")
    print("=" * 80)
    print("1. Probar login con credenciales")
    print("2. Hashear contraseña de un usuario")
    print("3. Salir")
    
    opcion = input("\nSelecciona una opción (1-3): ").strip()
    
    if opcion == "1":
        username = input("Usuario: ").strip()
        password = input("Contraseña: ").strip()
        probar_login(username, password)
    elif opcion == "2":
        username = input("Usuario: ").strip()
        new_password = input("Nueva contraseña: ").strip()
        hashear_password(username, new_password)
    else:
        print("Saliendo...")
    
    print("\n" + "=" * 80)
    print("FIN DEL DIAGNÓSTICO")
    print("=" * 80)
