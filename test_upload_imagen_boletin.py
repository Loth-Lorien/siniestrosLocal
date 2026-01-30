"""
Script de prueba para verificar la carga de imágenes en boletines
Uso: python test_upload_imagen_boletin.py
"""

import requests
import os
from pathlib import Path

# Configuración
API_URL = "http://localhost:8000"
ID_SINIESTRO = 1  # Cambiar por un ID de siniestro válido
TOKEN = ""  # Colocar tu token JWT aquí

def test_upload_imagen():
    """Prueba la subida de una imagen al boletín"""
    
    print("🧪 Probando subida de imagen a boletín...")
    print(f"📍 Endpoint: {API_URL}/siniestros/{ID_SINIESTRO}/foto/subir")
    
    # Buscar una imagen de prueba
    test_image = None
    possible_images = [
        Path("iconoIS.png"),
        Path("iconoIS2.png"),
        Path("iconoIS3.png"),
    ]
    
    for img_path in possible_images:
        if img_path.exists():
            test_image = img_path
            break
    
    if not test_image:
        print("❌ No se encontró ninguna imagen de prueba")
        print("💡 Coloca una imagen PNG en el directorio raíz")
        return
    
    print(f"📁 Imagen de prueba: {test_image}")
    
    # Verificar token
    if not TOKEN:
        print("❌ No se proporcionó un token JWT")
        print("💡 Obtén un token haciendo login y colócalo en la variable TOKEN")
        return
    
    # Preparar la petición
    headers = {
        'Authorization': f'Bearer {TOKEN}'
        # ✅ NO incluir Content-Type - requests lo establece automáticamente
    }
    
    with open(test_image, 'rb') as f:
        files = {
            'file': (test_image.name, f, 'image/png')
        }
        
        print("📤 Enviando imagen...")
        response = requests.post(
            f"{API_URL}/siniestros/{ID_SINIESTRO}/foto/subir",
            headers=headers,
            files=files
        )
    
    # Mostrar resultado
    print(f"\n📊 Status Code: {response.status_code}")
    print(f"📋 Headers de respuesta:")
    for key, value in response.headers.items():
        print(f"  {key}: {value}")
    
    print(f"\n📄 Respuesta:")
    try:
        data = response.json()
        import json
        print(json.dumps(data, indent=2, ensure_ascii=False))
        
        if response.status_code == 200 and data.get('estatus'):
            print("\n✅ ¡Imagen subida correctamente!")
            print(f"📂 Ruta: {data.get('rutaFoto')}")
        else:
            print("\n❌ Error en la subida")
            print(f"💬 Mensaje: {data.get('detail', data.get('mensaje', 'Error desconocido'))}")
    except Exception as e:
        print(f"❌ Error parseando respuesta: {e}")
        print(f"📄 Respuesta raw: {response.text}")

def test_headers_incorrectos():
    """Prueba con headers incorrectos para demostrar el problema"""
    
    print("\n\n🔴 Probando con headers INCORRECTOS (Content-Type: application/json)...")
    
    test_image = Path("iconoIS.png")
    if not test_image.exists():
        print("⚠️ No se encontró imagen de prueba")
        return
    
    # ❌ Headers INCORRECTOS (como estaba antes)
    headers = {
        'Authorization': f'Bearer {TOKEN}',
        'Content-Type': 'application/json'  # ❌ Esto causa el problema
    }
    
    with open(test_image, 'rb') as f:
        files = {
            'file': (test_image.name, f, 'image/png')
        }
        
        print("📤 Enviando imagen con headers incorrectos...")
        response = requests.post(
            f"{API_URL}/siniestros/{ID_SINIESTRO}/foto/subir",
            headers=headers,
            files=files
        )
    
    print(f"📊 Status Code: {response.status_code}")
    print(f"📄 Respuesta: {response.text}")
    
    if response.status_code != 200:
        print("❌ Falló como se esperaba con headers incorrectos")
    else:
        print("⚠️ Inesperado: funcionó con headers incorrectos")

if __name__ == "__main__":
    print("=" * 60)
    print("🧪 TEST DE CARGA DE IMÁGENES EN BOLETINES")
    print("=" * 60)
    
    if not TOKEN:
        print("\n⚠️  IMPORTANTE: Necesitas configurar el TOKEN")
        print("1. Haz login en la aplicación")
        print("2. Copia el token JWT")
        print("3. Pégalo en la variable TOKEN de este script")
        print("4. Ejecuta nuevamente\n")
    else:
        # Test con headers correctos
        test_upload_imagen()
        
        # Test con headers incorrectos (para demostrar el problema)
        # test_headers_incorrectos()
    
    print("\n" + "=" * 60)
