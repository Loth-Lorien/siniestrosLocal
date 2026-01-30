# Sistema de Roles y Permisos - Actualizado

## 📋 Roles del Sistema

### Roles con Permisos Completos

#### 1. Admin (ID: 1)
- **Nombre**: Admin / Administrador DB
- **Código Backend**: `ROLE_ADMIN`
- **Color**: Morado
- **Permisos**:
  - ✅ Crear
  - ✅ Editar
  - ✅ Eliminar
  - ✅ Ver
  - ✅ Gestionar usuarios
  - ✅ Ver reportes
  - ✅ Ver estadísticas
  - ✅ Acceso a bitácora (exclusivo)

---

### Roles de Coordinación/Supervisión

#### 7. Admin CCTV (ID: 7)
- **Nombre**: Admin CCTV (antes Coordinador SG)
- **Código Backend**: `ROLE_ADMIN_CCTV`
- **Color**: Azul
- **Permisos**:
  - ✅ Crear
  - ✅ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ✅ Ver reportes
  - ✅ Ver estadísticas

#### 8. Supervisión CCTV (ID: 8)
- **Nombre**: Supervisión CCTV
- **Código Backend**: `ROLE_SUPERVISION_CCTV`
- **Color**: Azul
- **Permisos**: Iguales a Admin CCTV
  - ✅ Crear
  - ✅ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ✅ Ver reportes
  - ✅ Ver estadísticas

---

### Roles Operativos

#### 3. Monitorista CCTV (ID: 3)
- **Nombre**: Monitorista CCTV (antes Operador)
- **Código Backend**: `ROLE_MONITORISTA`
- **Color**: Verde
- **Permisos**:
  - ✅ Crear
  - ❌ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ✅ Ver reportes
  - ❌ Ver estadísticas

---

### Roles de Solo Lectura

#### 6. Gerencia (ID: 6)
- **Nombre**: Gerencia
- **Código Backend**: `ROLE_GERENCIA`
- **Color**: Amarillo
- **Permisos**:
  - ❌ Crear
  - ❌ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ✅ Ver reportes
  - ✅ Ver estadísticas

#### 9. Invitado (ID: 9)
- **Nombre**: Invitado
- **Código Backend**: `ROLE_INVITADO`
- **Color**: Gris
- **Permisos**:
  - ❌ Crear
  - ❌ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ✅ Ver reportes
  - ✅ Ver estadísticas

---

### Roles Sin Permisos Definidos (Pendientes)

#### 2. Coordinador de Zona (ID: 2)
- **Nombre**: Coordinador de Zona
- **Código Backend**: `ROLE_COORD_ZONA`
- **Color**: Naranja
- **Permisos**: Mínimos (solo ver)
  - ❌ Crear
  - ❌ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ❌ Ver reportes
  - ❌ Ver estadísticas

#### 4. App (ID: 4)
- **Nombre**: App
- **Código Backend**: `ROLE_APP`
- **Color**: Cyan
- **Permisos**: Mínimos (solo ver)
  - ❌ Crear
  - ❌ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ❌ Ver reportes
  - ❌ Ver estadísticas

#### 5. Jefe Cedis (ID: 5)
- **Nombre**: Jefe Cedis
- **Código Backend**: `ROLE_JEFE_CEDIS`
- **Color**: Índigo
- **Permisos**: Mínimos (solo ver)
  - ❌ Crear
  - ❌ Editar
  - ❌ Eliminar
  - ✅ Ver
  - ❌ Gestionar usuarios
  - ❌ Ver reportes
  - ❌ Ver estadísticas

---

## 🔄 Migración de Roles Antiguos

| Rol Antiguo | ID | Rol Nuevo | Nuevo ID |
|------------|-----|-----------|----------|
| Administrador Db | 1 | Admin | 1 |
| Coordinador Sg | 2 | Admin CCTV | 7 |
| Operador | 3 | Monitorista CCTV | 3 |

---

## 📝 Archivos Modificados

### Backend
1. **`main.py`**:
   - Actualizadas constantes de roles
   - Mejorada función `get_role()` con mapeo completo
   
2. **`app/routers/bitacora_router.py`**:
   - Actualizado verificador de Admin DB para aceptar ID 1 o nombre "Admin"

### Frontend
1. **`front/src/hooks/usePermissions.ts`**:
   - Agregados todos los nuevos roles
   - Definidos permisos para cada rol
   
2. **`front/src/app/usuarios/page.tsx`**:
   - Actualizados colores para todos los roles

### Base de Datos
1. **`actualizar_roles.sql`**:
   - Script SQL para actualizar la tabla `nivelusuarios`

---

## 🚀 Instrucciones de Implementación

### 1. Actualizar Base de Datos
```sql
-- Ejecutar el archivo actualizar_roles.sql
source actualizar_roles.sql;
```

### 2. Actualizar Usuarios Existentes (si es necesario)
```sql
-- Los usuarios con nivel 1 mantienen su nivel (Admin)
-- Los usuarios con nivel 2 ahora son nivel 7 (Admin CCTV)
UPDATE usuarios SET NivelUsuario = 7 WHERE NivelUsuario = 2;

-- Los usuarios con nivel 3 mantienen su nivel (Monitorista CCTV)
```

### 3. Reiniciar Servicios
```bash
# Backend
# Detener servidor actual y reiniciar

# Frontend
# Recargar aplicación en el navegador
```

---

## ⚠️ Notas Importantes

1. **Compatibilidad**: El código mantiene compatibilidad con nombres antiguos de roles
2. **Roles pendientes**: Los roles 2, 4 y 5 están creados pero sin permisos específicos aún
3. **Bitácora**: Solo el rol Admin (ID: 1) tiene acceso a la funcionalidad de bitácora
4. **Token JWT**: Incluye información del rol del usuario
5. **Duración del token**: 120 minutos (2 horas)

---

## 📊 Resumen Visual

```
PERMISOS POR ROL:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Acción                │ Admin │ Admin/Sup CCTV │ Monitorista │ Gerencia/Invitado │ Pendientes
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Crear                 │   ✅   │       ✅       │     ✅      │        ❌         │     ❌
Editar                │   ✅   │       ✅       │     ❌      │        ❌         │     ❌
Eliminar              │   ✅   │       ❌       │     ❌      │        ❌         │     ❌
Ver                   │   ✅   │       ✅       │     ✅      │        ✅         │     ✅
Gestionar Usuarios    │   ✅   │       ❌       │     ❌      │        ❌         │     ❌
Ver Reportes          │   ✅   │       ✅       │     ✅      │        ✅         │     ❌
Ver Estadísticas      │   ✅   │       ✅       │     ❌      │        ✅         │     ❌
Acceso Bitácora       │   ✅   │       ❌       │     ❌      │        ❌         │     ❌
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

**Fecha de actualización**: 27 de enero de 2026
