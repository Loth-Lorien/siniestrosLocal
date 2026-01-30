# Filtro de Fechas - Página de Siniestros

## Cambios Realizados

Se ha agregado un filtro de fechas en la página de siniestros para permitir buscar siniestros por rango de fechas.

### Características Implementadas

1. **Dos campos de fecha:**
   - **Fecha desde**: Filtra siniestros desde una fecha específica (inclusive)
   - **Fecha hasta**: Filtra siniestros hasta una fecha específica (inclusive, incluye todo el día)

2. **Botón de limpiar filtros:**
   - Se agregó un botón "Limpiar filtros" que aparece cuando hay algún filtro activo
   - Limpia todos los filtros incluidos los de fecha

3. **Integración con filtros existentes:**
   - Los filtros de fecha trabajan en conjunto con los filtros existentes:
     - Búsqueda por texto (ID, tipo, sucursal)
     - Tipo de siniestro
     - Sucursal
     - Zona
     - Estado (frustrado, completado, pendiente)

### Ubicación en la Interfaz

Los campos de fecha se encuentran en una segunda fila dentro de la sección "Filtros de búsqueda", debajo de los filtros existentes.

### Funcionalidad

- **Ambos campos son opcionales**: Puedes usar solo "desde", solo "hasta", o ambos
- **Fecha desde**: Incluye todos los siniestros desde esa fecha en adelante
- **Fecha hasta**: Incluye todos los siniestros hasta el final de ese día (23:59:59)
- **Rango completo**: Si usas ambos campos, solo mostrará siniestros dentro del rango especificado

### Ejemplo de Uso

1. Para ver siniestros de enero 2026:
   - Fecha desde: 2026-01-01
   - Fecha hasta: 2026-01-31

2. Para ver siniestros desde una fecha:
   - Fecha desde: 2026-01-15
   - Fecha hasta: (vacío)

3. Para ver siniestros hasta una fecha:
   - Fecha desde: (vacío)
   - Fecha hasta: 2026-01-20

### Archivos Modificados

- `front/src/app/siniestros/page.tsx`
  - Agregados estados: `fechaDesde` y `fechaHasta`
  - Actualizada lógica de filtrado en `filteredSiniestros`
  - Agregados campos de entrada de fecha en la UI
  - Agregado botón "Limpiar filtros"

### Implementación Técnica

```typescript
// Estados para las fechas
const [fechaDesde, setFechaDesde] = useState('');
const [fechaHasta, setFechaHasta] = useState('');

// Lógica de filtrado
let matchesFecha = true;
if (fechaDesde || fechaHasta) {
  const fechaSiniestro = new Date(siniestro.Fecha);
  if (fechaDesde) {
    const desde = new Date(fechaDesde);
    matchesFecha = matchesFecha && fechaSiniestro >= desde;
  }
  if (fechaHasta) {
    const hasta = new Date(fechaHasta);
    hasta.setHours(23, 59, 59, 999); // Incluir todo el día
    matchesFecha = matchesFecha && fechaSiniestro <= hasta;
  }
}
```

### Notas

- Los filtros son reactivos: los resultados se actualizan inmediatamente al cambiar las fechas
- Las fechas se comparan correctamente considerando la zona horaria local
- El formato de fecha es el estándar HTML5 (YYYY-MM-DD)
