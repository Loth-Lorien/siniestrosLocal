-- ================================================
-- SOLUCIÓN RÁPIDA: Verificar y corregir login
-- ================================================

-- 1. Ver todos los usuarios actuales
SELECT 
    u.IdUsuarios,
    u.NombreUsuario,
    u.NivelUsuario as NivelUsuarioId,
    n.NivelUsuario as RolNombre,
    u.Estatus,
    CASE 
        WHEN u.Contraseña LIKE '$2%' THEN 'Hash bcrypt'
        ELSE 'Texto plano'
    END as TipoPassword,
    LENGTH(u.Contraseña) as LongitudPassword
FROM usuarios u
LEFT JOIN nivelusuarios n ON u.NivelUsuario = n.IdNivelUsuario
ORDER BY u.IdUsuarios;

-- 2. Activar TODOS los usuarios (si están inactivos)
UPDATE usuarios SET Estatus = 1;

-- 3. Verificar un usuario específico de prueba
-- Reemplaza 'tunombredeusuario' con el usuario con el que intentas hacer login
SELECT * FROM usuarios WHERE NombreUsuario = 'admin';

-- 4. Si la contraseña está en texto plano y quieres probar:
-- Opción A: Establecer una contraseña temporal en texto plano para PRUEBAS
-- (El backend acepta contraseñas en texto plano como fallback)
UPDATE usuarios SET Contraseña = 'admin123' WHERE NombreUsuario = 'admin';

-- Opción B: Usar un hash bcrypt pre-generado para la contraseña 'admin123'
-- Hash bcrypt de 'admin123': $2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5gyGxm.O8Qp32
-- UPDATE usuarios SET Contraseña = '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5gyGxm.O8Qp32' WHERE NombreUsuario = 'admin';

-- 5. Verificar que los niveles de usuario existan y estén correctos
SELECT * FROM nivelusuarios ORDER BY IdNivelUsuario;

-- 6. IMPORTANTE: Verificar que la relación esté correcta
-- Todos los usuarios deben tener un NivelUsuario que exista en nivelusuarios
SELECT 
    u.IdUsuarios,
    u.NombreUsuario,
    u.NivelUsuario,
    CASE 
        WHEN n.IdNivelUsuario IS NULL THEN '❌ NIVEL NO EXISTE'
        ELSE '✅ OK'
    END as EstadoRelacion
FROM usuarios u
LEFT JOIN nivelusuarios n ON u.NivelUsuario = n.IdNivelUsuario;
