"""
Router para generación de boletines - Copia EXACTA del test que funciona
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy import text
from sqlalchemy.orm import Session
from typing import Callable
from pathlib import Path
import base64
import re


def create_boletin_router(get_db_dependency: Callable, get_current_user_dependency: Callable) -> APIRouter:
    """
    Factory function para crear el router de boletines con inyección de dependencias
    
    Args:
        get_db_dependency: Función de dependencia para obtener la sesión de DB
        get_current_user_dependency: Función de dependencia para obtener el usuario actual
    
    Returns:
        APIRouter configurado con los endpoints de boletines
    """
    router = APIRouter(prefix="/boletines", tags=["boletines"])
    
    @router.get("/{id_siniestro}/generar")
    async def generar_boletin(
        id_siniestro: int,
        db: Session = Depends(get_db_dependency),
        current_user = Depends(get_current_user_dependency)
    ):
        """
        Generar y descargar un boletín en formato PNG de alta calidad
        
        Este endpoint:
        1. Consulta los datos del siniestro desde la vista vista_boletines
        2. Genera un HTML con los datos
        3. Convierte el HTML a PNG de alta resolución (300 DPI)
        4. Devuelve el PNG para descarga
        
        Args:
            id_siniestro: ID del siniestro para el cual generar el boletín
        
        Returns:
            Response con el contenido PNG y headers apropiados para descarga
        
        Raises:
            HTTPException 404: Si el siniestro no existe
            HTTPException 500: Si hay error en la generación
        """
        print(f"\n{'='*80}")
        print(f"🎯 Iniciando generación de boletín para siniestro #{id_siniestro}")
        print(f"👤 Usuario: {current_user.NombreUsuario}")
        print(f"{'='*80}\n")
        
        try:
            # ============================================================================
            # PASO 1: CONSULTAR DATOS
            # ============================================================================
            print("📊 PASO 1: Consultando datos desde vista_boletines...")
            query = text("""
                SELECT 
                    IdSiniestro,
                    uden,
                    Fecha,
                    Hora,
                    tipo_siniestro,
                    sucursal,
                    zona,
                    descripcion_boletin,
                    ruta_foto
                FROM vista_boletines
                WHERE IdSiniestro = :id_siniestro
            """)
            
            result = db.execute(query, {"id_siniestro": id_siniestro}).fetchone()
            
            if not result:
                raise HTTPException(status_code=404, detail=f"Siniestro {id_siniestro} no encontrado")
            
            # Formatear fecha y hora
            fecha_formateada = result.Fecha.strftime('%Y-%m-%d') if result.Fecha else ""
            hora_formateada = ""
            if result.Hora:
                if hasattr(result.Hora, 'strftime'):
                    hora_formateada = result.Hora.strftime('%H:%M')
                else:
                    total_seconds = int(result.Hora.total_seconds())
                    hours = total_seconds // 3600
                    minutes = (total_seconds % 3600) // 60
                    hora_formateada = f"{hours:02d}:{minutes:02d}"
            
            print(f"✅ Datos: Tipo={result.tipo_siniestro}, Sucursal={result.sucursal}")
            
            # ============================================================================
            # PASO 2: CARGAR Y LLENAR TEMPLATE (IGUAL AL TEST)
            # ============================================================================
            print("📄 PASO 2: Cargando template HTML...")
            
            # Mapeo de tipos a templates (incluye variantes singular/plural)
            templates_map = {
                "Asalto": "BoletinAsalto.html",
                "Asaltos": "BoletinAsalto.html",
                "Extorsión": "BoletinExtorsion.html",
                "Extorsion": "BoletinExtorsion.html",
                "Extorsiones": "BoletinExtorsion.html",
                "Fardero": "BoletinFardero.html",
                "Farderos": "BoletinFardero.html",
                "Intrusión": "BoletinIntrusion.html",
                "Intrusion": "BoletinIntrusion.html",
                "Intrusiones": "BoletinIntrusion.html",
                "Sospechoso": "BoletinSospechoso.html",
                "Sospechosos": "BoletinSospechoso.html",
            }
            
            template_name = templates_map.get(result.tipo_siniestro)
            if not template_name:
                raise ValueError(f"Tipo de siniestro no soportado: {result.tipo_siniestro}")
            
            template_path = Path("Boletin") / template_name
            if not template_path.exists():
                raise FileNotFoundError(f"Template no encontrado: {template_path}")
            
            with open(template_path, 'r', encoding='utf-8') as f:
                html_template = f.read()
            
            print(f"✅ Template cargado: {len(html_template)} caracteres")
            
            # Reemplazar datos (IGUAL AL TEST)
            html_filled = html_template
            html_filled = html_filled.replace('<div class="zona"></div>', 
                                             f'<div class="zona">{result.zona or ""}</div>')
            html_filled = html_filled.replace('<div class="uden"></div>', 
                                             f'<div class="uden">{result.uden or ""}</div>')
            html_filled = html_filled.replace('<div class="fecha"></div>', 
                                             f'<div class="fecha">{fecha_formateada}</div>')
            html_filled = html_filled.replace('<div class="sucursal"></div>', 
                                             f'<div class="sucursal">{result.sucursal or ""}</div>')
            html_filled = html_filled.replace('<div class="descripcion">', 
                                             f'<div class="descripcion">{result.descripcion_boletin or ""}')
            
            print("✅ Datos reemplazados")
            
            # ============================================================================
            # PASO 3: ESCALAR CSS (IGUAL AL TEST - CORREGIDO)
            # ============================================================================
            print("🔧 PASO 3: Escalando CSS para alta resolución...")
            
            scale_factor = 2550 / 612
            
            # Reemplazar dimensiones del container
            html_filled = html_filled.replace('width: 612px;', 'width: 2550px;')
            html_filled = html_filled.replace('height: 792px;', 'height: 3300px;')
            
            # Escalar font-size - Procesar TODAS las ocurrencias correctamente
            font_matches = list(re.finditer(r'font-size:\s*(\d+)px;', html_filled))
            for match in reversed(font_matches):  # De atrás hacia adelante para no alterar índices
                old_size = int(match.group(1))
                new_size = int(old_size * scale_factor)
                start = match.start()
                end = match.end()
                html_filled = html_filled[:start] + f'font-size: {new_size}px;' + html_filled[end:]
            
            # Escalar posiciones (left, top, width, height)
            for prop in ['left', 'top', 'width', 'height']:
                pattern = f'{prop}:\s*(\d+)px;'
                matches = list(re.finditer(pattern, html_filled))
                for match in reversed(matches):  # De atrás hacia adelante
                    # No escalar el container (ya lo hicimos arriba)
                    context = html_filled[max(0, match.start()-200):match.start()]
                    if 'container' not in context:
                        old_val = int(match.group(1))
                        new_val = int(old_val * scale_factor)
                        start = match.start()
                        end = match.end()
                        html_filled = html_filled[:start] + f'{prop}: {new_val}px;' + html_filled[end:]
            
            # Agregar z-index a los elementos de texto para que aparezcan sobre las imágenes
            html_filled = html_filled.replace('.zona {', '.zona { z-index: 10;')
            html_filled = html_filled.replace('.uden {', '.uden { z-index: 10;')
            html_filled = html_filled.replace('.fecha {', '.fecha { z-index: 11;')
            html_filled = html_filled.replace('.sucursal {', '.sucursal { z-index: 10;')
            html_filled = html_filled.replace('.descripcion {', '.descripcion { z-index: 10;')
            
            # Ajuste específico para la posición de la zona (mover más a la derecha)
            # Buscar la posición left de .zona y ajustarla
            zona_left_pattern = r'(\.zona\s*\{[^}]*left:\s*)(\d+)(px;)'
            zona_match = re.search(zona_left_pattern, html_filled, re.DOTALL)
            if zona_match:
                current_left = int(zona_match.group(2))
                # Agregar 400px adicionales para mover hacia la derecha
                new_left = current_left + 400
                html_filled = re.sub(
                    zona_left_pattern,
                    f'{zona_match.group(1)}{new_left}{zona_match.group(3)}',
                    html_filled,
                    count=1,
                    flags=re.DOTALL
                )
                print(f"🔧 Ajuste zona: {current_left}px → {new_left}px")
            
            # Ajuste específico para la posición de la fecha (mover hacia arriba)
            # Buscar la posición top de .fecha y reducirla
            fecha_top_pattern = r'(\.fecha\s*\{[^}]*top:\s*)(\d+)(px;)'
            fecha_match = re.search(fecha_top_pattern, html_filled, re.DOTALL)
            if fecha_match:
                current_top = int(fecha_match.group(2))
                # Restar pixeles para mover hacia arriba (ajusta este valor según necesites)
                new_top = current_top - 5  # 5px hacia arriba
                html_filled = re.sub(
                    fecha_top_pattern,
                    f'{fecha_match.group(1)}{new_top}{fecha_match.group(3)}',
                    html_filled,
                    count=1,
                    flags=re.DOTALL
                )
                print(f"🔧 Ajuste fecha: {current_top}px → {new_top}px")
            
            print("✅ CSS escalado")
            
            # ============================================================================
            # PASO 4: CONVERTIR IMÁGENES A BASE64 (IGUAL AL TEST)
            # ============================================================================
            print("🔄 PASO 4: Convirtiendo imágenes a base64...")
            
            boletin_dir = Path("Boletin")
            
            # Mapeo de tipos a SVG (incluye variantes singular/plural)
            svg_map = {
                "Asalto": "Asalto.svg",
                "Asaltos": "Asalto.svg",
                "Extorsión": "Extorsion.svg",
                "Extorsion": "Extorsion.svg",
                "Extorsiones": "Extorsion.svg",
                "Fardero": "Fardero.svg",
                "Farderos": "Fardero.svg",
                "Intrusión": "Intrusion.svg",
                "Intrusion": "Intrusion.svg",
                "Intrusiones": "Intrusion.svg",
                "Sospechoso": "Sospechoso.svg",
                "Sospechosos": "Sospechoso.svg",
            }
            
            svg_filename = svg_map.get(result.tipo_siniestro)
            if svg_filename:
                svg_path = boletin_dir / svg_filename
                if svg_path.exists():
                    with open(svg_path, 'rb') as f:
                        svg_data = f.read()
                        svg_base64 = base64.b64encode(svg_data).decode('utf-8')
                        svg_data_uri = f"data:image/svg+xml;base64,{svg_base64}"
                    html_filled = html_filled.replace(f'src="{svg_filename}"', f'src="{svg_data_uri}"')
                    print(f"✅ SVG convertido")
            
            # Buscar imagen del siniestro
            siniestro_dir = boletin_dir / "imagenesSiniestros" / str(id_siniestro)
            if siniestro_dir.exists():
                for ext in ['.jpg', '.png', '.jpeg']:
                    img_path = siniestro_dir / f"{id_siniestro}{ext}"
                    if img_path.exists():
                        with open(img_path, 'rb') as f:
                            img_data = f.read()
                            img_base64 = base64.b64encode(img_data).decode('utf-8')
                            mime_type = 'image/png' if ext == '.png' else 'image/jpeg'
                            img_data_uri = f"data:{mime_type};base64,{img_base64}"
                        html_filled = html_filled.replace('src="./imagenesSiniestros/"', f'src="{img_data_uri}"')
                        print(f"✅ Imagen del siniestro convertida")
                        break
            
            # ============================================================================
            # PASO 5: GENERAR PNG CON PLAYWRIGHT (Subprocess externo)
            # ============================================================================
            print("📸 PASO 5: Generando PNG con Playwright...")
            
            # SOLUCIÓN DEFINITIVA: Ejecutar Playwright en un proceso completamente separado
            # Esto evita TODOS los problemas con asyncio en Windows Python 3.13
            import subprocess
            import tempfile
            import asyncio
            from concurrent.futures import ThreadPoolExecutor
            
            def generar_png_con_subprocess():
                """Ejecuta el script standalone de Playwright en un proceso separado"""
                
                # Crear archivos temporales
                with tempfile.NamedTemporaryFile(mode='w', suffix='.html', delete=False, encoding='utf-8') as html_file:
                    html_file.write(html_filled)
                    html_temp_path = html_file.name
                
                with tempfile.NamedTemporaryFile(mode='wb', suffix='.png', delete=False) as png_file:
                    png_temp_path = png_file.name
                
                try:
                    # Ejecutar script standalone con subprocess (NO usa asyncio)
                    import sys
                    import os
                    
                    # Buscar el Python del entorno virtual
                    venv_python = Path(__file__).parent.parent.parent / ".venv" / "Scripts" / "python.exe"
                    
                    # Si existe el venv, usarlo; si no, usar sys.executable
                    python_exe = str(venv_python) if venv_python.exists() else sys.executable
                    
                    script_path = Path(__file__).parent.parent.parent / "generar_png_standalone.py"
                    
                    # subprocess.run es SINCRÓNICO y NO usa asyncio
                    result = subprocess.run(
                        [python_exe, str(script_path), html_temp_path, png_temp_path],
                        capture_output=True,
                        text=True,
                        timeout=30
                    )
                    
                    if result.returncode != 0:
                        raise RuntimeError(f"Error en subprocess: {result.stderr}")
                    
                    # Leer PNG generado
                    with open(png_temp_path, 'rb') as f:
                        png_bytes = f.read()
                    
                    return png_bytes
                    
                finally:
                    # Limpiar archivos temporales
                    import os
                    try:
                        os.unlink(html_temp_path)
                    except:
                        pass
                    try:
                        os.unlink(png_temp_path)
                    except:
                        pass
            
            # Ejecutar en thread pool (subprocess.run es blocking pero no usa asyncio)
            loop = asyncio.get_event_loop()
            with ThreadPoolExecutor() as executor:
                png_bytes = await loop.run_in_executor(executor, generar_png_con_subprocess)
            
            print(f"✅ PNG generado ({len(png_bytes)} bytes)")
            print(f"{'='*80}\n")
            
            # Registrar en bitácora
            try:
                from app.services.bitacora_service import BitacoraService
                BitacoraService.registrar(
                    db=db,
                    id_usuario=current_user.IdUsuarios,
                    codigo_accion=BitacoraService.GENERAR,
                    codigo_modulo=BitacoraService.BOLETIN,
                    descripcion=f"Generó boletín PNG para siniestro #{id_siniestro} ({result.tipo_siniestro})",
                    id_registro=str(id_siniestro)
                )
            except Exception as e:
                print(f"⚠️ Error al registrar en bitácora: {str(e)}")
            
            # Devolver PNG
            filename = f"boletin-{result.tipo_siniestro.lower()}-{id_siniestro}.png"
            
            return Response(
                content=png_bytes,
                media_type="image/png",
                headers={
                    "Content-Disposition": f'attachment; filename="{filename}"',
                    "Content-Type": "image/png",
                }
            )
            
        except HTTPException:
            raise
        except ValueError as e:
            error_msg = f"Error de validación: {str(e)}"
            print(f"❌ {error_msg}")
            raise HTTPException(status_code=400, detail=error_msg)
        except FileNotFoundError as e:
            error_msg = f"No se encontró el template o recursos: {str(e)}"
            print(f"❌ {error_msg}")
            raise HTTPException(status_code=500, detail=error_msg)
        except Exception as e:
            error_type = type(e).__name__
            error_msg = str(e) if str(e) else "Error desconocido sin mensaje"
            print(f"\n{'='*80}")
            print(f"❌ ERROR INESPERADO")
            print(f"   Tipo: {error_type}")
            print(f"   Mensaje: {error_msg}")
            print(f"{'='*80}")
            import traceback
            traceback.print_exc()
            print(f"{'='*80}\n")
            raise HTTPException(
                status_code=500,
                detail=f"Error generando boletín ({error_type}): {error_msg}"
            )
    
    return router
