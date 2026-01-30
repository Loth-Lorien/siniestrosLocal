-- ========================================================================
-- 🔍 SCRIPT DE VALIDACIÓN POST-MIGRACIÓN
-- ========================================================================
-- Fecha: 2026-01-12
-- Propósito: Verificar que las 16 tablas se migraron correctamente a SCISP
-- ========================================================================

USE `scisp`;

-- ========================================================================
-- SECCIÓN 1: VERIFICAR EXISTENCIA DE TABLAS
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '📋 VERIFICANDO EXISTENCIA DE TABLAS' AS `Validación`;
SELECT '=' AS `================================`;

SELECT 
    TABLE_NAME AS `Tabla`,
    TABLE_ROWS AS `Filas Aprox`,
    ROUND((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024, 2) AS `Tamaño MB`,
    CREATE_TIME AS `Fecha Creación`
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'scisp'
  AND TABLE_NAME IN (
    'agendaemergencia',
    'bitacora',
    'bitacoraacciones',
    'bitacorahistorica',
    'bitacoramodulos',
    'boletin',
    'cargo',
    'horariosucursal',
    'implicados',
    'personaloperaciones',
    'personalsucursales',
    'rangoedad',
    'sexo',
    'siniestrosdetalles',
    'tipoperdida',
    'tiposervicioemergencia'
  )
ORDER BY TABLE_NAME;

-- ========================================================================
-- SECCIÓN 2: CONTEO DE REGISTROS POR TABLA
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '📊 CONTEO DE REGISTROS' AS `Validación`;
SELECT '=' AS `================================`;

SELECT 'bitacoraacciones' AS Tabla, COUNT(*) AS Total FROM bitacoraacciones
UNION ALL
SELECT 'bitacoramodulos', COUNT(*) FROM bitacoramodulos
UNION ALL
SELECT 'cargo', COUNT(*) FROM cargo
UNION ALL
SELECT 'rangoedad', COUNT(*) FROM rangoedad
UNION ALL
SELECT 'sexo', COUNT(*) FROM sexo
UNION ALL
SELECT 'tipoperdida', COUNT(*) FROM tipoperdida
UNION ALL
SELECT 'tiposervicioemergencia', COUNT(*) FROM tiposervicioemergencia
UNION ALL
SELECT 'agendaemergencia', COUNT(*) FROM agendaemergencia
UNION ALL
SELECT 'horariosucursal', COUNT(*) FROM horariosucursal
UNION ALL
SELECT 'personaloperaciones', COUNT(*) FROM personaloperaciones
UNION ALL
SELECT 'personalsucursales', COUNT(*) FROM personalsucursales
UNION ALL
SELECT 'bitacorahistorica', COUNT(*) FROM bitacorahistorica
UNION ALL
SELECT 'bitacora', COUNT(*) FROM bitacora
UNION ALL
SELECT 'boletin', COUNT(*) FROM boletin
UNION ALL
SELECT 'implicados', COUNT(*) FROM implicados
UNION ALL
SELECT 'siniestrosdetalles', COUNT(*) FROM siniestrosdetalles;

-- ========================================================================
-- SECCIÓN 3: VERIFICAR CLAVES FORÁNEAS
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '🔗 VERIFICANDO CLAVES FORÁNEAS' AS `Validación`;
SELECT '=' AS `================================`;

SELECT 
    TABLE_NAME AS `Tabla`,
    CONSTRAINT_NAME AS `Constraint`,
    COLUMN_NAME AS `Columna`,
    REFERENCED_TABLE_NAME AS `Tabla Referenciada`,
    REFERENCED_COLUMN_NAME AS `Columna Referenciada`
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'scisp'
  AND TABLE_NAME IN (
    'agendaemergencia',
    'bitacora',
    'boletin',
    'horariosucursal',
    'implicados',
    'personaloperaciones',
    'personalsucursales',
    'siniestrosdetalles'
  )
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- ========================================================================
-- SECCIÓN 4: VERIFICAR VISTAS DEL SISTEMA
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '👁️ VERIFICANDO VISTAS' AS `Validación`;
SELECT '=' AS `================================`;

SELECT 
    TABLE_NAME AS `Vista`,
    VIEW_DEFINITION AS `Definición (Primeros 100 chars)`
FROM information_schema.VIEWS
WHERE TABLE_SCHEMA = 'scisp'
  AND TABLE_NAME IN (
    'vw_bitacoracompleta',
    'vw_bitacorareciente',
    'vw_bitacoraresumenusuario'
  )
ORDER BY TABLE_NAME;

-- ========================================================================
-- SECCIÓN 5: VERIFICAR STORED PROCEDURES
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '⚙️ VERIFICANDO STORED PROCEDURES' AS `Validación`;
SELECT '=' AS `================================`;

SELECT 
    ROUTINE_NAME AS `Procedimiento`,
    ROUTINE_TYPE AS `Tipo`,
    DTD_IDENTIFIER AS `Retorna`,
    CREATED AS `Fecha Creación`
FROM information_schema.ROUTINES
WHERE ROUTINE_SCHEMA = 'scisp'
  AND ROUTINE_NAME IN (
    'sp_RegistrarBitacora',
    'sp_ArchivarBitacora',
    'sp_LimpiarConsultasAntiguas'
  )
ORDER BY ROUTINE_NAME;

-- ========================================================================
-- SECCIÓN 6: VERIFICAR EVENTOS AUTOMÁTICOS
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '⏰ VERIFICANDO EVENTOS' AS `Validación`;
SELECT '=' AS `================================`;

SELECT 
    EVENT_NAME AS `Evento`,
    EVENT_TYPE AS `Tipo`,
    STATUS AS `Estado`,
    INTERVAL_VALUE AS `Intervalo Valor`,
    INTERVAL_FIELD AS `Intervalo Tipo`,
    STARTS AS `Inicio`,
    EVENT_DEFINITION AS `Definición`
FROM information_schema.EVENTS
WHERE EVENT_SCHEMA = 'scisp'
  AND EVENT_NAME IN (
    'evt_ArchivarBitacoraMensual',
    'evt_LimpiarConsultasSemanal'
  )
ORDER BY EVENT_NAME;

-- ========================================================================
-- SECCIÓN 7: PROBAR VISTAS
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '🧪 PROBANDO VISTAS (Muestra)' AS `Validación`;
SELECT '=' AS `================================`;

SELECT '--- Vista: vw_bitacorareciente ---' AS Info;
SELECT * FROM vw_bitacorareciente LIMIT 5;

SELECT '--- Vista: vw_bitacoraresumenusuario ---' AS Info;
SELECT * FROM vw_bitacoraresumenusuario LIMIT 5;

-- ========================================================================
-- SECCIÓN 8: INTEGRIDAD REFERENCIAL
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '🔍 VERIFICANDO INTEGRIDAD REFERENCIAL' AS `Validación`;
SELECT '=' AS `================================`;

-- Verificar que no haya registros huérfanos en bitacora
SELECT 
    'bitacora → bitacoraacciones' AS Relacion,
    COUNT(*) AS `Registros Huérfanos`
FROM bitacora b
LEFT JOIN bitacoraacciones ba ON b.IdAccion = ba.IdAccion
WHERE ba.IdAccion IS NULL;

SELECT 
    'bitacora → bitacoramodulos' AS Relacion,
    COUNT(*) AS `Registros Huérfanos`
FROM bitacora b
LEFT JOIN bitacoramodulos bm ON b.IdModulo = bm.IdModulo
WHERE bm.IdModulo IS NULL;

SELECT 
    'bitacora → usuarios' AS Relacion,
    COUNT(*) AS `Registros Huérfanos`
FROM bitacora b
LEFT JOIN usuarios u ON b.IdUsuario = u.IdUsuarios
WHERE u.IdUsuarios IS NULL;

-- Verificar implicados
SELECT 
    'implicados → sexo' AS Relacion,
    COUNT(*) AS `Registros Huérfanos`
FROM implicados i
LEFT JOIN sexo s ON i.IdSexo = s.idSexo
WHERE s.idSexo IS NULL;

SELECT 
    'implicados → rangoedad' AS Relacion,
    COUNT(*) AS `Registros Huérfanos`
FROM implicados i
LEFT JOIN rangoedad r ON i.IdRangoEdad = r.idRangoEdad
WHERE r.idRangoEdad IS NULL;

-- ========================================================================
-- SECCIÓN 9: RESUMEN FINAL
-- ========================================================================

SELECT '=' AS `================================`;
SELECT '✅ RESUMEN DE VALIDACIÓN' AS `Resultado`;
SELECT '=' AS `================================`;

SELECT 
    'Tablas migradas' AS Item,
    COUNT(*) AS Cantidad
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'scisp'
  AND TABLE_NAME IN (
    'agendaemergencia', 'bitacora', 'bitacoraacciones', 'bitacorahistorica',
    'bitacoramodulos', 'boletin', 'cargo', 'horariosucursal', 'implicados',
    'personaloperaciones', 'personalsucursales', 'rangoedad', 'sexo',
    'siniestrosdetalles', 'tipoperdida', 'tiposervicioemergencia'
  )
UNION ALL
SELECT 
    'Vistas creadas',
    COUNT(*)
FROM information_schema.VIEWS
WHERE TABLE_SCHEMA = 'scisp'
  AND TABLE_NAME IN ('vw_bitacoracompleta', 'vw_bitacorareciente', 'vw_bitacoraresumenusuario')
UNION ALL
SELECT 
    'Stored Procedures',
    COUNT(*)
FROM information_schema.ROUTINES
WHERE ROUTINE_SCHEMA = 'scisp'
  AND ROUTINE_NAME IN ('sp_RegistrarBitacora', 'sp_ArchivarBitacora', 'sp_LimpiarConsultasAntiguas')
UNION ALL
SELECT 
    'Eventos programados',
    COUNT(*)
FROM information_schema.EVENTS
WHERE EVENT_SCHEMA = 'scisp'
  AND EVENT_NAME IN ('evt_ArchivarBitacoraMensual', 'evt_LimpiarConsultasSemanal');

SELECT '✅ Validación completada' AS Estado;
