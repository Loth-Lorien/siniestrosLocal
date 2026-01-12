"""
Test del endpoint de boletines sin servidor HTTP
"""
import sys
import asyncio
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Importar el servicio
from app.services.boletin_service import boletin_service

async def test_generar_boletin():
    print("=" * 80)
    print("🧪 TEST: Generación de boletín usando el servicio directamente")
    print("=" * 80)
    
    # Conectar a la base de datos
    print("\n📦 Conectando a la base de datos...")
    engine = create_engine("mysql+pymysql://root:1234@localhost:3306/siniestros_scisp?charset=utf8mb4")
    Session = sessionmaker(bind=engine)
    db = Session()
    
    # Obtener datos del siniestro 48
    id_siniestro = 48
    print(f"\n🔍 Obteniendo datos del siniestro {id_siniestro}...")
    
    query = text("""
        SELECT 
            IdSiniestro as id_siniestro,
            uden as id_centro,
            Fecha as fecha,
            Hora as hora,
            detalle_siniestro as detalle,
            tipo_siniestro,
            sucursal,
            zona,
            COALESCE(descripcion_boletin, detalle_siniestro) as boletin,
            ruta_foto
        FROM vista_boletines
        WHERE IdSiniestro = :id_siniestro
    """)
    
    result = db.execute(query, {"id_siniestro": id_siniestro}).fetchone()
    
    if not result:
        print(f"❌ Siniestro {id_siniestro} no encontrado")
        return
    
    # Convertir a diccionario
    datos = {
        "id_siniestro": result.id_siniestro,
        "id_centro": result.id_centro,
        "fecha": str(result.fecha) if result.fecha else "",
        "hora": str(result.hora) if result.hora else "",
        "detalle": result.detalle or "",
        "tipo_siniestro": result.tipo_siniestro,
        "sucursal": result.sucursal or "",
        "zona": result.zona or "",
        "boletin": result.boletin or "",
        "ruta_foto": result.ruta_foto or ""
    }
    
    print(f"✅ Datos obtenidos:")
    print(f"   - Tipo: {datos['tipo_siniestro']}")
    print(f"   - Zona: {datos['zona']}")
    print(f"   - UDEN: {datos['id_centro']}")
    print(f"   - Fecha: {datos['fecha']}")
    print(f"   - Sucursal: {datos['sucursal']}")
    
    # Generar PNG
    print(f"\n🎨 Generando PNG...")
    try:
        png_bytes = await boletin_service.generar_png(
            tipo_siniestro=datos["tipo_siniestro"],
            datos=datos
        )
        
        # Guardar PNG
        output_file = Path("test_endpoint_outputt.png")
        with open(output_file, 'wb') as f:
            f.write(png_bytes)
        
        print(f"✅ PNG generado exitosamente!")
        print(f"📏 Tamaño: {len(png_bytes)} bytes")
        print(f"💾 Guardado en: {output_file}")
        
    except Exception as e:
        print(f"❌ Error generando PNG: {e}")
        import traceback
        traceback.print_exc()
        return
    
    # Cerrar conexión
    db.close()
    
    print("\n" + "=" * 80)
    print("✅ TEST COMPLETADO")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(test_generar_boletin())
