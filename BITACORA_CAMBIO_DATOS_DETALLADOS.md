# 🔧 CORRECCIÓN: Datos Detallados en Bitácora

**Fecha:** 12 de enero de 2026  
**Problema reportado:** "EN DATOS NUEVOS NO ME ESTA ALMACENANDO LOS CAMBIOS, SOLO ME DICE {"totalPerdidas": 1, "totalImplicados": 1} PERO EN REALIDAD ESO NO FUE LO QUE MODIFIQUE"

---

## 🐛 PROBLEMA IDENTIFICADO

En los endpoints de **crear** y **editar siniestros**, el campo `datos_nuevos` de la bitácora solo guardaba los **totales** de pérdidas e implicados, pero NO guardaba los **datos reales** que se modificaron.

### Ejemplo del problema:
```json
{
  "totalPerdidas": 1,
  "totalImplicados": 1
}
```

❌ **Esto no es útil para auditoría** porque no muestra:
- Qué campos del siniestro se modificaron
- Qué valores tenían esos campos
- Qué pérdidas/implicados se agregaron/modificaron
- Montos, tipos, detalles específicos

---

## ✅ SOLUCIÓN IMPLEMENTADA

### 1. Endpoint: **POST /siniestros** (Crear Siniestro)

**Antes:**
```python
datos_nuevos={
    "idCentro": payload.idCentro,
    "fecha": str(payload.fecha),
    "hora": str(payload.hora),
    "frustrado": payload.frustrado,
    "idTipoCuenta": payload.idTipoCuenta,
    "totalPerdidas": len(payload.perdidas) if payload.perdidas else 1,
    "totalImplicados": len(payload.implicados) if payload.implicados else 1
}
```

**Después:**
```python
datos_creacion = {
    "idSiniestro": s.IdSiniestro,
    "idCentro": payload.idCentro,
    "fecha": str(payload.fecha),
    "hora": str(payload.hora),
    "frustrado": payload.frustrado,
    "idTipoCuenta": payload.idTipoCuenta,
    "detalle": payload.detalle,
    "enlaceGoogleDrive": payload.enlaceGoogleDrive
}

# Pérdidas detalladas
if payload.perdidas:
    datos_creacion["perdidas"] = [
        {
            "idTipoPerdida": p.idTipoPerdida,
            "monto": float(p.monto),
            "recuperado": p.recuperado,
            "detalle": p.detalle
        }
        for p in payload.perdidas
    ]

# Implicados detallados
if payload.implicados:
    datos_creacion["implicados"] = [
        {
            "idSexo": i.idSexo,
            "idRangoEdad": i.idRangoEdad,
            "detalle": i.detalle
        }
        for i in payload.implicados
    ]

# Boletín si existe
if payload.boletin:
    datos_creacion["boletin"] = {
        "texto": payload.boletin.boletin[:100] + "...",
        "rutaFoto": payload.boletin.rutaFoto
    }
```

**Resultado en bitácora:**
```json
{
  "idSiniestro": 123,
  "idCentro": "CENTRO-001",
  "fecha": "2026-01-12",
  "hora": "14:30:00",
  "frustrado": false,
  "idTipoCuenta": 2,
  "detalle": "Descripción del siniestro",
  "perdidas": [
    {
      "idTipoPerdida": 1,
      "monto": 5000.00,
      "recuperado": false,
      "detalle": "Efectivo de caja"
    },
    {
      "idTipoPerdida": 3,
      "monto": 2000.00,
      "recuperado": true,
      "detalle": "Mercancía recuperada"
    }
  ],
  "implicados": [
    {
      "idSexo": 1,
      "idRangoEdad": 2,
      "detalle": "Masculino adulto"
    }
  ],
  "boletin": {
    "texto": "Se observó vehículo sospechoso...",
    "rutaFoto": "Boletin/imagenesSiniestros/123/123.jpg"
  }
}
```

---

### 2. Endpoint: **PUT /siniestros/{id}** (Editar Siniestro)

**Antes:**
```python
datos_nuevos={
    "totalPerdidas": len(s.detalles) if s.detalles else 0,
    "totalImplicados": len(s.implicados) if s.implicados else 0
}
```

**Después:**
```python
datos_modificados = {}

# Capturar SOLO los campos que fueron enviados en el payload
if payload.idCentro is not None:
    datos_modificados["idCentro"] = payload.idCentro
if payload.fecha is not None:
    datos_modificados["fecha"] = str(payload.fecha)
if payload.hora is not None:
    datos_modificados["hora"] = str(payload.hora)
if payload.frustrado is not None:
    datos_modificados["frustrado"] = payload.frustrado
if payload.finalizado is not None:
    datos_modificados["finalizado"] = payload.finalizado
# ... etc para todos los campos

# Pérdidas modificadas (con IDs para tracking)
if payload.perdidas:
    datos_modificados["perdidas_modificadas"] = [
        {
            "idDetalle": p.idDetalle,
            "idTipoPerdida": p.idTipoPerdida,
            "monto": float(p.monto),
            "recuperado": p.recuperado
        }
        for p in payload.perdidas
    ]

# Implicados modificados
if payload.implicados:
    datos_modificados["implicados_modificados"] = [
        {
            "idImplicado": i.idImplicado,
            "idSexo": i.idSexo,
            "idRangoEdad": i.idRangoEdad
        }
        for i in payload.implicados
    ]

# Totales finales (para contexto)
datos_modificados["totales_finales"] = {
    "perdidas": len(s.detalles) if s.detalles else 0,
    "implicados": len(s.implicados) if s.implicados else 0
}
```

**Resultado en bitácora (ejemplo de modificación):**
```json
{
  "frustrado": true,
  "finalizado": true,
  "detalle": "Se agregó información adicional",
  "perdidas_modificadas": [
    {
      "idDetalle": 456,
      "idTipoPerdida": 1,
      "monto": 7500.00,
      "recuperado": false
    }
  ],
  "implicados_modificados": [
    {
      "idImplicado": 789,
      "idSexo": 2,
      "idRangoEdad": 3
    }
  ],
  "totales_finales": {
    "perdidas": 2,
    "implicados": 1
  }
}
```

---

## 🎯 BENEFICIOS DE LA MEJORA

### 1. **Auditoría Completa**
Ahora se puede ver **exactamente** qué cambió:
- Campos específicos modificados
- Valores nuevos de cada campo
- Pérdidas agregadas/modificadas con montos exactos
- Implicados con sus características

### 2. **Trazabilidad**
Cada registro de bitácora tiene suficiente información para:
- Reconstruir el estado del siniestro en ese momento
- Identificar cambios críticos (montos, tipos de siniestro)
- Detectar patrones de modificación

### 3. **Compatibilidad con Datos Anteriores (opcional)**
En el futuro, se puede agregar el campo `datos_anteriores` para comparar:
```python
BitacoraService.registrar(
    ...
    datos_anteriores={
        "frustrado": False,  # Valor anterior
        "monto": 5000.00
    },
    datos_nuevos={
        "frustrado": True,   # Valor nuevo
        "monto": 7500.00
    }
)
```

### 4. **Formato JSON Estructurado**
Los datos en JSON permiten:
- Consultas complejas en MySQL 8.0: `JSON_EXTRACT(DatosNuevos, '$.perdidas[0].monto')`
- Fácil visualización en frontend
- Export a reportes Excel/PDF

---

## 📊 EJEMPLO REAL DE USO

### Consulta SQL para ver detalles:
```sql
-- Ver todos los cambios de un siniestro específico
SELECT 
    FechaHora,
    u.NombreUsuario,
    a.NombreAccion,
    Descripcion,
    JSON_PRETTY(DatosNuevos) as Detalles
FROM Bitacora b
JOIN Usuario u ON b.IdUsuario = u.IdUsuarios
JOIN BitacoraAcciones a ON b.IdAccion = a.IdAccion
WHERE IdRegistro = '123'
ORDER BY FechaHora DESC;

-- Extraer montos de pérdidas del JSON
SELECT 
    IdRegistro,
    FechaHora,
    JSON_EXTRACT(DatosNuevos, '$.perdidas[0].monto') as PrimerMonto,
    JSON_LENGTH(DatosNuevos, '$.perdidas') as CantidadPerdidas
FROM Bitacora
WHERE IdAccion = 1  -- CREAR
  AND IdModulo = 1  -- SINIESTRO
ORDER BY FechaHora DESC
LIMIT 10;
```

### Respuesta API (endpoint /bitacora/registros):
```json
{
  "estatus": true,
  "registros": [
    {
      "idBitacora": 15,
      "fechaHora": "2026-01-12T14:35:22",
      "usuario": "admin",
      "accion": "MODIFICAR",
      "modulo": "SINIESTRO",
      "descripcion": "Modificó siniestro #123",
      "datosNuevos": {
        "frustrado": true,
        "finalizado": true,
        "perdidas_modificadas": [
          {
            "idDetalle": 456,
            "idTipoPerdida": 1,
            "monto": 7500.0,
            "recuperado": false
          }
        ],
        "totales_finales": {
          "perdidas": 2,
          "implicados": 1
        }
      },
      "ip": "192.168.1.100",
      "userAgent": "Mozilla/5.0..."
    }
  ]
}
```

---

## ✅ VALIDACIÓN

### Pasos para verificar:
1. **Crear un siniestro** con pérdidas e implicados
2. **Consultar la bitácora:**
   ```sql
   SELECT JSON_PRETTY(DatosNuevos) 
   FROM Bitacora 
   WHERE IdAccion = 1 
   ORDER BY IdBitacora DESC 
   LIMIT 1;
   ```
3. **Verificar** que aparezcan todos los campos detallados

4. **Modificar el siniestro** (cambiar monto, agregar pérdida, etc.)
5. **Consultar nuevamente:**
   ```sql
   SELECT JSON_PRETTY(DatosNuevos) 
   FROM Bitacora 
   WHERE IdAccion = 2 
   ORDER BY IdBitacora DESC 
   LIMIT 1;
   ```
6. **Verificar** que solo aparezcan los campos modificados

---

## 🚀 PRÓXIMAS MEJORAS POSIBLES

### 1. Agregar `datos_anteriores` en MODIFICAR
Capturar el estado anterior del siniestro antes de modificar:
```python
# Capturar estado anterior
datos_anteriores = {
    "frustrado": s.Frustrado,
    "finalizado": s.Finalizado,
    # ... otros campos
}

# Después del commit
BitacoraService.registrar(
    ...
    datos_anteriores=datos_anteriores,
    datos_nuevos=datos_nuevos
)
```

### 2. Frontend: Vista de Comparación
Mostrar lado a lado:
```
┌──────────────────┬──────────────────┐
│  ANTES           │  DESPUÉS         │
├──────────────────┼──────────────────┤
│ Frustrado: No    │ Frustrado: Sí    │
│ Monto: $5,000    │ Monto: $7,500    │
│ Finalizado: No   │ Finalizado: Sí   │
└──────────────────┴──────────────────┘
```

### 3. Alertas por Cambios Críticos
Email/notificación cuando:
- Monto cambia más del 50%
- Se marca como finalizado
- Se elimina un siniestro

---

## 📝 CHECKLIST DE VERIFICACIÓN

- [x] Endpoint CREAR captura todos los datos del siniestro
- [x] Endpoint MODIFICAR captura solo campos modificados
- [x] Pérdidas e implicados se guardan detalladamente
- [x] Formato JSON bien estructurado
- [x] Compatibilidad con estructura anterior (payload legacy)
- [x] Sin errores de compilación
- [ ] Probado en frontend (PENDIENTE)
- [ ] Verificado con casos de prueba reales (PENDIENTE)

---

## 🎉 RESULTADO

**PROBLEMA RESUELTO:** Ahora la bitácora guarda **TODOS los detalles** de las operaciones, no solo totales. Los administradores pueden ver exactamente qué cambió en cada modificación.

---

**Última actualización:** 12/01/2026 15:30
