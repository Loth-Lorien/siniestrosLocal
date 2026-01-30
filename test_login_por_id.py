"""
Script para probar el nuevo sistema de autenticación por IdUsuarios
"""
import requests
import base64

# Configuración
API_URL = "http://localhost:8000"

def test_login(usuario, password):
    """Probar login con credenciales"""
    print(f"\n{'='*60}")
    print(f"🧪 PROBANDO LOGIN")
    print(f"{'='*60}")
    print(f"Usuario:    {usuario}")
    print(f"Contraseña: {password}")
    print("-" * 60)
    
    try:
        # Crear credenciales Basic Auth
        credentials = f"{usuario}:{password}"
        encoded = base64.b64encode(credentials.encode()).decode()
        
        headers = {
            "Authorization": f"Basic {encoded}"
        }
        
        # Intentar login
        response = requests.post(f"{API_URL}/auth/login", headers=headers)
        
        if response.status_code == 200:
            data = response.json()
            print("✅ LOGIN EXITOSO")
            print(f"\nDatos del usuario:")
            print(f"  ID:              {data['user']['IdUsuarios']}")
            print(f"  Nombre:          {data['user']['NombreUsuario']}")
            print(f"  Nivel ID:        {data['user']['NivelUsuarioId']}")
            print(f"  Nivel Nombre:    {data['user']['NivelUsuarioNombre']}")
            print(f"  Rol:             {data['user']['role']}")
            print(f"\nToken generado:  {data['access_token'][:50]}...")
            return True
        else:
            print(f"❌ LOGIN FALLIDO")
            print(f"Status Code: {response.status_code}")
            print(f"Error: {response.text}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ ERROR: No se pudo conectar al servidor")
        print("Asegúrate de que el backend esté corriendo en http://localhost:8000")
        return False
    except Exception as e:
        print(f"❌ ERROR INESPERADO: {str(e)}")
        return False

if __name__ == "__main__":
    print("\n" + "="*60)
    print("🔐 PRUEBA DE AUTENTICACIÓN POR IdUsuarios")
    print("="*60)
    
    # Lista de pruebas
    pruebas = [
        ("821", "821"),      # Usuario por ID
        ("1094", "1094"),    # Usuario por ID
        ("admin", "admin123"),  # Usuario por nombre (fallback)
    ]
    
    resultados = []
    for usuario, password in pruebas:
        resultado = test_login(usuario, password)
        resultados.append((usuario, resultado))
    
    # Resumen
    print("\n" + "="*60)
    print("📊 RESUMEN DE PRUEBAS")
    print("="*60)
    exitosas = sum(1 for _, r in resultados if r)
    fallidas = len(resultados) - exitosas
    
    for usuario, resultado in resultados:
        icono = "✅" if resultado else "❌"
        print(f"{icono} Usuario: {usuario}")
    
    print("-" * 60)
    print(f"Total:     {len(resultados)}")
    print(f"Exitosas:  {exitosas}")
    print(f"Fallidas:  {fallidas}")
    print("="*60)
    
    if fallidas > 0:
        print("\n💡 CONSEJOS:")
        print("1. Verifica que el backend esté corriendo")
        print("2. Ejecuta el SQL: configurar_passwords_por_id.sql")
        print("3. Reinicia el backend después de los cambios")
        print("4. Verifica que los usuarios estén activos (Estatus = 1)")
