# 📘 GUÍA: CÓMO AGREGAR USUARIOS SIN PROBLEMAS

## 🎯 Resumen Rápido

El sistema acepta **contraseñas en texto plano** en la base de datos. No necesitas hashearlas.

### ⚠️ REGLAS IMPORTANTES:

1. **La contraseña debe ser EXACTA** (sin espacios extra, mismas mayúsculas/minúsculas)
2. **El usuario debe estar ACTIVO** (Estatus = 1)
3. **El nivel de usuario debe existir** (1-9)

---

## 📝 CÓMO AGREGAR UN NUEVO USUARIO

### Paso 1: Abrir tu gestor de base de datos MySQL
(MySQL Workbench, phpMyAdmin, DBeaver, etc.)

### Paso 2: Ejecutar este SQL

```sql
-- Ejemplo: Agregar usuario "operador1" con contraseña "operador123"
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus)
VALUES (
    10,              -- ID único del usuario
    'operador1',     -- Usuario para login
    'operador123',   -- Contraseña (TEXTO PLANO)
    3,               -- Nivel: 3 = Monitorista CCTV
    1                -- Estatus: 1 = Activo
);
```

### Paso 3: Hacer login
- **Usuario**: `operador1`
- **Contraseña**: `operador123`

---

## 🔧 SOLUCIÓN AL PROBLEMA DEL USUARIO "821"

Si el usuario "821" no puede hacer login, ejecuta esto:

```sql
-- Ver el estado actual
SELECT IdUsuarios, NombreUsuario, Contraseña, Estatus 
FROM usuarios 
WHERE NombreUsuario = '821';
```

Luego **actualiza** con la contraseña correcta:

```sql
-- Si la contraseña debe ser "821"
UPDATE usuarios 
SET Contraseña = '821', Estatus = 1 
WHERE NombreUsuario = '821';
```

O si la contraseña debe ser otra:

```sql
-- Si la contraseña debe ser "password123"
UPDATE usuarios 
SET Contraseña = 'password123', Estatus = 1 
WHERE NombreUsuario = '821';
```

---

## 📋 NIVELES DE USUARIO DISPONIBLES

| ID | Nombre | Permisos |
|----|--------|----------|
| 1 | Admin | Todos los permisos |
| 2 | Coordinador de Zona | Sin permisos aún |
| 3 | Monitorista CCTV | Crear, Ver |
| 4 | App | Sin permisos aún |
| 5 | Jefe Cedis | Sin permisos aún |
| 6 | Gerencia | Solo lectura |
| 7 | Admin CCTV | Crear, Editar, Ver |
| 8 | Supervisión CCTV | Crear, Editar, Ver |
| 9 | Invitado | Solo lectura |

---

## ✅ PLANTILLA PARA AGREGAR MÚLTIPLES USUARIOS

```sql
-- Usuario 1: Admin
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus)
VALUES (10, 'admin1', 'admin123', 1, 1);

-- Usuario 2: Monitorista
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus)
VALUES (11, 'monitor1', 'monitor123', 3, 1);

-- Usuario 3: Gerencia (solo lectura)
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus)
VALUES (12, 'gerente1', 'gerente123', 6, 1);

-- Usuario 4: Admin CCTV
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus)
VALUES (13, 'admincctv1', 'cctv123', 7, 1);
```

---

## 🚨 ERRORES COMUNES Y SOLUCIONES

### Error: "Credenciales inválidas"

**Causa 1: Contraseña no coincide**
```sql
-- Solución: Actualizar la contraseña
UPDATE usuarios SET Contraseña = 'LA_PASSWORD_CORRECTA' WHERE NombreUsuario = 'USUARIO';
```

**Causa 2: Usuario inactivo**
```sql
-- Solución: Activar el usuario
UPDATE usuarios SET Estatus = 1 WHERE NombreUsuario = 'USUARIO';
```

**Causa 3: Espacios extra**
```sql
-- Solución: Limpiar espacios
UPDATE usuarios SET Contraseña = TRIM(Contraseña);
UPDATE usuarios SET NombreUsuario = TRIM(NombreUsuario);
```

**Causa 4: Usuario no existe**
```sql
-- Verificar si existe
SELECT * FROM usuarios WHERE NombreUsuario = 'USUARIO';
-- Si no existe, usar INSERT para crearlo
```

### Error: "Usuario inactivo"
```sql
UPDATE usuarios SET Estatus = 1 WHERE NombreUsuario = 'USUARIO';
```

---

## 🔍 COMANDOS ÚTILES PARA DEBUGGING

### Ver todos los usuarios con sus contraseñas
```sql
SELECT 
    IdUsuarios,
    NombreUsuario,
    Contraseña,
    n.NivelUsuario as Rol,
    CASE WHEN u.Estatus = 1 THEN 'Activo' ELSE 'Inactivo' END as Estado
FROM usuarios u
LEFT JOIN nivelusuarios n ON u.NivelUsuario = n.IdNivelUsuario
ORDER BY u.IdUsuarios;
```

### Activar todos los usuarios
```sql
UPDATE usuarios SET Estatus = 1;
```

### Cambiar contraseña de un usuario específico
```sql
UPDATE usuarios 
SET Contraseña = 'nueva_password' 
WHERE NombreUsuario = 'nombre_usuario';
```

### Verificar un usuario específico
```sql
SELECT * FROM usuarios WHERE NombreUsuario = '821';
```

---

## ⚡ QUICK FIX PARA USUARIO "821"

**Ejecuta esto ahora mismo:**

```sql
-- Configurar usuario "821" con contraseña "821"
UPDATE usuarios 
SET Contraseña = '821', Estatus = 1 
WHERE NombreUsuario = '821';

-- Verificar
SELECT NombreUsuario, Contraseña, Estatus 
FROM usuarios 
WHERE NombreUsuario = '821';
```

Luego intenta hacer login con:
- **Usuario**: `821`
- **Contraseña**: `821`

---

## 📌 NOTAS IMPORTANTES

1. **Las contraseñas son case-sensitive**: "Admin123" ≠ "admin123"
2. **No uses espacios** al inicio o final de contraseñas
3. **El ID debe ser único** para cada usuario
4. **Siempre verifica** que Estatus = 1 para usuarios activos
5. **El backend está configurado para aceptar texto plano**, no necesitas hashear

---

## 🎓 EJEMPLO COMPLETO

```sql
-- 1. Ver usuarios actuales
SELECT IdUsuarios, NombreUsuario FROM usuarios;

-- 2. Agregar nuevo usuario
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus)
VALUES (100, 'prueba', 'prueba123', 3, 1);

-- 3. Verificar que se creó
SELECT * FROM usuarios WHERE NombreUsuario = 'prueba';

-- 4. Hacer login en el frontend
--    Usuario: prueba
--    Contraseña: prueba123
```

---

**Fecha**: 27 de enero de 2026  
**Sistema**: SiniestrosAPI
