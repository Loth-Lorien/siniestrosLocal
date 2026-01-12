# Sistema de Bitácora - Diseño Completo (ACTUALIZADO)

## 1. Estructura de Base de Datos

### Tablas Principales:
- **BitacoraAcciones**: Catálogo de acciones (CREAR, MODIFICAR, ELIMINAR, etc.)
- **BitacoraModulos**: Catálogo de módulos (SINIESTRO, SUCURSAL, USUARIO, etc.)
- **Bitacora**: Tabla principal de auditoría
- **BitacoraHistorica**: Archivo de registros antiguos (particionada por año)

### Optimizaciones:
✅ **Sin campo NombreUsuario**: Se obtiene mediante JOIN con tabla Usuarios
✅ **Acciones y Módulos en tablas catálogo**: Más flexible y normalizado
✅ **Particionamiento**: BitacoraHistorica particionada por año
✅ **Archivado automático**: Eventos programados para mover registros antiguos
✅ **Vistas predefinidas**: Para consultas comunes

Ver archivo: `crear_sistema_bitacora.sql` para estructura completa

## 2. Eventos que se Registrarán

### **SINIESTROS**
- ✅ Crear siniestro
- ✅ Modificar siniestro
- ✅ Eliminar siniestro
- ✅ Subir foto de siniestro
- ✅ Generar boletín
- ✅ Exportar listado

### **SUCURSALES**
- ✅ Modificar datos de sucursal
- ✅ Ver detalle de sucursal
- ✅ Agregar agenda de emergencia
- ✅ Modificar agenda
- ✅ Eliminar agenda
- ✅ Agregar personal
- ✅ Modificar personal
- ✅ Eliminar personal
- ✅ Ver ubicación en mapa
- ✅ Exportar listado

### **USUARIOS**
- ✅ Crear usuario
- ✅ Modificar usuario
- ✅ Eliminar usuario
- ✅ Cambiar contraseña
- ✅ Login exitoso
- ✅ Login fallido
- ✅ Logout

### **BOLETINES**
- ✅ Generar boletín
- ✅ Exportar boletín (PDF/PNG)
- ✅ Subir foto para boletín

### **AGENDA DE EMERGENCIA**
- ✅ Crear contacto
- ✅ Modificar contacto
- ✅ Eliminar contacto

### **PERSONAL**
- ✅ Agregar personal
- ✅ Modificar datos de personal
- ✅ Eliminar personal

### **SISTEMA**
- ✅ Cambio de año de consulta
- ✅ Exportación masiva
- ✅ Errores críticos

### ❌ **NO SE REGISTRAN**
- ❌ Ver detalle de siniestro (consulta simple)
- ❌ Consultas de estadísticas generales
- ❌ Consultas de estadísticas por tipo
- ❌ Consultas de estadísticas por zona
- ❌ Visualización de dashboards (solo se registran exportaciones)

## 3. Información Capturada

### Datos Mínimos (Siempre)
- Timestamp (fecha y hora exacta)
- Usuario que ejecuta la acción
- Acción realizada
- Módulo afectado
- Descripción legible

### Datos Opcionales (Según el caso)
- Estado anterior (para modificaciones/eliminaciones)
- Estado nuevo (para creaciones/modificaciones)
- ID del registro afectado
- IP del usuario
- User Agent (navegador/SO)

## 4. Niveles de Detalle

### **NIVEL 1 - Básico** (Siempre registrar)
```json
{
  "accion": "CREAR",
  "modulo": "SINIESTRO",
  "descripcion": "Creó siniestro #123 - Tipo: Asalto",
  "id_registro": "123"
}
```

### **NIVEL 2 - Detallado** (Modificaciones importantes)
```json
{
  "accion": "MODIFICAR",
  "modulo": "SINIESTRO",
  "descripcion": "Modificó siniestro #123",
  "id_registro": "123",
  "cambios": {
    "frustrado": {"anterior": false, "nuevo": true},
    "monto_perdida": {"anterior": 5000, "nuevo": 7500}
  }
}
```

### **NIVEL 3 - Completo** (Eliminaciones, cambios sensibles)
```json
{
  "accion": "ELIMINAR",
  "modulo": "USUARIO",
  "descripcion": "Eliminó usuario 'operador01'",
  "id_registro": "45",
  "datos_completos": {
    "usuario": "operador01",
    "nombre": "Juan Pérez",
    "nivel": "Operador",
    "fecha_creacion": "2025-01-15"
  }
}
```

## 5. Consideraciones de Rendimiento

### Estrategias:
1. **Escritura asíncrona**: No bloquear la respuesta al usuario
2. **Índices**: En fechas, usuarios, módulos y acciones
3. **Particionamiento**: Por fecha (mensual o trimestral)
4. **Archivado**: Mover registros antiguos (>6 meses) a tabla histórica
5. **Limpieza**: Eliminar logs de consultas simples después de 30 días

## 6. Consultas y Reportes

### Vistas útiles:
- Actividad por usuario
- Actividad por módulo
- Timeline de cambios en un registro específico
- Detección de patrones sospechosos
- Reporte de auditoría por rango de fechas

## 7. Privacidad, Seguridad y Control de Acceso

### **Restricciones de Acceso:**
- ✅ **SOLO el Administrador DB** puede acceder a la bitácora completa
- ✅ Los usuarios regulares **NO tienen acceso** al módulo de bitácora
- ✅ El frontend solo mostrará el módulo de bitácora si `user.rol === 'Administrador Db'`
- ✅ El backend valida permisos antes de retornar datos de bitácora

### **Consideraciones de Privacidad:**
- ❌ **NO registrar contraseñas** (ni en DatosAnteriores ni DatosNuevos)
- ✅ Registrar intentos de login fallidos (detección de ataques)
- ✅ Registrar accesos a información sensible
- ✅ Logs de bitácora **NO son modificables** (append-only)
- ✅ Registro automático de eliminaciones mediante triggers

### **Seguridad:**
- ✅ Solo INSERT permitido en tabla Bitacora (no UPDATE ni DELETE manual)
- ✅ Archivado automático a BitacoraHistorica después de 6 meses
- ✅ Limpieza automática de consultas simples después de 30 días
- ✅ Particionamiento de BitacoraHistorica por año para mejor rendimiento

## 8. Implementación Backend

### Middleware de FastAPI:
```python
@app.middleware("http")
async def audit_middleware(request: Request, call_next):
    # Capturar info antes de procesar
    start_time = time.time()
    user_info = extract_user_from_token(request)
    
    # Procesar request
    response = await call_next(request)
    
    # Registrar en bitácora (solo ciertos endpoints)
    if should_audit(request.url.path, request.method):
        await registrar_bitacora(
            usuario=user_info,
            accion=get_accion_from_method(request.method),
            modulo=get_modulo_from_path(request.url.path),
            request=request,
            response=response
        )
    
    return response
```

## 9. Implementación Frontend

### Hook personalizado:
```typescript
const useBitacora = () => {
  const registrar = async (accion, modulo, descripcion, datos = {}) => {
    // Enviar a endpoint de bitácora
    await apiFetch('/bitacora/registrar', {
      method: 'POST',
      body: JSON.stringify({
        accion,
        modulo,
        descripcion,
        ...datos
      })
    });
  };
  
  return { registrar };
};
```

## 10. Visualización para Usuarios

### Dashboard de Bitácora:
- Tabla con filtros (fecha, usuario, módulo, acción)
- Timeline visual de eventos
- Detalles expandibles
- Exportación a Excel/PDF
- Búsqueda full-text en descripciones
