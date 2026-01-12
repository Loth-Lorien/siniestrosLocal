# 🔐 Sistema de Bitácora - Instrucciones de Instalación

## ✅ COMPLETADO: Estructura de Base de Datos

Se ha creado el archivo `crear_sistema_bitacora.sql` con:

### 📋 Tablas Creadas:
1. **BitacoraAcciones** - Catálogo de acciones (CREAR, MODIFICAR, ELIMINAR, etc.)
2. **BitacoraModulos** - Catálogo de módulos (SINIESTRO, SUCURSAL, USUARIO, etc.)
3. **Bitacora** - Tabla principal de auditoría
4. **BitacoraHistorica** - Archivo histórico (particionado por año)

### 🔍 Vistas Creadas:
- `vw_BitacoraCompleta` - Bitácora con nombres legibles
- `vw_BitacoraResumenUsuario` - Resumen de actividad por usuario
- `vw_BitacoraReciente` - Actividad de las últimas 24 horas

### ⚙️ Procedimientos Almacenados:
- `sp_RegistrarBitacora` - Insertar registros en la bitácora
- `sp_ArchivarBitacora` - Mover registros antiguos a histórica
- `sp_LimpiarConsultasAntiguas` - Eliminar consultas viejas

### 🤖 Eventos Programados:
- Archivado automático mensual (registros > 6 meses)
- Limpieza semanal de consultas (> 30 días)

---

## 📝 PASO 1: Ejecutar el Script SQL

### Opción A: MySQL Workbench
1. Abrir MySQL Workbench
2. Conectarse a la base de datos `siniestros_scisp`
3. Abrir el archivo `crear_sistema_bitacora.sql`
4. Ejecutar todo el script (Ctrl + Shift + Enter)
5. Verificar que no haya errores en el output

### Opción B: Línea de Comandos
```bash
mysql -u root -p siniestros_scisp < crear_sistema_bitacora.sql
```

### Verificación:
```sql
-- Verificar que las tablas existen
SHOW TABLES LIKE 'Bitacora%';

-- Verificar datos en catálogos
SELECT * FROM BitacoraAcciones;
SELECT * FROM BitacoraModulos;

-- Verificar vistas
SELECT * FROM vw_BitacoraCompleta LIMIT 5;
```

---

## 🎯 PASO 2: Características Implementadas

### ✅ Optimizaciones según tus requerimientos:
- ❌ **Eliminado campo `NombreUsuario`** de la tabla (se obtiene con JOIN)
- ✅ **Acciones y Módulos en tablas catálogo** (más flexible que ENUM)
- ✅ **Tabla BitacoraHistorica** creada con particionamiento por año
- ✅ **Eventos NO registrados**: Ver detalle de siniestro, consultas de estadísticas
- ✅ **Control de acceso**: Solo Administrador DB puede ver bitácora

### 📊 Estructura de la Tabla Bitacora:
```
Bitacora
├── IdBitacora (PK, AUTO_INCREMENT)
├── FechaHora (DATETIME, automático)
├── IdUsuario (FK → Usuarios)
├── IdAccion (FK → BitacoraAcciones)
├── IdModulo (FK → BitacoraModulos)
├── IdRegistro (VARCHAR, ID del registro afectado)
├── Descripcion (TEXT, descripción legible)
├── DatosAnteriores (JSON, estado previo)
├── DatosNuevos (JSON, estado nuevo)
├── DireccionIP (VARCHAR)
└── UserAgent (TEXT)
```

---

## 🚀 PRÓXIMOS PASOS

### Paso 3: Implementar Backend (Python/FastAPI)
- [ ] Crear funciones helper para registrar en bitácora
- [ ] Agregar registro automático en endpoints críticos
- [ ] Crear endpoints para consultar bitácora (solo Admin DB)
- [ ] Implementar middleware para capturar IP y UserAgent

### Paso 4: Implementar Frontend (React/Next.js)
- [ ] Crear página de bitácora (solo visible para Admin DB)
- [ ] Tabla con filtros (fecha, usuario, módulo, acción)
- [ ] Visualización de detalles (DatosAnteriores vs DatosNuevos)
- [ ] Exportación a Excel/PDF
- [ ] Timeline visual de eventos

### Paso 5: Integración
- [ ] Registrar login/logout
- [ ] Registrar CRUD de siniestros
- [ ] Registrar CRUD de usuarios
- [ ] Registrar generación de boletines
- [ ] Registrar operaciones en sucursales

---

## 📌 Eventos que SE REGISTRAN

### ✅ SINIESTROS
- Crear, Modificar, Eliminar
- Subir foto
- Generar boletín
- Exportar listado

### ✅ SUCURSALES
- Modificar datos
- Ver detalle (solo cuando se abre el modal)
- Operaciones de agenda de emergencia
- Operaciones de personal
- Ver ubicación en mapa
- Exportar listado

### ✅ USUARIOS
- Crear, Modificar, Eliminar
- Cambiar contraseña
- Login exitoso/fallido
- Logout

### ✅ BOLETINES
- Generar boletín
- Exportar (PDF/PNG)

### ❌ NO SE REGISTRAN
- Ver detalle de siniestro (consulta simple)
- Consultas de estadísticas (dashboard, por tipo, por zona)
- Solo se registran EXPORTACIONES de estadísticas

---

## 🔐 Control de Acceso

### Frontend:
```typescript
// Mostrar módulo solo si es Admin DB
if (user.rol === 'Administrador Db') {
  // Mostrar opción "Bitácora" en menú
}
```

### Backend:
```python
@app.get("/bitacora")
async def get_bitacora(user: User = Depends(get_current_user_admin_db)):
    # Solo usuarios con rol "Administrador Db"
    ...
```

---

## 📊 Mantenimiento Automático

### 🗄️ Archivado Automático
- **Frecuencia**: Primer día de cada mes a las 2:00 AM
- **Acción**: Mover registros > 6 meses a `BitacoraHistorica`
- **Manual**: `CALL sp_ArchivarBitacora(6);`

### 🧹 Limpieza de Consultas
- **Frecuencia**: Cada domingo a las 3:00 AM
- **Acción**: Eliminar registros de tipo CONSULTAR > 30 días
- **Manual**: `CALL sp_LimpiarConsultasAntiguas(30);`

---

## 🎓 Ejemplos de Uso

### Registrar acción manualmente:
```sql
CALL sp_RegistrarBitacora(
  1,                    -- IdUsuario
  'CREAR',              -- CodigoAccion
  'SINIESTRO',          -- CodigoModulo
  '123',                -- IdRegistro
  'Creó siniestro #123 - Tipo: Asalto en Sucursal A001',
  NULL,                 -- DatosAnteriores
  '{"tipo": "Asalto", "frustrado": false}', -- DatosNuevos
  '192.168.1.100',      -- DireccionIP
  'Mozilla/5.0...'      -- UserAgent
);
```

### Consultar bitácora:
```sql
-- Últimas 50 acciones
SELECT * FROM vw_BitacoraCompleta LIMIT 50;

-- Actividad de un usuario específico
SELECT * FROM vw_BitacoraCompleta 
WHERE IdUsuario = 1 
ORDER BY FechaHora DESC;

-- Cambios en un siniestro específico
SELECT * FROM vw_BitacoraCompleta 
WHERE IdRegistro = '123' 
  AND CodigoModulo = 'SINIESTRO'
ORDER BY FechaHora ASC;
```

---

## ✨ TODO LISTO

El script SQL está completo y listo para ejecutarse. Una vez ejecutado:

1. ✅ Tablas creadas con índices optimizados
2. ✅ Catálogos poblados con datos iniciales
3. ✅ Vistas listas para consultas
4. ✅ Procedimientos almacenados funcionales
5. ✅ Eventos programados activos
6. ✅ Triggers de auditoría configurados

**Siguiente paso**: Ejecutar el script y continuar con la implementación del backend.
