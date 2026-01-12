-- =====================================================
-- SISTEMA DE BITÁCORA - AUDITORÍA COMPLETA
-- Base de datos: siniestros_scisp
-- Fecha: 2026-01-12
-- =====================================================

USE siniestros_scisp;

-- =====================================================
-- ELIMINAR TABLAS EN ORDEN CORRECTO (DE DEPENDIENTES A INDEPENDIENTES)
-- =====================================================
DROP TABLE IF EXISTS `BitacoraHistorica`;
DROP TABLE IF EXISTS `Bitacora`;
DROP TABLE IF EXISTS `BitacoraAcciones`;
DROP TABLE IF EXISTS `BitacoraModulos`;

-- =====================================================
-- 1. TABLA CATÁLOGO: ACCIONES
-- =====================================================
CREATE TABLE `BitacoraAcciones` (
  `IdAccion` INT NOT NULL AUTO_INCREMENT,
  `CodigoAccion` VARCHAR(20) NOT NULL UNIQUE,
  `NombreAccion` VARCHAR(50) NOT NULL,
  `Descripcion` VARCHAR(255) DEFAULT NULL,
  `Activo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`IdAccion`),
  INDEX `idx_codigo` (`CodigoAccion`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Insertar acciones predefinidas
INSERT INTO `BitacoraAcciones` (`CodigoAccion`, `NombreAccion`, `Descripcion`) VALUES
('CREAR', 'Crear', 'Creación de un nuevo registro'),
('MODIFICAR', 'Modificar', 'Modificación de un registro existente'),
('ELIMINAR', 'Eliminar', 'Eliminación de un registro'),
('CONSULTAR', 'Consultar', 'Consulta de información'),
('LOGIN', 'Iniciar Sesión', 'Inicio de sesión exitoso'),
('LOGOUT', 'Cerrar Sesión', 'Cierre de sesión'),
('GENERAR', 'Generar', 'Generación de documentos o reportes'),
('EXPORTAR', 'Exportar', 'Exportación de datos');

-- =====================================================
-- 2. TABLA CATÁLOGO: MÓDULOS
-- =====================================================
DROP TABLE IF EXISTS `BitacoraModulos`;
CREATE TABLE `BitacoraModulos` (
  `IdModulo` INT NOT NULL AUTO_INCREMENT,
  `CodigoModulo` VARCHAR(20) NOT NULL UNIQUE,
  `NombreModulo` VARCHAR(50) NOT NULL,
  `Descripcion` VARCHAR(255) DEFAULT NULL,
  `Activo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`IdModulo`),
  INDEX `idx_codigo` (`CodigoModulo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Insertar módulos predefinidos
INSERT INTO `BitacoraModulos` (`CodigoModulo`, `NombreModulo`, `Descripcion`) VALUES
('SINIESTRO', 'Siniestros', 'Gestión de siniestros'),
('SUCURSAL', 'Sucursales', 'Gestión de sucursales'),
('USUARIO', 'Usuarios', 'Gestión de usuarios y permisos'),
('BOLETIN', 'Boletines', 'Generación de boletines informativos'),
('AGENDA', 'Agenda Emergencia', 'Agenda de contactos de emergencia'),
('PERSONAL', 'Personal', 'Gestión de personal de sucursales'),
('ESTADISTICAS', 'Estadísticas', 'Consulta de estadísticas y reportes'),
('SISTEMA', 'Sistema', 'Operaciones del sistema');

-- =====================================================
-- 3. TABLA PRINCIPAL: BITÁCORA
-- =====================================================
DROP TABLE IF EXISTS `Bitacora`;
CREATE TABLE `Bitacora` (
  `IdBitacora` INT NOT NULL AUTO_INCREMENT,
  `FechaHora` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  -- Usuario que realiza la acción
  `IdUsuario` INT NOT NULL,
  
  -- Acción y módulo (FK a tablas catálogo)
  `IdAccion` INT NOT NULL,
  `IdModulo` INT NOT NULL,
  
  -- Identificación del registro afectado
  `IdRegistro` VARCHAR(100) DEFAULT NULL COMMENT 'ID del registro afectado (si aplica)',
  
  -- Descripción de la acción
  `Descripcion` TEXT NOT NULL COMMENT 'Descripción legible de lo que se hizo',
  
  -- Datos para auditoría (JSON)
  `DatosAnteriores` JSON DEFAULT NULL COMMENT 'Estado anterior del registro (para modificaciones/eliminaciones)',
  `DatosNuevos` JSON DEFAULT NULL COMMENT 'Estado nuevo del registro (para creaciones/modificaciones)',
  
  -- Información técnica
  `DireccionIP` VARCHAR(45) DEFAULT NULL COMMENT 'Dirección IP del usuario',
  `UserAgent` TEXT DEFAULT NULL COMMENT 'Navegador y sistema operativo',
  
  PRIMARY KEY (`IdBitacora`),
  
  -- Índices para búsquedas rápidas
  INDEX `idx_fecha` (`FechaHora` DESC),
  INDEX `idx_usuario` (`IdUsuario`),
  INDEX `idx_accion` (`IdAccion`),
  INDEX `idx_modulo` (`IdModulo`),
  INDEX `idx_registro` (`IdRegistro`),
  INDEX `idx_usuario_fecha` (`IdUsuario`, `FechaHora` DESC),
  INDEX `idx_modulo_fecha` (`IdModulo`, `FechaHora` DESC),
  
  -- Claves foráneas
  CONSTRAINT `FK_Bitacora_Usuario` 
    FOREIGN KEY (`IdUsuario`) 
    REFERENCES `Usuarios`(`IdUsuarios`) 
    ON DELETE CASCADE,
    
  CONSTRAINT `FK_Bitacora_Accion` 
    FOREIGN KEY (`IdAccion`) 
    REFERENCES `BitacoraAcciones`(`IdAccion`) 
    ON DELETE RESTRICT,
    
  CONSTRAINT `FK_Bitacora_Modulo` 
    FOREIGN KEY (`IdModulo`) 
    REFERENCES `BitacoraModulos`(`IdModulo`) 
    ON DELETE RESTRICT
    
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
COMMENT='Registro de auditoría de todas las acciones del sistema';

-- =====================================================
-- 4. TABLA HISTÓRICA: BITÁCORA HISTÓRICA
-- =====================================================
-- Para registros antiguos (más de 6 meses)
DROP TABLE IF EXISTS `BitacoraHistorica`;
CREATE TABLE `BitacoraHistorica` (
  `IdBitacora` INT NOT NULL,
  `FechaHora` DATETIME NOT NULL,
  `IdUsuario` INT NOT NULL,
  `IdAccion` INT NOT NULL,
  `IdModulo` INT NOT NULL,
  `IdRegistro` VARCHAR(100) DEFAULT NULL,
  `Descripcion` TEXT NOT NULL,
  `DatosAnteriores` JSON DEFAULT NULL,
  `DatosNuevos` JSON DEFAULT NULL,
  `DireccionIP` VARCHAR(45) DEFAULT NULL,
  `UserAgent` TEXT DEFAULT NULL,
  `FechaArchivado` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  PRIMARY KEY (`IdBitacora`, `FechaHora`),
  
  INDEX `idx_fecha_historica` (`FechaHora` DESC),
  INDEX `idx_usuario_historica` (`IdUsuario`),
  INDEX `idx_modulo_historica` (`IdModulo`),
  INDEX `idx_fecha_archivado` (`FechaArchivado`)
  
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
PARTITION BY RANGE (YEAR(`FechaHora`)) (
  PARTITION p2024 VALUES LESS THAN (2025),
  PARTITION p2025 VALUES LESS THAN (2026),
  PARTITION p2026 VALUES LESS THAN (2027),
  PARTITION p2027 VALUES LESS THAN (2028),
  PARTITION pfuture VALUES LESS THAN MAXVALUE
)
COMMENT='Archivo histórico de bitácora (registros antiguos)';

-- =====================================================
-- 5. VISTAS ÚTILES
-- =====================================================

-- Vista: Bitácora con nombres legibles
DROP VIEW IF EXISTS `vw_BitacoraCompleta`;
CREATE VIEW `vw_BitacoraCompleta` AS
SELECT 
  b.IdBitacora,
  b.FechaHora,
  b.IdUsuario,
  u.NombreUsuario,
  nv.NivelUsuario AS RolUsuario,
  b.IdAccion,
  ba.CodigoAccion,
  ba.NombreAccion AS Accion,
  b.IdModulo,
  bm.CodigoModulo,
  bm.NombreModulo AS Modulo,
  b.IdRegistro,
  b.Descripcion,
  b.DatosAnteriores,
  b.DatosNuevos,
  b.DireccionIP,
  b.UserAgent
FROM Bitacora b
INNER JOIN Usuarios u ON b.IdUsuario = u.IdUsuarios
INNER JOIN NivelUsuarios nv ON u.NivelUsuario = nv.IdNivelUsuario
INNER JOIN BitacoraAcciones ba ON b.IdAccion = ba.IdAccion
INNER JOIN BitacoraModulos bm ON b.IdModulo = bm.IdModulo
ORDER BY b.FechaHora DESC;

-- Vista: Resumen de actividad por usuario
DROP VIEW IF EXISTS `vw_BitacoraResumenUsuario`;
CREATE VIEW `vw_BitacoraResumenUsuario` AS
SELECT 
  u.IdUsuarios,
  u.NombreUsuario,
  COUNT(b.IdBitacora) AS TotalAcciones,
  MAX(b.FechaHora) AS UltimaActividad,
  SUM(CASE WHEN ba.CodigoAccion = 'CREAR' THEN 1 ELSE 0 END) AS TotalCreaciones,
  SUM(CASE WHEN ba.CodigoAccion = 'MODIFICAR' THEN 1 ELSE 0 END) AS TotalModificaciones,
  SUM(CASE WHEN ba.CodigoAccion = 'ELIMINAR' THEN 1 ELSE 0 END) AS TotalEliminaciones,
  SUM(CASE WHEN ba.CodigoAccion = 'LOGIN' THEN 1 ELSE 0 END) AS TotalLogins
FROM Usuarios u
LEFT JOIN Bitacora b ON u.IdUsuarios = b.IdUsuario
LEFT JOIN BitacoraAcciones ba ON b.IdAccion = ba.IdAccion
GROUP BY u.IdUsuarios, u.NombreUsuario;

-- Vista: Actividad reciente (últimas 24 horas)
DROP VIEW IF EXISTS `vw_BitacoraReciente`;
CREATE VIEW `vw_BitacoraReciente` AS
SELECT 
  b.IdBitacora,
  b.FechaHora,
  u.NombreUsuario,
  ba.NombreAccion AS Accion,
  bm.NombreModulo AS Modulo,
  b.Descripcion,
  b.IdRegistro
FROM Bitacora b
INNER JOIN Usuarios u ON b.IdUsuario = u.IdUsuarios
INNER JOIN BitacoraAcciones ba ON b.IdAccion = ba.IdAccion
INNER JOIN BitacoraModulos bm ON b.IdModulo = bm.IdModulo
WHERE b.FechaHora >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
ORDER BY b.FechaHora DESC;

-- =====================================================
-- 6. PROCEDIMIENTOS ALMACENADOS
-- =====================================================

-- Procedimiento: Registrar en bitácora
DELIMITER $$
DROP PROCEDURE IF EXISTS `sp_RegistrarBitacora`$$
CREATE PROCEDURE `sp_RegistrarBitacora`(
  IN p_IdUsuario INT,
  IN p_CodigoAccion VARCHAR(20),
  IN p_CodigoModulo VARCHAR(20),
  IN p_IdRegistro VARCHAR(100),
  IN p_Descripcion TEXT,
  IN p_DatosAnteriores JSON,
  IN p_DatosNuevos JSON,
  IN p_DireccionIP VARCHAR(45),
  IN p_UserAgent TEXT
)
BEGIN
  DECLARE v_IdAccion INT;
  DECLARE v_IdModulo INT;
  
  -- Obtener IDs de acción y módulo
  SELECT IdAccion INTO v_IdAccion 
  FROM BitacoraAcciones 
  WHERE CodigoAccion = p_CodigoAccion;
  
  SELECT IdModulo INTO v_IdModulo 
  FROM BitacoraModulos 
  WHERE CodigoModulo = p_CodigoModulo;
  
  -- Insertar registro
  INSERT INTO Bitacora (
    IdUsuario, IdAccion, IdModulo, IdRegistro, 
    Descripcion, DatosAnteriores, DatosNuevos, 
    DireccionIP, UserAgent
  ) VALUES (
    p_IdUsuario, v_IdAccion, v_IdModulo, p_IdRegistro,
    p_Descripcion, p_DatosAnteriores, p_DatosNuevos,
    p_DireccionIP, p_UserAgent
  );
END$$

-- Procedimiento: Archivar registros antiguos
DELIMITER $$
DROP PROCEDURE IF EXISTS `sp_ArchivarBitacora`$$
CREATE PROCEDURE `sp_ArchivarBitacora`(
  IN p_MesesAntiguedad INT
)
BEGIN
  DECLARE v_FechaCorte DATETIME;
  
  SET v_FechaCorte = DATE_SUB(NOW(), INTERVAL p_MesesAntiguedad MONTH);
  
  -- Copiar a tabla histórica
  INSERT INTO BitacoraHistorica
  SELECT *, NOW() AS FechaArchivado
  FROM Bitacora
  WHERE FechaHora < v_FechaCorte;
  
  -- Eliminar de tabla principal
  DELETE FROM Bitacora
  WHERE FechaHora < v_FechaCorte;
  
  -- Retornar cantidad de registros archivados
  SELECT ROW_COUNT() AS RegistrosArchivados;
END$$

-- Procedimiento: Limpiar registros de consultas antiguas
DELIMITER $$
DROP PROCEDURE IF EXISTS `sp_LimpiarConsultasAntiguas`$$
CREATE PROCEDURE `sp_LimpiarConsultasAntiguas`(
  IN p_DiasAntiguedad INT
)
BEGIN
  DECLARE v_FechaCorte DATETIME;
  DECLARE v_IdAccionConsultar INT;
  
  SET v_FechaCorte = DATE_SUB(NOW(), INTERVAL p_DiasAntiguedad DAY);
  
  SELECT IdAccion INTO v_IdAccionConsultar
  FROM BitacoraAcciones
  WHERE CodigoAccion = 'CONSULTAR';
  
  -- Eliminar solo registros de CONSULTAR
  DELETE FROM Bitacora
  WHERE IdAccion = v_IdAccionConsultar
    AND FechaHora < v_FechaCorte;
  
  SELECT ROW_COUNT() AS RegistrosEliminados;
END$$
DELIMITER ;

-- =====================================================
-- 7. TRIGGERS (OPCIONAL - Para auditoría automática)
-- =====================================================

-- Trigger: Registrar eliminación de usuarios
DELIMITER $$
DROP TRIGGER IF EXISTS `tr_Usuarios_AfterDelete`$$
CREATE TRIGGER `tr_Usuarios_AfterDelete`
AFTER DELETE ON `Usuarios`
FOR EACH ROW
BEGIN
  -- Solo si no es una eliminación en cascada de bitácora
  IF @skip_bitacora_trigger IS NULL THEN
    INSERT INTO Bitacora (
      IdUsuario, IdAccion, IdModulo, IdRegistro, Descripcion, DatosAnteriores
    ) VALUES (
      @current_user_id, 
      (SELECT IdAccion FROM BitacoraAcciones WHERE CodigoAccion = 'ELIMINAR'),
      (SELECT IdModulo FROM BitacoraModulos WHERE CodigoModulo = 'USUARIO'),
      OLD.IdUsuarios,
      CONCAT('Usuario eliminado: ', OLD.NombreUsuario),
      JSON_OBJECT(
        'IdUsuario', OLD.IdUsuarios,
        'NombreUsuario', OLD.NombreUsuario,
        'Nivel', OLD.NivelUsuario
      )
    );
  END IF;
END$$
DELIMITER ;

-- =====================================================
-- 8. EVENTO PROGRAMADO: Archivado automático
-- =====================================================

-- Activar el scheduler de eventos (si no está activo)
SET GLOBAL event_scheduler = ON;

-- Evento: Archivar bitácora cada mes (registros > 6 meses)
DROP EVENT IF EXISTS `evt_ArchivarBitacoraMensual`;
CREATE EVENT `evt_ArchivarBitacoraMensual`
ON SCHEDULE EVERY 1 MONTH
STARTS CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01 02:00:00')
DO
  CALL sp_ArchivarBitacora(6);

-- Evento: Limpiar consultas antiguas cada semana (> 30 días)
DROP EVENT IF EXISTS `evt_LimpiarConsultasSemanal`;
CREATE EVENT `evt_LimpiarConsultasSemanal`
ON SCHEDULE EVERY 1 WEEK
STARTS CONCAT(YEAR(CURDATE()), '-', LPAD(MONTH(CURDATE()), 2, '0'), '-', LPAD(DAY(CURDATE()), 2, '0'), ' 03:00:00')
DO
  CALL sp_LimpiarConsultasAntiguas(30);

-- =====================================================
-- 9. PERMISOS (Solo para Administrador DB)
-- =====================================================
-- NOTA: Ejecutar estos comandos con un usuario con privilegios de GRANT

-- Crear usuario administrador de bitácora (si no existe)
-- CREATE USER IF NOT EXISTS 'bitacora_admin'@'localhost' IDENTIFIED BY 'tu_password_seguro';

-- Otorgar permisos SOLO al administrador
-- GRANT SELECT, INSERT ON siniestros_scisp.Bitacora TO 'bitacora_admin'@'localhost';
-- GRANT SELECT, INSERT ON siniestros_scisp.BitacoraHistorica TO 'bitacora_admin'@'localhost';
-- GRANT SELECT ON siniestros_scisp.vw_BitacoraCompleta TO 'bitacora_admin'@'localhost';
-- GRANT SELECT ON siniestros_scisp.vw_BitacoraResumenUsuario TO 'bitacora_admin'@'localhost';
-- GRANT EXECUTE ON PROCEDURE siniestros_scisp.sp_RegistrarBitacora TO 'bitacora_admin'@'localhost';

-- =====================================================
-- 10. ÍNDICES ADICIONALES (Para optimización)
-- =====================================================

-- Índice compuesto para búsquedas por usuario y módulo
CREATE INDEX `idx_usuario_modulo_fecha` ON `Bitacora` (`IdUsuario`, `IdModulo`, `FechaHora` DESC);

-- Índice para búsqueda de texto en descripción (solo si MySQL >= 5.7)
-- CREATE FULLTEXT INDEX `idx_fulltext_descripcion` ON `Bitacora` (`Descripcion`);

-- =====================================================
-- SCRIPT COMPLETADO
-- =====================================================
-- 
-- INSTRUCCIONES DE USO:
-- 1. Ejecutar este script en MySQL Workbench o desde línea de comandos
-- 2. Verificar que todas las tablas se crearon correctamente
-- 3. Revisar las vistas para confirmar que funcionan
-- 4. Configurar los permisos de usuario según necesidad
-- 5. El sistema está listo para ser integrado con el backend
--
-- MANTENIMIENTO:
-- - El archivado automático se ejecuta el día 1 de cada mes a las 2:00 AM
-- - La limpieza de consultas se ejecuta cada domingo a las 3:00 AM
-- - Se puede ejecutar manualmente: CALL sp_ArchivarBitacora(6);
-- 
-- =====================================================

SELECT 'Sistema de Bitácora creado exitosamente' AS Resultado;
