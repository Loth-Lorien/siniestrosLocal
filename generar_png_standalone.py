"""
Script standalone para generar PNG con Playwright
Se ejecuta como proceso separado para evitar conflictos con asyncio
"""
import sys
import json
from pathlib import Path
from playwright.sync_api import sync_playwright


def generar_png(html_content: str, output_path: str):
    """
    Genera un PNG a partir de HTML usando Playwright
    
    Args:
        html_content: Contenido HTML completo
        output_path: Ruta donde guardar el PNG
    """
    try:
        with sync_playwright() as p:
            print("🌐 Lanzando Chromium...", file=sys.stderr)
            browser = p.chromium.launch(headless=True)
            
            print("📄 Creando página...", file=sys.stderr)
            page = browser.new_page(
                viewport={'width': 2550, 'height': 3300},
                device_scale_factor=2
            )
            
            print("📝 Cargando HTML...", file=sys.stderr)
            page.set_content(html_content)
            
            print("⏳ Esperando carga completa...", file=sys.stderr)
            page.wait_for_load_state('networkidle')
            page.wait_for_timeout(2000)
            
            print("📸 Generando screenshot...", file=sys.stderr)
            png_bytes = page.screenshot(full_page=True, type='png')
            
            print("💾 Guardando PNG...", file=sys.stderr)
            with open(output_path, 'wb') as f:
                f.write(png_bytes)
            
            browser.close()
            
            print(f"✅ PNG generado: {len(png_bytes)} bytes", file=sys.stderr)
            print(json.dumps({"success": True, "size": len(png_bytes), "path": output_path}))
            
    except Exception as e:
        error_msg = f"❌ Error: {type(e).__name__}: {str(e)}"
        print(error_msg, file=sys.stderr)
        print(json.dumps({"success": False, "error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Uso: python generar_png_standalone.py <html_file> <output_png>", file=sys.stderr)
        sys.exit(1)
    
    html_file = sys.argv[1]
    output_png = sys.argv[2]
    
    # Leer HTML
    with open(html_file, 'r', encoding='utf-8') as f:
        html_content = f.read()
    
    # Generar PNG
    generar_png(html_content, output_png)
