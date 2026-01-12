"""
Servicio de generación de boletines - Versión robusta
Basado en el proceso que funciona correctamente en los tests
"""
import base64
import re
from pathlib import Path
from typing import Optional, Dict, Any
from playwright.sync_api import sync_playwright


class BoletinGeneratorService:
    """Servicio para generar boletines en formato PNG de alta calidad"""
    
    # Factor de escala para alta resolución (de 612px a 2550px = 300 DPI)
    SCALE_FACTOR = 2550 / 612
    
    # Dimensiones finales (carta a 300 DPI: 8.5" x 11")
    WIDTH = 2550
    HEIGHT = 3300
    
    # Mapeo de tipos de siniestro a archivos SVG
    TIPO_TO_TEMPLATE = {
        "Asalto": "BoletinAsalto.html",
        "Extorsión": "BoletinExtorsion.html",
        "Fardero": "BoletinFardero.html",
        "Intrusión": "BoletinIntrusion.html",
        "Sospechoso": "BoletinSospechoso.html",
    }
    
    TIPO_TO_SVG = {
        "Asalto": "Asalto.svg",
        "Extorsión": "Extorsion.svg",
        "Fardero": "Fardero.svg",
        "Intrusión": "Intrusion.svg",
        "Sospechoso": "Sospechoso.svg",
    }
    
    def __init__(self, boletin_dir: str = "Boletin"):
        """
        Inicializar el servicio
        
        Args:
            boletin_dir: Directorio donde están los templates y recursos
        """
        import os
        print(f"\n🔧 Inicializando BoletinGeneratorService...")
        print(f"   Directorio actual: {os.getcwd()}")
        print(f"   Directorio de boletines solicitado: {boletin_dir}")
        
        self.boletin_dir = Path(boletin_dir)
        print(f"   Path absoluto: {self.boletin_dir.absolute()}")
        
        if not self.boletin_dir.exists():
            print(f"   ❌ El directorio NO existe")
            raise FileNotFoundError(f"Directorio de boletines no encontrado: {self.boletin_dir.absolute()}")
        
        print(f"   ✅ Directorio existe")
        print(f"   Archivos en el directorio: {list(self.boletin_dir.iterdir())[:5]}")
        print()
    
    def _cargar_template(self, tipo_siniestro: str) -> str:
        """Cargar template HTML según el tipo de siniestro"""
        template_name = self.TIPO_TO_TEMPLATE.get(tipo_siniestro)
        if not template_name:
            raise ValueError(f"Tipo de siniestro no soportado: {tipo_siniestro}")
        
        template_path = self.boletin_dir / template_name
        if not template_path.exists():
            raise FileNotFoundError(f"Template no encontrado: {template_path}")
        
        with open(template_path, 'r', encoding='utf-8') as f:
            return f.read()
    
    def _reemplazar_datos(self, html_template: str, datos: Dict[str, Any]) -> str:
        """Reemplazar los placeholders del template con los datos reales"""
        html_filled = html_template
        
        # Reemplazar cada campo
        reemplazos = {
            '<div class="zona"></div>': f'<div class="zona">{datos.get("zona", "")}</div>',
            '<div class="uden"></div>': f'<div class="uden">{datos.get("uden", "")}</div>',
            '<div class="fecha"></div>': f'<div class="fecha">{datos.get("fecha", "")}</div>',
            '<div class="sucursal"></div>': f'<div class="sucursal">{datos.get("sucursal", "")}</div>',
            '<div class="descripcion">': f'<div class="descripcion">{datos.get("descripcion", "")}',
        }
        
        for placeholder, valor in reemplazos.items():
            html_filled = html_filled.replace(placeholder, valor)
        
        return html_filled
    
    def _escalar_css(self, html: str) -> str:
        """Escalar el CSS para alta resolución (300 DPI)"""
        html_scaled = html
        
        # Escalar dimensiones del container
        html_scaled = html_scaled.replace('width: 612px;', f'width: {self.WIDTH}px;')
        html_scaled = html_scaled.replace('height: 792px;', f'height: {self.HEIGHT}px;')
        
        # Escalar font-size
        for match in re.finditer(r'font-size:\s*(\d+)px;', html_scaled):
            old_size = int(match.group(1))
            new_size = int(old_size * self.SCALE_FACTOR)
            html_scaled = html_scaled.replace(
                f'font-size: {old_size}px;',
                f'font-size: {new_size}px;',
                1
            )
        
        # Escalar posiciones y dimensiones (left, top, width, height)
        for prop in ['left', 'top', 'width', 'height']:
            pattern = f'{prop}:\s*(\d+)px;'
            matches = list(re.finditer(pattern, html_scaled))
            for match in reversed(matches):
                # No escalar el container
                context = html_scaled[max(0, match.start()-200):match.start()]
                if 'container' not in context:
                    old_val = int(match.group(1))
                    new_val = int(old_val * self.SCALE_FACTOR)
                    start = match.start()
                    end = match.end()
                    html_scaled = html_scaled[:start] + f'{prop}: {new_val}px;' + html_scaled[end:]
        
        return html_scaled
    
    def _convertir_imagenes_a_base64(self, html: str, tipo_siniestro: str, id_siniestro: int) -> str:
        """Convertir las imágenes a base64 para embeding en HTML"""
        html_with_images = html
        
        # 1. Convertir SVG del tipo de siniestro a base64
        svg_name = self.TIPO_TO_SVG.get(tipo_siniestro)
        if svg_name:
            svg_path = self.boletin_dir / svg_name
            if svg_path.exists():
                with open(svg_path, 'rb') as f:
                    svg_data = f.read()
                    svg_base64 = base64.b64encode(svg_data).decode('utf-8')
                    svg_data_uri = f"data:image/svg+xml;base64,{svg_base64}"
                html_with_images = html_with_images.replace(f'src="{svg_name}"', f'src="{svg_data_uri}"')
        
        # 2. Buscar y convertir imagen del siniestro
        siniestro_dir = self.boletin_dir / "imagenesSiniestros" / str(id_siniestro)
        if siniestro_dir.exists():
            for ext in ['.jpg', '.png', '.jpeg']:
                img_path = siniestro_dir / f"{id_siniestro}{ext}"
                if img_path.exists():
                    with open(img_path, 'rb') as f:
                        img_data = f.read()
                        img_base64 = base64.b64encode(img_data).decode('utf-8')
                        mime_type = 'image/png' if ext == '.png' else 'image/jpeg'
                        img_data_uri = f"data:{mime_type};base64,{img_base64}"
                    html_with_images = html_with_images.replace('src="./imagenesSiniestros/"', f'src="{img_data_uri}"')
                    break
        
        return html_with_images
    
    def generar_boletin_png(self, datos: Dict[str, Any]) -> bytes:
        """
        Generar un boletín en formato PNG de alta calidad
        
        Args:
            datos: Diccionario con los datos del siniestro:
                - id_siniestro: ID del siniestro
                - tipo_siniestro: Tipo (Asalto, Extorsión, etc.)
                - sucursal: Nombre de la sucursal
                - zona: Zona geográfica
                - uden: Código UDEN
                - fecha: Fecha del siniestro (formato: YYYY-MM-DD o DD/MM/YYYY)
                - hora: Hora del siniestro (formato: HH:MM)
                - descripcion: Descripción del boletín
        
        Returns:
            bytes: Contenido del PNG generado
        
        Raises:
            ValueError: Si faltan datos requeridos o el tipo no es válido
            FileNotFoundError: Si no se encuentra el template
            Exception: Si hay error en la generación con Playwright
        """
        # Validar datos requeridos
        campos_requeridos = ['id_siniestro', 'tipo_siniestro', 'sucursal', 'zona', 'uden', 'fecha', 'descripcion']
        for campo in campos_requeridos:
            if campo not in datos:
                raise ValueError(f"Campo requerido faltante: {campo}")
        
        print(f"\n📋 Generando boletín:")
        print(f"   Tipo: {datos['tipo_siniestro']}")
        print(f"   ID: {datos['id_siniestro']}")
        
        # Paso 1: Cargar template HTML
        print(f"   [1/5] Cargando template...")
        html_template = self._cargar_template(datos['tipo_siniestro'])
        print(f"         ✅ Template cargado ({len(html_template)} chars)")
        
        # Paso 2: Reemplazar datos en el template
        print(f"   [2/5] Reemplazando datos...")
        html_filled = self._reemplazar_datos(html_template, datos)
        print(f"         ✅ Datos reemplazados")
        
        # Paso 3: Escalar CSS para alta resolución
        print(f"   [3/5] Escalando CSS...")
        html_scaled = self._escalar_css(html_filled)
        print(f"         ✅ CSS escalado")
        
        # Paso 4: Convertir imágenes a base64
        print(f"   [4/5] Convirtiendo imágenes a base64...")
        html_final = self._convertir_imagenes_a_base64(
            html_scaled, 
            datos['tipo_siniestro'], 
            datos['id_siniestro']
        )
        print(f"         ✅ Imágenes convertidas")
        
        # Paso 5: Generar PNG con Playwright
        print(f"   [5/5] Generando PNG con Playwright...")
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                page = browser.new_page(
                    viewport={'width': self.WIDTH, 'height': self.HEIGHT},
                    device_scale_factor=2
                )
                page.set_content(html_final)
                page.wait_for_load_state('networkidle')
                page.wait_for_timeout(2000)  # Espera adicional para imágenes grandes
                
                png_bytes = page.screenshot(full_page=True, type='png')
                browser.close()
            
            print(f"         ✅ PNG generado ({len(png_bytes)} bytes)")
            return png_bytes
            
        except Exception as e:
            print(f"         ❌ ERROR en Playwright: {type(e).__name__}: {e}")
            raise


# Instancia global del servicio (lazy initialization)
_boletin_generator = None

def get_boletin_generator() -> BoletinGeneratorService:
    """Obtener instancia del generador de boletines (Singleton)"""
    global _boletin_generator
    if _boletin_generator is None:
        _boletin_generator = BoletinGeneratorService()
    return _boletin_generator
