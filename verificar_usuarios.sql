-- ================================================
-- Script para verificar y corregir usuarios
-- ================================================

-- 1. Verificar los usuarios existentes y sus niveles
SELECT 
    u.IdUsuarios,
    u.NombreUsuario,
    u.NivelUsuario as NivelUsuarioId,
    n.NivelUsuario as NivelUsuarioNombre,
    u.Estatus,
    LENGTH(u.Contraseña) as LongitudPassword
FROM usuarios u
LEFT JOIN nivelusuarios n ON u.NivelUsuario = n.IdNivelUsuario
ORDER BY u.IdUsuarios;

-- 2. Verificar que existan los niveles de usuario
SELECT * FROM nivelusuarios ORDER BY IdNivelUsuario;

-- 3. Si necesitas actualizar contraseñas en texto plano para pruebas
-- ADVERTENCIA: Esto es solo para desarrollo/pruebas
-- En producción deberían estar hasheadas con bcrypt

-- Ejemplo: Actualizar contraseña del usuario admin (cambiar según necesites)
-- UPDATE usuarios SET Contraseña = 'tuPassword123' WHERE NombreUsuario = 'admin';

-- 4. Verificar que todos los usuarios tengan estatus activo
SELECT IdUsuarios, NombreUsuario, Estatus 
FROM usuarios 
WHERE Estatus != 1;

-- Si hay usuarios inactivos y quieres activarlos:
-- UPDATE usuarios SET Estatus = 1 WHERE IdUsuarios IN (id1, id2, ...);
