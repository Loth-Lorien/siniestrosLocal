# ✅ BITÁCORA - GUÍA DE VERIFICACIÓN

**Fecha:** 12 de enero de 2026  
**Propósito:** Verificar que el sistema de bitácora funciona correctamente

---

## 🔍 PASOS DE VERIFICACIÓN

### 1️⃣ VERIFICAR BASE DE DATOS

#### Tablas Principales
```sql
-- Verificar que existen las 4 tablas
SHOW TABLES LIKE 'Bitacora%';

-- Resultado esperado:
-- BitacoraAcciones
-- BitacoraModulos  
-- Bitacora
-- BitacoraHistorica
```

#### Datos de Catálogo
```sql
-- Verificar 8 acciones
SELECT * FROM BitacoraAcciones ORDER BY IdAccion;

-- Verificar 8 módulos
SELECT * FROM BitacoraModulos ORDER BY IdModulo;
```

#### Vistas
```sql
-- Verificar vistas
SHOW FULL TABLES WHERE Table_type = 'VIEW';

-- Resultado esperado:
-- vw_BitacoraCompleta
-- vw_BitacoraResumenUsuario
-- vw_BitacoraReciente
```

---

### 2️⃣ VERIFICAR BACKEND

#### Servidor Corriendo
```powershell
# Verificar que el backend está corriendo
curl http://localhost:8000/docs -UseBasicParsing | Select-Object -First 1

# Debe responder con StatusCode 200
```

#### Endpoints de Bitácora
```bash
# Obtener token (reemplazar con credenciales reales)
POST http://localhost:8000/auth/login
{
  "username": "admin",
  "password": "tu_password"
}

# Usar token para acceder a bitácora (solo Admin DB)
GET http://localhost:8000/bitacora/acciones
Authorization: Bearer {token}

# Debe retornar lista de 8 acciones
```

---

### 3️⃣ PRUEBA FUNCIONAL COMPLETA

#### Paso A: LOGIN (debe registrarse automáticamente)

```bash
POST http://localhost:8000/auth/login
{
  "username": "admin",
  "password": "tu_password"
}
```

**Verificar en BD:**
```sql
SELECT * FROM Bitacora 
WHERE IdAccion = 5  -- LOGIN
ORDER BY IdBitacora DESC 
LIMIT 1;
```

**Resultado esperado:**
- ✅ 1 registro con acción LOGIN
- ✅ IdUsuario correcto
- ✅ DireccionIP capturada (ej: 127.0.0.1)
- ✅ UserAgent capturado
- ✅ Descripcion: "Inicio de sesión exitoso: admin"

---

#### Paso B: CREAR SINIESTRO

```bash
POST http://localhost:8000/siniestros
Authorization: Bearer {token}
{
  "idCentro": "CENTRO-001",
  "fecha": "2026-01-12",
  "hora": "14:30:00",
  "frustrado": false,
  "idTipoCuenta": 1,
  "idTipoPerdida": 1,
  "monto": 5000,
  "recuperado": false,
  "detalleSiniestro": "Prueba de bitácora",
  "idsexoImplicado": 1,
  "idRangoEdad": 2,
  "detalleImplicado": "Masculino adulto"
}
```

**Verificar en BD:**
```sql
SELECT 
    IdBitacora,
    FechaHora,
    Descripcion,
    JSON_PRETTY(DatosNuevos) AS Datos
FROM Bitacora 
WHERE IdAccion = 1  -- CREAR
  AND IdModulo = 1  -- SINIESTRO
ORDER BY IdBitacora DESC 
LIMIT 1;
```

**Resultado esperado:**
- ✅ 1 registro con acción CREAR
- ✅ DatosNuevos contiene:
  - idCentro: "CENTRO-001"
  - fecha: "2026-01-12"
  - monto: 5000
  - frustrado: false
  - perdidas con detalles completos
  - implicados con detalles completos
- ✅ IdRegistro contiene el ID del siniestro creado
- ✅ Descripcion descriptiva

---

#### Paso C: MODIFICAR SINIESTRO

Usa el ID del siniestro creado en el paso anterior.

```bash
PUT http://localhost:8000/siniestros/{id}
Authorization: Bearer {token}
{
  "frustrado": true,
  "finalizado": true,
  "monto": 7500
}
```

**Verificar en BD:**
```sql
SELECT 
    IdBitacora,
    FechaHora,
    Descripcion,
    JSON_PRETTY(DatosAnteriores) AS Antes,
    JSON_PRETTY(DatosNuevos) AS Despues
FROM Bitacora 
WHERE IdAccion = 2  -- MODIFICAR
  AND IdModulo = 1  -- SINIESTRO
ORDER BY IdBitacora DESC 
LIMIT 1;
```

**Resultado esperado:**
- ✅ 1 registro con acción MODIFICAR
- ✅ **DatosAnteriores** contiene:
  - frustrado: false
  - finalizado: false
  - perdidas_anteriores con monto: 5000
- ✅ **DatosNuevos** contiene:
  - frustrado: true
  - finalizado: true
  - monto: 7500 (o en perdidas_modificadas)
- ✅ Comparación clara de antes vs después

---

#### Paso D: ELIMINAR SINIESTRO

```bash
DELETE http://localhost:8000/siniestros/{id}
Authorization: Bearer {token}
```

**Verificar en BD:**
```sql
SELECT 
    IdBitacora,
    FechaHora,
    Descripcion
FROM Bitacora 
WHERE IdAccion = 3  -- ELIMINAR
  AND IdModulo = 1  -- SINIESTRO
ORDER BY IdBitacora DESC 
LIMIT 1;
```

**Resultado esperado:**
- ✅ 1 registro con acción ELIMINAR
- ✅ Descripcion indica ID eliminado y totales
- ✅ IdRegistro contiene el ID del siniestro eliminado

---

#### Paso E: GENERAR BOLETÍN

```bash
GET http://localhost:8000/boletines/{id}/generar
Authorization: Bearer {token}
```

**Verificar en BD:**
```sql
SELECT 
    IdBitacora,
    FechaHora,
    Descripcion
FROM Bitacora 
WHERE IdAccion = 7  -- GENERAR
  AND IdModulo = 4  -- BOLETIN
ORDER BY IdBitacora DESC 
LIMIT 1;
```

**Resultado esperado:**
- ✅ 1 registro con acción GENERAR
- ✅ Descripcion menciona generación de PNG

---

### 4️⃣ VERIFICAR CONSULTAS API

#### Listar Registros Recientes
```bash
GET http://localhost:8000/bitacora/registros?limit=10
Authorization: Bearer {token}
```

**Verificar respuesta:**
```json
{
  "estatus": true,
  "total": 10,
  "registros": [
    {
      "idBitacora": 123,
      "fechaHora": "2026-01-12T14:30:22",
      "nombreUsuario": "admin",
      "nombreAccion": "CREAR",
      "nombreModulo": "SINIESTRO",
      "descripcion": "...",
      "datosNuevos": {...},
      "ip": "127.0.0.1"
    }
  ]
}
```

#### Resumen por Usuarios
```bash
GET http://localhost:8000/bitacora/resumen-usuarios
Authorization: Bearer {token}
```

**Verificar respuesta:**
```json
{
  "estatus": true,
  "resumen": [
    {
      "idUsuario": 1,
      "nombreUsuario": "admin",
      "totalAcciones": 15,
      "ultimaActividad": "2026-01-12T15:30:00"
    }
  ]
}
```

#### Actividad Reciente (24 horas)
```bash
GET http://localhost:8000/bitacora/actividad-reciente?horas=24
Authorization: Bearer {token}
```

---

### 5️⃣ VERIFICAR SEGURIDAD

#### Usuario Normal NO debe acceder
Intenta acceder con un usuario que NO sea "Administrador Db":

```bash
GET http://localhost:8000/bitacora/registros
Authorization: Bearer {token_usuario_normal}
```

**Resultado esperado:**
```json
{
  "detail": "Solo el Administrador Db puede acceder a este recurso"
}
```
**Status Code:** 403 Forbidden

#### Solo Admin DB debe acceder
```bash
GET http://localhost:8000/bitacora/registros
Authorization: Bearer {token_admin_db}
```

**Resultado esperado:**
- ✅ Status Code: 200 OK
- ✅ Lista de registros

---

### 6️⃣ VERIFICAR PERFORMANCE

#### Consulta Rápida con Índices
```sql
EXPLAIN SELECT * FROM Bitacora 
WHERE IdUsuario = 1 
  AND FechaHora >= '2026-01-01'
ORDER BY FechaHora DESC
LIMIT 10;
```

**Verificar:**
- ✅ Usa índice `idx_usuario` o `idx_fecha`
- ✅ type: ref o range (NO full table scan)
- ✅ rows: < 1000

#### Overhead de Registro
El registro de bitácora debe ser rápido (< 10ms) y no debe afectar la operación principal.

---

### 7️⃣ VERIFICAR AUTOMATIZACIÓN

#### Eventos MySQL Activos
```sql
SHOW EVENTS WHERE Db = 'siniestros_scisp';
```

**Resultado esperado:**
- ✅ evt_ArchivarBitacoraMensual (ENABLED)
- ✅ evt_LimpiarConsultasSemanal (ENABLED)

#### Stored Procedures
```sql
SHOW PROCEDURE STATUS WHERE Db = 'siniestros_scisp';
```

**Resultado esperado:**
- ✅ sp_RegistrarBitacora
- ✅ sp_ArchivarBitacora
- ✅ sp_LimpiarConsultasAntiguas

---

## ✅ CHECKLIST DE VERIFICACIÓN

### Base de Datos
- [ ] 4 tablas existen (BitacoraAcciones, BitacoraModulos, Bitacora, BitacoraHistorica)
- [ ] 8 acciones en catálogo
- [ ] 8 módulos en catálogo
- [ ] 3 vistas funcionando
- [ ] 3 stored procedures instalados
- [ ] 2 eventos activos
- [ ] Índices creados correctamente

### Backend
- [ ] Servidor corriendo en puerto 8000
- [ ] Endpoint /docs accesible
- [ ] Endpoints /bitacora/* responden
- [ ] Sin errores en consola/logs

### Funcionalidad
- [ ] LOGIN registra correctamente
- [ ] CREAR siniestro registra con datos completos
- [ ] MODIFICAR registra con DatosAnteriores y DatosNuevos
- [ ] ELIMINAR registra correctamente
- [ ] GENERAR boletín registra
- [ ] Todas las operaciones capturan IP y UserAgent

### Seguridad
- [ ] Solo Admin DB puede acceder a /bitacora/*
- [ ] Usuarios normales reciben 403 Forbidden
- [ ] Tokens JWT funcionando correctamente

### Performance
- [ ] Consultas usan índices
- [ ] Overhead de registro < 10ms
- [ ] Vistas responden en < 200ms

### Datos
- [ ] JSON bien formado en DatosAnteriores
- [ ] JSON bien formado en DatosNuevos
- [ ] Descripciones descriptivas y legibles
- [ ] IdRegistro poblado correctamente
- [ ] Timestamps precisos

---

## 🐛 SOLUCIÓN DE PROBLEMAS

### Problema: "EN DATOS ANTERIORES ME SALE NULL"
**Solución:** ✅ YA RESUELTO - Se implementó captura de estado anterior antes de modificar

### Problema: "Solo me dice totalPerdidas y totalImplicados"
**Solución:** ✅ YA RESUELTO - Se capturan todos los campos detallados en JSON

### Problema: "No puedo acceder a /bitacora/*"
**Solución:** Verifica que el usuario tenga rol "Administrador Db" exactamente con esa capitalización

### Problema: "Los eventos no están corriendo"
**Solución:**
```sql
SET GLOBAL event_scheduler = ON;
SHOW VARIABLES LIKE 'event_scheduler';
```

### Problema: "Muchos registros ralentizan consultas"
**Solución:** Ejecutar manualmente el archivado:
```sql
CALL sp_ArchivarBitacora();
```

---

## 📊 CONSULTAS DE DIAGNÓSTICO

### Total de Registros por Día
```sql
SELECT 
    DATE(FechaHora) AS Fecha,
    COUNT(*) AS Total
FROM Bitacora
GROUP BY DATE(FechaHora)
ORDER BY Fecha DESC
LIMIT 7;
```

### Acciones Más Frecuentes
```sql
SELECT 
    a.NombreAccion,
    COUNT(*) AS Total,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM Bitacora), 2) AS Porcentaje
FROM Bitacora b
JOIN BitacoraAcciones a ON b.IdAccion = a.IdAccion
GROUP BY a.NombreAccion
ORDER BY Total DESC;
```

### Usuarios Más Activos
```sql
SELECT 
    u.NombreUsuario,
    COUNT(*) AS TotalAcciones,
    MAX(b.FechaHora) AS UltimaActividad
FROM Bitacora b
JOIN Usuario u ON b.IdUsuario = u.IdUsuarios
GROUP BY u.NombreUsuario
ORDER BY TotalAcciones DESC
LIMIT 10;
```

### Tamaño de la Tabla
```sql
SELECT 
    table_name AS 'Tabla',
    ROUND(((data_length + index_length) / 1024 / 1024), 2) AS 'Tamaño (MB)',
    table_rows AS 'Filas'
FROM information_schema.TABLES
WHERE table_schema = 'siniestros_scisp'
  AND table_name LIKE 'Bitacora%'
ORDER BY (data_length + index_length) DESC;
```

---

## 🎯 RESULTADO ESPERADO

Después de completar todos los pasos, deberías tener:

✅ **Base de datos funcional** con todas las tablas, vistas y automatización  
✅ **Backend registrando** todas las operaciones CRUD  
✅ **API respondiendo** con datos completos de bitácora  
✅ **Seguridad funcionando** (solo Admin DB accede)  
✅ **Performance óptimo** (consultas rápidas con índices)  
✅ **Datos completos** (antes/después en modificaciones)  

**¡Sistema 100% operativo! 🎉**

---

**Última actualización:** 12/01/2026 16:30
