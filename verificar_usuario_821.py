"""
Script simple para verificar usuario 821
"""
import pymysql

# Configuración de la base de datos
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '1234',
    'database': 'siniestros_scisp',
    'charset': 'utf8mb4'
}

print("=" * 80)
print("🔍 VERIFICANDO USUARIO '821'")
print("=" * 80)

try:
    # Conectar a la base de datos
    connection = pymysql.connect(**DB_CONFIG)
    cursor = connection.cursor()
    
    # Consultar usuario 821
    query = """
    SELECT 
        u.IdUsuarios,
        u.NombreUsuario,
        u.Contraseña,
        u.NivelUsuario,
        n.NivelUsuario as NombreNivel,
        u.Estatus,
        LENGTH(u.Contraseña) as LongitudPassword,
        CHAR_LENGTH(u.Contraseña) as CaracteresPassword
    FROM usuarios u
    LEFT JOIN nivelusuarios n ON u.NivelUsuario = n.IdNivelUsuario
    WHERE u.NombreUsuario = '821'
    """
    
    cursor.execute(query)
    result = cursor.fetchone()
    
    if result:
        print("\n✅ USUARIO ENCONTRADO:\n")
        print(f"  ID:              {result[0]}")
        print(f"  Usuario:         {result[1]}")
        print(f"  Contraseña:      '{result[2]}'")
        print(f"  Nivel ID:        {result[3]}")
        print(f"  Nivel Nombre:    {result[4]}")
        print(f"  Estatus:         {result[5]} ({'ACTIVO' if result[5] == 1 else 'INACTIVO'})")
        print(f"  Longitud:        {result[6]} bytes")
        print(f"  Caracteres:      {result[7]}")
        
        # Análisis de la contraseña
        password = result[2]
        print("\n📊 ANÁLISIS DE LA CONTRASEÑA:")
        print(f"  - Comienza con espacios: {password.startswith(' ')}")
        print(f"  - Termina con espacios:  {password.endswith(' ')}")
        print(f"  - Es hash bcrypt:        {password.startswith('$2')}")
        print(f"  - Contraseña limpia:     '{password.strip()}'")
        
        # Recomendaciones
        print("\n💡 RECOMENDACIONES:")
        if result[5] != 1:
            print("  ⚠️  El usuario está INACTIVO. Ejecuta:")
            print("      UPDATE usuarios SET Estatus = 1 WHERE NombreUsuario = '821';")
        
        if password.strip() != password:
            print("  ⚠️  La contraseña tiene espacios extra. Ejecuta:")
            print("      UPDATE usuarios SET Contraseña = TRIM(Contraseña) WHERE NombreUsuario = '821';")
        
        if password.startswith('$2'):
            print("  ℹ️  La contraseña es un hash bcrypt (seguro)")
            print("      Para usar contraseña en texto plano, ejecuta:")
            print(f"      UPDATE usuarios SET Contraseña = '821' WHERE NombreUsuario = '821';")
        else:
            print(f"  ℹ️  La contraseña es texto plano: '{password}'")
            print(f"      Debes hacer login con exactamente: '{password}'")
            if password != password.strip():
                print(f"      (Nota: Tiene espacios, considera limpiar)")
        
        print("\n" + "=" * 80)
        print("QUERY RECOMENDADO PARA CORREGIR:")
        print("=" * 80)
        print("""
UPDATE usuarios 
SET Contraseña = '821', Estatus = 1 
WHERE NombreUsuario = '821';
        """)
        
    else:
        print("\n❌ USUARIO '821' NO ENCONTRADO\n")
        print("El usuario '821' no existe en la base de datos.")
        print("\nPara crearlo, ejecuta:")
        print("""
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus)
VALUES (10, '821', '821', 3, 1);
        """)
    
    # Mostrar todos los usuarios (para contexto)
    print("\n" + "=" * 80)
    print("TODOS LOS USUARIOS EN LA BASE DE DATOS:")
    print("=" * 80)
    
    query_all = """
    SELECT 
        u.IdUsuarios,
        u.NombreUsuario,
        LEFT(u.Contraseña, 20) as Password,
        n.NivelUsuario as Rol,
        CASE WHEN u.Estatus = 1 THEN 'Activo' ELSE 'Inactivo' END as Estado
    FROM usuarios u
    LEFT JOIN nivelusuarios n ON u.NivelUsuario = n.IdNivelUsuario
    ORDER BY u.IdUsuarios
    """
    
    cursor.execute(query_all)
    usuarios = cursor.fetchall()
    
    print(f"\n{'ID':<5} {'Usuario':<20} {'Contraseña':<22} {'Rol':<20} {'Estado':<10}")
    print("-" * 80)
    
    for user in usuarios:
        print(f"{user[0]:<5} {user[1]:<20} {user[2]:<22} {user[3] or 'N/A':<20} {user[4]:<10}")
    
    cursor.close()
    connection.close()
    
    print("\n" + "=" * 80)
    print("✅ VERIFICACIÓN COMPLETADA")
    print("=" * 80)
    
except pymysql.Error as e:
    print(f"\n❌ ERROR DE BASE DE DATOS:")
    print(f"   {str(e)}")
    print("\nVerifica que:")
    print("  1. MySQL esté corriendo")
    print("  2. La base de datos 'siniestros_scisp' exista")
    print("  3. Las credenciales sean correctas (root/1234)")

except Exception as e:
    print(f"\n❌ ERROR INESPERADO:")
    print(f"   {str(e)}")
    import traceback
    traceback.print_exc()
