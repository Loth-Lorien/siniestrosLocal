"""
Script para probar la generación de boletines paso por paso
"""
import sys
from pathlib import Path

# Datos de ejemplo del siniestro 48
datos_siniestro = {
    "id_siniestro": 48,
    "tipo_siniestro": "Asalto",
    "sucursal": "Sucursal Centro",
    "zona": "Zona Norte",
    "id_centro": "C001",
    "fecha": "2025-12-26",
    "hora": "12:11",
    "boletin": "Se reporta asalto en la sucursal. Personal ileso, activaron botón de pánico.",
    "detalle": "Asalto con amenazas"
}

print("=" * 80)
print("🧪 PASO 1: CARGAR TEMPLATE HTML")
print("=" * 80)

# Leer template de Asalto
template_path = Path("Boletin/BoletinAsalto.html")
if not template_path.exists():
    print(f"❌ Template no encontrado: {template_path}")
    sys.exit(1)

with open(template_path, 'r', encoding='utf-8') as f:
    html_template = f.read()

print(f"✅ Template cargado: {len(html_template)} caracteres")
print(f"📄 Archivo: {template_path}")

print("\n" + "=" * 80)
print("🧪 PASO 2: REEMPLAZAR DATOS EN EL TEMPLATE")
print("=" * 80)

# Mostrar placeholders encontrados
placeholders_encontrados = []
if '<div class="zona"></div>' in html_template:
    placeholders_encontrados.append("zona")
if '<div class="uden"></div>' in html_template:
    placeholders_encontrados.append("uden")
if '<div class="fecha"></div>' in html_template:
    placeholders_encontrados.append("fecha")
if '<div class="sucursal"></div>' in html_template:
    placeholders_encontrados.append("sucursal")
if '<div class="descripcion">' in html_template:
    placeholders_encontrados.append("descripcion")

print(f"✅ Placeholders encontrados: {', '.join(placeholders_encontrados)}")

# Reemplazar datos
html_filled = html_template
html_filled = html_filled.replace('<div class="zona"></div>', 
                                 f'<div class="zona">{datos_siniestro["zona"]}</div>')
html_filled = html_filled.replace('<div class="uden"></div>', 
                                 f'<div class="uden">{datos_siniestro["id_centro"]}</div>')
html_filled = html_filled.replace('<div class="fecha"></div>', 
                                 f'<div class="fecha">{datos_siniestro["fecha"]}</div>')
html_filled = html_filled.replace('<div class="sucursal"></div>', 
                                 f'<div class="sucursal">{datos_siniestro["sucursal"]}</div>')
html_filled = html_filled.replace('<div class="descripcion">', 
                                 f'<div class="descripcion">{datos_siniestro["boletin"]}')

print("✅ Datos reemplazados correctamente")

# Escalar el CSS para alta resolución (factor de escala ~4.17x: de 612px a 2550px)
scale_factor = 2550 / 612
print(f"🔧 Escalando CSS con factor {scale_factor:.2f}x para alta resolución...")

# Reemplazar dimensiones del container
html_filled = html_filled.replace('width: 612px;', f'width: 2550px;')
html_filled = html_filled.replace('height: 792px;', f'height: 3300px;')

# Lista de propiedades CSS que necesitan escalado
import re

# Escalar font-size
for match in re.finditer(r'font-size:\\s*(\\d+)px;', html_filled):
    old_size = int(match.group(1))
    new_size = int(old_size * scale_factor)
    html_filled = html_filled.replace(
        f'font-size: {old_size}px;',
        f'font-size: {new_size}px;',
        1
    )

# Escalar posiciones (left, top)
for prop in ['left', 'top', 'width', 'height']:
    pattern = f'{prop}:\\s*(\\d+)px;'
    matches = list(re.finditer(pattern, html_filled))
    for match in reversed(matches):  # Revertido para no interferir con índices
        if 'container' not in html_filled[max(0, match.start()-200):match.start()]:  # No escalar container
            old_val = int(match.group(1))
            new_val = int(old_val * scale_factor)
            # Reemplazar solo esta instancia específica
            start = match.start()
            end = match.end()
            html_filled = html_filled[:start] + f'{prop}: {new_val}px;' + html_filled[end:]

print("✅ CSS escalado correctamente para alta resolución")

# Convertir imágenes a base64 para embedding en HTML
import base64

boletin_dir = Path(__file__).parent / "Boletin"
asalto_svg = boletin_dir / "Asalto.svg"

# Leer y convertir SVG background a base64
print("🔄 Convirtiendo Asalto.svg a base64...")
with open(asalto_svg, 'rb') as f:
    svg_data = f.read()
    svg_base64 = base64.b64encode(svg_data).decode('utf-8')
    svg_data_uri = f"data:image/svg+xml;base64,{svg_base64}"

html_filled = html_filled.replace('src="Asalto.svg"', f'src="{svg_data_uri}"')
print(f"✅ SVG convertido a base64 ({len(svg_base64)} caracteres)")

# Buscar imagen del siniestro en diferentes formatos
imagen_siniestro = None
siniestro_dir = boletin_dir / "imagenesSiniestros" / "48"
if siniestro_dir.exists():
    for ext in ['.jpg', '.png', '.jpeg']:
        img_path = siniestro_dir / f"48{ext}"
        if img_path.exists():
            imagen_siniestro = img_path
            break

# Convertir imagen del siniestro a base64
if imagen_siniestro and imagen_siniestro.exists():
    print(f"🔄 Convirtiendo imagen del siniestro a base64...")
    with open(imagen_siniestro, 'rb') as f:
        img_data = f.read()
        img_base64 = base64.b64encode(img_data).decode('utf-8')
        
        # Determinar MIME type según extensión
        mime_type = 'image/png' if imagen_siniestro.suffix == '.png' else 'image/jpeg'
        img_data_uri = f"data:{mime_type};base64,{img_base64}"
    
    html_filled = html_filled.replace('src="./imagenesSiniestros/"', f'src="{img_data_uri}"')
    print(f"✅ Imagen del siniestro convertida a base64 ({len(img_base64)} caracteres)")
    print(f"✅ Imagen del siniestro encontrada: {imagen_siniestro}")
else:
    print(f"⚠️  Imagen del siniestro NO encontrada")

# Guardar HTML con datos para revisión
output_html = Path("boletin_filled_test.html")
with open(output_html, 'w', encoding='utf-8') as f:
    f.write(html_filled)

print(f"💾 HTML con datos guardado en: {output_html}")
print(f"📂 Puedes abrirlo en el navegador para ver cómo se ve")

print("\n" + "=" * 80)
print("🧪 PASO 3: GENERAR PNG CON PLAYWRIGHT")
print("=" * 80)

try:
    from playwright.sync_api import sync_playwright
    
    with sync_playwright() as p:
        print("🌐 Iniciando Chromium...")
        browser = p.chromium.launch()
        
        print("📄 Creando página...")
        # Tamaño de página carta en alta resolución (300 DPI)
        # 8.5" x 11" a 300 DPI = 2550 x 3300 pixels
        page = browser.new_page(viewport={'width': 2550, 'height': 3300}, device_scale_factor=2)
        
        print("📝 Cargando HTML...")
        page.set_content(html_filled)
        
        print("⏳ Esperando a que las imágenes se carguen...")
        # Esperar a que todas las imágenes se carguen completamente
        page.wait_for_load_state('networkidle')
        page.wait_for_timeout(2000)  # Espera adicional de 2 segundos para imágenes grandes
        
        print("📸 Tomando screenshot en alta calidad...")
        png_bytes = page.screenshot(full_page=True, type='png')
        
        print("🔒 Cerrando navegador...")
        browser.close()
    
    # Guardar PNG
    output_png = Path("boletin_test_output.png")
    with open(output_png, 'wb') as f:
        f.write(png_bytes)
    
    print(f"✅ PNG generado exitosamente!")
    print(f"📏 Tamaño: {len(png_bytes)} bytes")
    print(f"💾 Guardado en: {output_png}")
    
except Exception as e:
    print(f"❌ Error generando PNG: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

print("\n" + "=" * 80)
print("✅ PRUEBA COMPLETADA EXITOSAMENTE")
print("=" * 80)
print("\n📋 Archivos generados:")
print(f"  1. {output_html} - HTML con datos para revisar en navegador")
print(f"  2. {output_png} - Imagen PNG del boletín")
print("\n💡 Abre estos archivos para verificar que todo se ve correctamente")
