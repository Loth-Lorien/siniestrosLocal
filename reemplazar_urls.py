"""
Script para reemplazar todas las URLs hardcodeadas de localhost:8000 con ${API_URL}
"""
import os
import re
from pathlib import Path

# Directorio base del front end
FRONT_DIR = Path(__file__).parent / "front" / "src"

# Patrones a reemplazar
PATTERNS = [
    (r"'http://localhost:8000", "'${API_URL}"),
    (r'"http://localhost:8000', '"${API_URL}'),
    (r"`http://localhost:8000", "`${API_URL}"),
]

def reemplazar_en_archivo(archivo_path):
    """Reemplaza las URLs en un archivo"""
    try:
        with open(archivo_path, 'r', encoding='utf-8') as f:
            contenido = f.read()
        
        contenido_original = contenido
        
        for patron, reemplazo in PATTERNS:
            contenido = contenido.replace(patron, reemplazo)
        
        # Solo escribir si hubo cambios
        if contenido != contenido_original:
            with open(archivo_path, 'w', encoding='utf-8') as f:
                f.write(contenido)
            return True
        return False
    except Exception as e:
        print(f"❌ Error en {archivo_path}: {e}")
        return False

def main():
    archivos_modificados = 0
    total_archivos = 0
    
    # Buscar todos los archivos .ts y .tsx
    for archivo in FRONT_DIR.rglob("*.tsx"):
        total_archivos += 1
        if reemplazar_en_archivo(archivo):
            archivos_modificados += 1
            print(f"✅ Modificado: {archivo.relative_to(FRONT_DIR)}")
    
    for archivo in FRONT_DIR.rglob("*.ts"):
        total_archivos += 1
        if reemplazar_en_archivo(archivo):
            archivos_modificados += 1
            print(f"✅ Modificado: {archivo.relative_to(FRONT_DIR)}")
    
    print(f"\n📊 Resumen:")
    print(f"   Total de archivos: {total_archivos}")
    print(f"   Archivos modificados: {archivos_modificados}")

if __name__ == "__main__":
    main()
