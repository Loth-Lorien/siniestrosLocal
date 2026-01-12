"""
Servicio para generar boletines de siniestros en PDF y PNG
"""
import os
import re
import base64
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any
from jinja2 import Template
from playwright.sync_api import sync_playwright
import asyncio
from concurrent.futures import ThreadPoolExecutor


class BoletinService:
    """Servicio para generar boletines en PDF y PNG"""
    
    def __init__(self):
        self.executor = ThreadPoolExecutor(max_workers=3)
        self.base_path = Path(__file__).parent.parent.parent
        self.templates_path = self.base_path / "Boletin"
        self.images_path = self.templates_path / "imagenesSiniestros"
        
    def _get_template_path(self, tipo_siniestro: str) -> Path:
        """Obtiene la ruta del template según el tipo de siniestro"""
        templates_map = {
            "Asalto": "BoletinAsalto.html",
            "Extorsion": "BoletinExtorsion.html",
            "Extorsión": "BoletinExtorsion.html",
            "Fardero": "BoletinFardero.html",
            "Farderos": "BoletinFardero.html",
            "Intrusion": "BoletinIntrusion.html",
            "Intrusión": "BoletinIntrusion.html",
            "Sospechoso": "BoletinSospechoso.html",
            "Sospechosos": "BoletinSospechoso.html",
        }
        
        template_name = templates_map.get(tipo_siniestro)
        if not template_name:
            raise ValueError(f"Tipo de siniestro no soportado: {tipo_siniestro}")
            
        return self.templates_path / template_name
    
    def _get_image_path(self, id_siniestro: int) -> Optional[str]:
        """Obtiene la ruta de la imagen del siniestro"""
        siniestro_folder = self.images_path / str(id_siniestro)
        
        if not siniestro_folder.exists():
            return None
            
        # Buscar imagen en el folder (jpg, png, jpeg)
        for ext in ['.jpg', '.png', '.jpeg']:
            image_file = siniestro_folder / f"{id_siniestro}{ext}"
            if image_file.exists():
                return str(image_file)
                
        return None
    
    def _prepare_html_content(
        self,
        tipo_siniestro: str,
        datos: Dict[str, Any],
        high_resolution: bool = True
    ) -> str:
        """Prepara el contenido HTML con los datos del siniestro"""
        
        # Leer el template HTML
        template_path = self._get_template_path(tipo_siniestro)
        with open(template_path, 'r', encoding='utf-8') as f:
            html_content = f.read()
        
        # Preparar datos para el template
        zona = datos.get('zona', '')
        uden = datos.get('id_centro', '')
        fecha = datos.get('fecha', '')
        hora = datos.get('hora', '')
        sucursal = datos.get('sucursal', '')
        descripcion = datos.get('boletin', datos.get('detalle', ''))
        
        # Formatear fecha si es necesario
        if isinstance(fecha, str) and fecha:
            try:
                fecha_obj = datetime.strptime(fecha, '%Y-%m-%d')
                fecha = fecha_obj.strftime('%d/%m/%Y')
            except:
                pass
        
        # Formatear hora si es necesario
        if isinstance(hora, str) and hora and len(hora) > 5:
            hora = hora[:5]  # Solo HH:MM
        
        # Reemplazar los placeholders en el HTML
        html_content = html_content.replace('<div class="zona"></div>', 
                                           f'<div class="zona">{zona}</div>')
        html_content = html_content.replace('<div class="uden"></div>', 
                                           f'<div class="uden">{uden}</div>')
        html_content = html_content.replace('<div class="fecha"></div>', 
                                           f'<div class="fecha">{fecha}</div>')
        html_content = html_content.replace('<div class="sucursal"></div>', 
                                           f'<div class="sucursal">{sucursal}</div>')
        html_content = html_content.replace('<div class="descripcion">', 
                                           f'<div class="descripcion">{descripcion}')
        
        # Escalar CSS para alta resolución si se solicita
        if high_resolution:
            scale_factor = 2550 / 612
            
            # Reemplazar dimensiones del container
            html_content = html_content.replace('width: 612px;', 'width: 2550px;')
            html_content = html_content.replace('height: 792px;', 'height: 3300px;')
            
            # Escalar font-size
            for match in re.finditer(r'font-size:\\s*(\\d+)px;', html_content):
                old_size = int(match.group(1))
                new_size = int(old_size * scale_factor)
                html_content = html_content.replace(
                    f'font-size: {old_size}px;',
                    f'font-size: {new_size}px;',
                    1
                )
            
            # Escalar posiciones (left, top, width, height)
            for prop in ['left', 'top', 'width', 'height']:
                pattern = f'{prop}:\\s*(\\d+)px;'
                matches = list(re.finditer(pattern, html_content))
                for match in reversed(matches):
                    if 'container' not in html_content[max(0, match.start()-200):match.start()]:
                        old_val = int(match.group(1))
                        new_val = int(old_val * scale_factor)
                        start = match.start()
                        end = match.end()
                        html_content = html_content[:start] + f'{prop}: {new_val}px;' + html_content[end:]
        
        # Convertir imágenes a base64 para embedding
        # 1. SVG de fondo (Asalto.svg, Extorsion.svg, etc.)
        svg_filename = template_path.stem.replace('Boletin', '') + '.svg'
        svg_path = self.templates_path / svg_filename
        
        if svg_path.exists():
            with open(svg_path, 'rb') as f:
                svg_data = f.read()
                svg_base64 = base64.b64encode(svg_data).decode('utf-8')
                svg_data_uri = f"data:image/svg+xml;base64,{svg_base64}"
            html_content = html_content.replace(f'src="{svg_filename}"', f'src="{svg_data_uri}"')
        
        # 2. Imagen del siniestro
        image_path = self._get_image_path(datos.get('id_siniestro', 0))
        if image_path:
            with open(image_path, 'rb') as f:
                img_data = f.read()
                img_base64 = base64.b64encode(img_data).decode('utf-8')
                
                # Determinar MIME type
                ext = Path(image_path).suffix.lower()
                mime_type = 'image/png' if ext == '.png' else 'image/jpeg'
                img_data_uri = f"data:{mime_type};base64,{img_base64}"
            
            html_content = html_content.replace('src="./imagenesSiniestros/"', f'src="{img_data_uri}"')
        
        return html_content
    
    def _generar_pdf_sync(
        self,
        tipo_siniestro: str,
        datos: Dict[str, Any],
        output_path: Optional[str] = None
    ) -> bytes:
        """
        Genera un PDF del boletín (versión síncrona)
        """
        html_content = self._prepare_html_content(tipo_siniestro, datos)
        
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page()
            
            # Cargar el HTML
            page.set_content(html_content)
            
            # Generar PDF
            pdf_bytes = page.pdf(
                format='Letter',  # 8.5" x 11"
                print_background=True,
                margin={
                    'top': '0px',
                    'right': '0px',
                    'bottom': '0px',
                    'left': '0px'
                }
            )
            
            browser.close()
        
        # Guardar en archivo si se especifica
        if output_path:
            with open(output_path, 'wb') as f:
                f.write(pdf_bytes)
        
        return pdf_bytes
    
    async def generar_pdf(
        self,
        tipo_siniestro: str,
        datos: Dict[str, Any],
        output_path: Optional[str] = None
    ) -> bytes:
        """
        Genera un PDF del boletín
        
        Args:
            tipo_siniestro: Tipo de siniestro (Asalto, Extorsion, etc.)
            datos: Diccionario con los datos del siniestro
            output_path: Ruta opcional donde guardar el PDF
            
        Returns:
            bytes: Contenido del PDF generado
        """
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            self.executor,
            self._generar_pdf_sync,
            tipo_siniestro,
            datos,
            output_path
        )
    
    def _generar_png_sync(
        self,
        tipo_siniestro: str,
        datos: Dict[str, Any],
        output_path: Optional[str] = None
    ) -> bytes:
        """
        Genera un PNG del boletín en alta resolución (versión síncrona)
        """
        print(f"🎨 [PNG] Iniciando generación para tipo: {tipo_siniestro}")
        print(f"📋 [PNG] Datos: {datos}")
        
        try:
            html_content = self._prepare_html_content(tipo_siniestro, datos, high_resolution=True)
            print(f"✅ [PNG] HTML preparado con imágenes base64, tamaño: {len(html_content)} caracteres")
        except Exception as e:
            print(f"❌ [PNG] Error preparando HTML: {e}")
            raise
        
        try:
            with sync_playwright() as p:
                print(f"🌐 [PNG] Iniciando Playwright...")
                browser = p.chromium.launch()
                print(f"✅ [PNG] Chromium lanzado")
                
                # Alta resolución: 2550x3300 (300 DPI) con device_scale_factor=2
                page = browser.new_page(
                    viewport={'width': 2550, 'height': 3300},
                    device_scale_factor=2
                )
                print(f"✅ [PNG] Página creada en alta resolución")
                
                # Cargar el HTML
                page.set_content(html_content)
                print(f"✅ [PNG] HTML cargado en página")
                
                # Esperar que las imágenes se carguen
                page.wait_for_load_state('networkidle')
                page.wait_for_timeout(2000)
                print(f"✅ [PNG] Imágenes cargadas")
                
                # Generar screenshot en alta calidad
                png_bytes = page.screenshot(
                    full_page=True,
                    type='png'
                )
                print(f"✅ [PNG] Screenshot capturado, tamaño: {len(png_bytes)} bytes")
                
                browser.close()
                print(f"✅ [PNG] Navegador cerrado")
        except Exception as e:
            print(f"❌ [PNG] Error en Playwright: {e}")
            raise
        
        # Guardar en archivo si se especifica
        if output_path:
            with open(output_path, 'wb') as f:
                f.write(png_bytes)
        
        return png_bytes
    
    async def generar_png(
        self,
        tipo_siniestro: str,
        datos: Dict[str, Any],
        output_path: Optional[str] = None
    ) -> bytes:
        """
        Genera un PNG del boletín
        
        Args:
            tipo_siniestro: Tipo de siniestro (Asalto, Extorsion, etc.)
            datos: Diccionario con los datos del siniestro
            output_path: Ruta opcional donde guardar el PNG
            
        Returns:
            bytes: Contenido del PNG generado
        """
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            self.executor,
            self._generar_png_sync,
            tipo_siniestro,
            datos,
            output_path
        )


# Instancia global del servicio
boletin_service = BoletinService()
