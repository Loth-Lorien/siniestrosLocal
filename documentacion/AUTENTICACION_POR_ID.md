# 🔐 SISTEMA DE AUTENTICACIÓN ACTUALIZADO

## ✅ CAMBIO IMPLEMENTADO

El sistema de login ahora **acepta el número de empleado (IdUsuarios)** como usuario para hacer login.

---

## 🎯 CÓMO FUNCIONA AHORA

El sistema intenta autenticar en este orden:

### 1️⃣ **Por IdUsuarios (PRIORIDAD)**
Si el campo "usuario" es un **número**, busca por `IdUsuarios`

**Ejemplo:**
- Usuario: `821`
- Contraseña: `821`
→ Busca el usuario con `IdUsuarios = 821`

### 2️⃣ **Por NombreUsuario (Fallback)**
Si no encuentra por ID o el usuario no es un número, busca por `NombreUsuario`

**Ejemplo:**
- Usuario: `admin`
- Contraseña: `admin123`
→ Busca el usuario con `NombreUsuario = 'admin'`

---

## 🚀 CÓMO HACER LOGIN

### Con número de empleado (RECOMENDADO):
```
Usuario: 821
Contraseña: 821
```

### Con nombre de usuario (alternativo):
```
Usuario: admin
Contraseña: admin123
```

---

## 📝 CONFIGURACIÓN DE CONTRASEÑAS

Para que los empleados puedan hacer login con su número:

```sql
-- La contraseña debe estar configurada en la columna "Contraseña"
-- NO es necesario cambiar el NombreUsuario

-- Ejemplo: Configurar contraseña para empleado 821
UPDATE usuarios 
SET Contraseña = '821', Estatus = 1 
WHERE IdUsuarios = 821;

-- Ejemplo: Configurar contraseña para empleado 1094
UPDATE usuarios 
SET Contraseña = '1094', Estatus = 1 
WHERE IdUsuarios = 1094;
```

---

## 🔧 SCRIPT PARA CONFIGURAR MÚLTIPLES USUARIOS

Si quieres que todos los usuarios usen su número de empleado como contraseña:

```sql
-- Configurar contraseñas masivamente
-- La contraseña será igual al IdUsuarios

UPDATE usuarios 
SET Contraseña = CAST(IdUsuarios AS CHAR), 
    Estatus = 1 
WHERE IdUsuarios > 10;  -- Opcional: solo usuarios específicos

-- O uno por uno para mayor control:
UPDATE usuarios SET Contraseña = '821' WHERE IdUsuarios = 821;
UPDATE usuarios SET Contraseña = '1094' WHERE IdUsuarios = 1094;
UPDATE usuarios SET Contraseña = '1096' WHERE IdUsuarios = 1096;
-- etc...
```

---

## ✅ VENTAJAS

1. **Más simple**: Los empleados solo recuerdan su número
2. **No necesita cambiar NombreUsuario**: El nombre completo queda intacto
3. **Compatible**: Los usuarios antiguos (como "admin") siguen funcionando
4. **Flexible**: Puedes usar contraseñas diferentes al ID si lo prefieres

---

## 🧪 PRUEBAS

### Probar login con número de empleado:

```bash
# En el frontend, intentar login con:
Usuario: 821
Contraseña: 821
```

### Verificar desde la base de datos:

```sql
-- Ver todos los usuarios y sus contraseñas
SELECT 
    IdUsuarios as 'ID (Usuario para login)',
    NombreUsuario as 'Nombre Completo',
    Contraseña,
    CASE WHEN Estatus = 1 THEN 'Activo' ELSE 'Inactivo' END as Estado
FROM usuarios
WHERE IdUsuarios IN (821, 1094, 1096, 1119)
ORDER BY IdUsuarios;
```

---

## 📋 EJEMPLOS DE USO

### Usuario 821 (Rocio Berenice Zavala Lepis):
- **Login Usuario**: `821`
- **Contraseña**: `821` (o la que configures)
- **NombreUsuario en BD**: Queda como "Rocio Berenice Zavala Lepis"

### Usuario admin:
- **Login Usuario**: `admin`
- **Contraseña**: `admin123`
- **NombreUsuario en BD**: "admin"

---

## ⚠️ IMPORTANTE

1. **Reiniciar el backend** después de este cambio para que tome efecto
2. **Configurar las contraseñas** usando el SQL proporcionado
3. **Verificar que Estatus = 1** (activo) para los usuarios que deben hacer login
4. **Las contraseñas son case-sensitive**: "821" ≠ "821 " (sin espacios extra)

---

## 🔄 REINICIAR EL BACKEND

En PowerShell:
```powershell
# Detener el servidor actual (Ctrl+C)
# Luego reiniciar:
cd C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas
.venv\Scripts\python.exe -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

---

**Fecha**: 27 de enero de 2026  
**Sistema**: SiniestrosAPI  
**Cambio**: Autenticación por IdUsuarios
