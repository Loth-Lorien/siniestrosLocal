# 🔄 IMPLEMENTACIÓN: Datos Anteriores en Bitácora

**Fecha:** 12 de enero de 2026  
**Problema reportado:** "EN DATOS ANTERIORES ME SALE NULL"

---

## 🎯 OBJETIVO

Implementar la captura del **estado completo ANTES de modificar** un siniestro, para permitir auditoría completa con comparación "antes vs después".

---

## 📊 QUÉ SE CAPTURA AHORA

### Endpoint: **PUT /siniestros/{id}** (Editar Siniestro)

Cuando se modifica un siniestro, ahora la bitácora guarda:

### 1. **DatosAnteriores** (Estado completo ANTES de modificar)
```json
{
  "idCentro": "CENTRO-001",
  "fecha": "2026-01-12",
  "hora": "14:30:00",
  "idTipoCuenta": 2,
  "frustrado": false,
  "finalizado": false,
  "contemplar": 0,
  "detalle": "Descripción original",
  "enlaceGoogleDrive": null,
  "perdidas_anteriores": [
    {
      "idDetalle": 456,
      "idTipoPerdida": 1,
      "monto": 5000.00,
      "recuperado": false,
      "detalle": "Efectivo de caja"
    }
  ],
  "implicados_anteriores": [
    {
      "idImplicado": 789,
      "idSexo": 1,
      "idRangoEdad": 2,
      "detalle": "Masculino adulto"
    }
  ],
  "totales_anteriores": {
    "perdidas": 1,
    "implicados": 1
  }
}
```

### 2. **DatosNuevos** (Solo los campos que se modificaron)
```json
{
  "frustrado": true,
  "finalizado": true,
  "detalle": "Descripción actualizada con más información",
  "perdidas_modificadas": [
    {
      "idDetalle": 456,
      "idTipoPerdida": 1,
      "monto": 7500.00,
      "recuperado": false
    }
  ],
  "totales_finales": {
    "perdidas": 1,
    "implicados": 1
  }
}
```

---

## 🔍 COMPARACIÓN LADO A LADO

Con esta implementación, puedes ver claramente qué cambió:

| Campo | ANTES | DESPUÉS |
|-------|-------|---------|
| **frustrado** | false | **true** ✅ |
| **finalizado** | false | **true** ✅ |
| **detalle** | "Descripción original" | "Descripción actualizada..." ✅ |
| **perdidas[0].monto** | $5,000.00 | **$7,500.00** ✅ |
| idCentro | "CENTRO-001" | (sin cambios) |
| fecha | "2026-01-12" | (sin cambios) |

---

## 💻 IMPLEMENTACIÓN TÉCNICA

### Ubicación en el Código

**Archivo:** `main.py`  
**Endpoint:** `PUT /siniestros/{idSiniestro}`  
**Líneas:** ~2017-2065

### 1. Captura del Estado Anterior (al inicio del endpoint)

```python
# ============================================================
# CAPTURAR ESTADO ANTERIOR PARA BITÁCORA (antes de modificar)
# ============================================================
datos_anteriores = {
    "idCentro": s.IdCentro,
    "fecha": str(s.Fecha) if s.Fecha else None,
    "hora": str(s.Hora) if s.Hora else None,
    "idTipoCuenta": s.IdTipoCuenta,
    "frustrado": s.Frustrado,
    "finalizado": s.Finalizado,
    "contemplar": s.Contemplar,
    "detalle": s.Detalle,
    "enlaceGoogleDrive": s.EnlaceGoogleDrive,
    "perdidas_anteriores": [
        {
            "idDetalle": d.idSiniestrosDetelles,
            "idTipoPerdida": d.IdTipoPerdida,
            "monto": float(d.Monto) if d.Monto else 0,
            "recuperado": bool(d.Recuperado),
            "detalle": d.Detalles
        }
        for d in (s.detalles or [])
    ],
    "implicados_anteriores": [
        {
            "idImplicado": i.idImplicados,
            "idSexo": i.IdSexo,
            "idRangoEdad": i.IdRangoEdad,
            "detalle": i.Detalle
        }
        for i in (s.implicados or [])
    ],
    "totales_anteriores": {
        "perdidas": len(s.detalles) if s.detalles else 0,
        "implicados": len(s.implicados) if s.implicados else 0
    }
}
```

### 2. Registro en Bitácora (después del commit)

```python
BitacoraService.registrar(
    db=db,
    id_usuario=user.IdUsuarios,
    codigo_accion=BitacoraService.MODIFICAR,
    codigo_modulo=BitacoraService.SINIESTRO,
    descripcion=f"Modificó siniestro #{idSiniestro}",
    id_registro=str(idSiniestro),
    datos_anteriores=datos_anteriores,  # ✅ Estado antes de modificar
    datos_nuevos=datos_modificados      # ✅ Campos que se modificaron
)
```

---

## 🗄️ ESTRUCTURA EN BASE DE DATOS

### Tabla Bitacora

```sql
CREATE TABLE Bitacora (
    IdBitacora INT PRIMARY KEY AUTO_INCREMENT,
    FechaHora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    IdUsuario INT NOT NULL,
    IdAccion INT NOT NULL,
    IdModulo INT NOT NULL,
    IdRegistro VARCHAR(100),
    Descripcion TEXT NOT NULL,
    DatosAnteriores JSON,    -- ✅ Estado ANTES
    DatosNuevos JSON,        -- ✅ Estado DESPUÉS
    DireccionIP VARCHAR(45),
    UserAgent VARCHAR(500),
    INDEX idx_fecha (FechaHora),
    INDEX idx_usuario (IdUsuario)
);
```

### Ejemplo de Registro Real

```sql
INSERT INTO Bitacora (
    IdUsuario, IdAccion, IdModulo, IdRegistro, 
    Descripcion, DatosAnteriores, DatosNuevos
) VALUES (
    1, 2, 1, '123',
    'Modificó siniestro #123',
    '{"frustrado": false, "monto": 5000, ...}',  -- ANTES
    '{"frustrado": true, "monto": 7500, ...}'    -- DESPUÉS
);
```

---

## 🔎 CONSULTAS SQL ÚTILES

### 1. Ver Cambios de un Siniestro Específico

```sql
SELECT 
    FechaHora,
    u.NombreUsuario AS Usuario,
    a.NombreAccion AS Accion,
    Descripcion,
    JSON_PRETTY(DatosAnteriores) AS 'Estado Anterior',
    JSON_PRETTY(DatosNuevos) AS 'Estado Nuevo',
    DireccionIP
FROM Bitacora b
JOIN Usuario u ON b.IdUsuario = u.IdUsuarios
JOIN BitacoraAcciones a ON b.IdAccion = a.IdAccion
WHERE IdRegistro = '123'
  AND IdAccion = 2  -- MODIFICAR
ORDER BY FechaHora DESC;
```

### 2. Comparar Monto Antes vs Después

```sql
SELECT 
    IdRegistro,
    FechaHora,
    JSON_EXTRACT(DatosAnteriores, '$.perdidas_anteriores[0].monto') AS MontoAnterior,
    JSON_EXTRACT(DatosNuevos, '$.perdidas_modificadas[0].monto') AS MontoNuevo,
    (JSON_EXTRACT(DatosNuevos, '$.perdidas_modificadas[0].monto') - 
     JSON_EXTRACT(DatosAnteriores, '$.perdidas_anteriores[0].monto')) AS Diferencia
FROM Bitacora
WHERE IdModulo = 1  -- SINIESTRO
  AND IdAccion = 2  -- MODIFICAR
  AND DatosAnteriores IS NOT NULL
ORDER BY FechaHora DESC
LIMIT 10;
```

### 3. Detectar Cambios en Frustrado

```sql
SELECT 
    IdRegistro,
    FechaHora,
    u.NombreUsuario,
    JSON_EXTRACT(DatosAnteriores, '$.frustrado') AS FrustradoAntes,
    JSON_EXTRACT(DatosNuevos, '$.frustrado') AS FrustradoDespues
FROM Bitacora b
JOIN Usuario u ON b.IdUsuario = u.IdUsuarios
WHERE IdAccion = 2  -- MODIFICAR
  AND JSON_EXTRACT(DatosAnteriores, '$.frustrado') != JSON_EXTRACT(DatosNuevos, '$.frustrado')
ORDER BY FechaHora DESC;
```

### 4. Auditoría Completa con Diff

```sql
-- Vista con diferencias calculadas
CREATE OR REPLACE VIEW vw_BitacoraCambios AS
SELECT 
    b.IdBitacora,
    b.FechaHora,
    u.NombreUsuario,
    b.IdRegistro,
    b.Descripcion,
    
    -- Extraer campos clave
    JSON_EXTRACT(b.DatosAnteriores, '$.frustrado') AS FrustradoAntes,
    JSON_EXTRACT(b.DatosNuevos, '$.frustrado') AS FrustradoDespues,
    
    JSON_EXTRACT(b.DatosAnteriores, '$.finalizado') AS FinalizadoAntes,
    JSON_EXTRACT(b.DatosNuevos, '$.finalizado') AS FinalizadoDespues,
    
    JSON_EXTRACT(b.DatosAnteriores, '$.perdidas_anteriores[0].monto') AS MontoAntes,
    JSON_EXTRACT(b.DatosNuevos, '$.perdidas_modificadas[0].monto') AS MontoDespues,
    
    b.DatosAnteriores,
    b.DatosNuevos
FROM Bitacora b
JOIN Usuario u ON b.IdUsuario = u.IdUsuarios
WHERE b.IdAccion = 2  -- MODIFICAR
  AND b.DatosAnteriores IS NOT NULL;

-- Usar la vista
SELECT * FROM vw_BitacoraCambios 
WHERE IdRegistro = '123'
ORDER BY FechaHora DESC;
```

---

## 🎨 VISUALIZACIÓN EN FRONTEND (Propuesta)

### Componente de Comparación

```tsx
// Componente React ejemplo
function CambiosBitacora({ registro }) {
  const anterior = JSON.parse(registro.datosAnteriores);
  const nuevo = JSON.parse(registro.datosNuevos);
  
  return (
    <div className="cambios-container">
      <div className="antes">
        <h3>ANTES</h3>
        <ul>
          <li>Frustrado: {anterior.frustrado ? 'Sí' : 'No'}</li>
          <li>Finalizado: {anterior.finalizado ? 'Sí' : 'No'}</li>
          <li>Monto: ${anterior.perdidas_anteriores[0]?.monto}</li>
        </ul>
      </div>
      
      <div className="flecha">→</div>
      
      <div className="despues">
        <h3>DESPUÉS</h3>
        <ul>
          <li className={nuevo.frustrado !== anterior.frustrado ? 'cambio' : ''}>
            Frustrado: {nuevo.frustrado ? 'Sí' : 'No'}
          </li>
          <li className={nuevo.finalizado !== anterior.finalizado ? 'cambio' : ''}>
            Finalizado: {nuevo.finalizado ? 'Sí' : 'No'}
          </li>
          <li className={nuevo.perdidas_modificadas[0]?.monto !== anterior.perdidas_anteriores[0]?.monto ? 'cambio' : ''}>
            Monto: ${nuevo.perdidas_modificadas[0]?.monto}
          </li>
        </ul>
      </div>
    </div>
  );
}
```

### Tabla con Resaltado de Cambios

```
┌──────────────────────┬──────────────────────┬──────────────┐
│ Campo                │ Valor Anterior       │ Valor Nuevo  │
├──────────────────────┼──────────────────────┼──────────────┤
│ Frustrado            │ No                   │ Sí ⚠️         │
│ Finalizado           │ No                   │ Sí ⚠️         │
│ Monto Pérdida        │ $5,000.00            │ $7,500.00 ⚠️  │
│ Detalle              │ "Descripción corta"  │ "Desc..." ⚠️  │
│ Centro               │ CENTRO-001           │ (sin cambio) │
│ Fecha                │ 2026-01-12           │ (sin cambio) │
└──────────────────────┴──────────────────────┴──────────────┘

⚠️ = Campo modificado
```

---

## 📊 CASOS DE USO

### 1. **Auditoría de Cambios Sospechosos**

**Escenario:** Un usuario cambió el monto de una pérdida de $5,000 a $50,000

**Consulta:**
```sql
SELECT * FROM vw_BitacoraCompleta
WHERE JSON_EXTRACT(DatosNuevos, '$.perdidas_modificadas[0].monto') > 
      JSON_EXTRACT(DatosAnteriores, '$.perdidas_anteriores[0].monto') * 5
ORDER BY FechaHora DESC;
```

### 2. **Seguimiento de Finalización**

**Escenario:** Ver qué siniestros fueron marcados como finalizados hoy

**Consulta:**
```sql
SELECT 
    IdRegistro,
    FechaHora,
    NombreUsuario,
    JSON_EXTRACT(DatosAnteriores, '$.finalizado') AS Antes,
    JSON_EXTRACT(DatosNuevos, '$.finalizado') AS Despues
FROM vw_BitacoraCompleta
WHERE DATE(FechaHora) = CURDATE()
  AND JSON_EXTRACT(DatosAnteriores, '$.finalizado') = false
  AND JSON_EXTRACT(DatosNuevos, '$.finalizado') = true;
```

### 3. **Reportes de Actividad**

**Escenario:** Generar reporte de todos los cambios de un usuario en un mes

```sql
SELECT 
    DATE(FechaHora) AS Fecha,
    COUNT(*) AS TotalCambios,
    GROUP_CONCAT(DISTINCT IdRegistro) AS SiniestrosModificados
FROM Bitacora
WHERE IdUsuario = 1
  AND YEAR(FechaHora) = 2026
  AND MONTH(FechaHora) = 1
  AND IdAccion = 2  -- MODIFICAR
GROUP BY DATE(FechaHora)
ORDER BY Fecha DESC;
```

---

## ✅ BENEFICIOS

### 1. **Auditoría Completa**
- ✅ Ver estado exacto antes y después
- ✅ Identificar qué campos cambiaron
- ✅ Detectar cambios no autorizados

### 2. **Trazabilidad Total**
- ✅ Reconstruir historial completo de un siniestro
- ✅ Ver evolución de montos, estados, etc.
- ✅ Cumplir con requisitos de compliance

### 3. **Análisis de Patrones**
- ✅ Detectar usuarios que modifican mucho
- ✅ Identificar campos que más se cambian
- ✅ Alertas automáticas en cambios críticos

### 4. **Recuperación de Datos**
- ✅ Revertir cambios si es necesario
- ✅ Ver qué se perdió en una modificación
- ✅ Restaurar valores anteriores

---

## 🧪 TESTING

### Prueba Manual

1. **Crear un siniestro**
   - Monto: $5,000
   - Frustrado: No
   - Finalizado: No

2. **Modificar el siniestro**
   - Cambiar monto a $7,500
   - Cambiar frustrado a Sí
   - Cambiar finalizado a Sí

3. **Verificar en bitácora:**
   ```sql
   SELECT 
       JSON_PRETTY(DatosAnteriores) AS Antes,
       JSON_PRETTY(DatosNuevos) AS Despues
   FROM Bitacora
   WHERE IdAccion = 2
   ORDER BY IdBitacora DESC
   LIMIT 1;
   ```

4. **Resultado esperado:**
   - `DatosAnteriores` debe mostrar monto: 5000, frustrado: false
   - `DatosNuevos` debe mostrar monto: 7500, frustrado: true

---

## 📝 CHECKLIST

- [x] Captura de estado anterior antes de modificar
- [x] Guardado de datos anteriores en campo JSON
- [x] Guardado de datos nuevos (solo campos modificados)
- [x] Sin errores de compilación
- [x] Documentación completa
- [ ] Probado con casos reales (PENDIENTE)
- [ ] Frontend con vista de comparación (PENDIENTE)

---

## 🎉 RESULTADO

**PROBLEMA RESUELTO:** Ahora cuando modificas un siniestro, la bitácora guarda:
- ✅ **DatosAnteriores**: Estado COMPLETO antes de modificar (con todas las pérdidas, implicados, etc.)
- ✅ **DatosNuevos**: Solo los campos que se modificaron

Esto permite una auditoría completa con comparación "antes vs después".

---

**Última actualización:** 12/01/2026 16:00
