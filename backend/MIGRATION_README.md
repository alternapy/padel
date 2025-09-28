# Migración de Configuración de Partidos

Este documento explica cómo migrar los campos `round` y `court` de la tabla `matches` para que utilicen los valores de la tabla `config`.

## Problema

Anteriormente, los valores de ronda y cancha se almacenaban directamente en la tabla `matches` como strings hardcodeados. Esto causaba problemas de consistencia y dificultaba la gestión centralizada de estos valores.

## Solución

Se ha creado un sistema de configuración centralizada donde:
- Los valores válidos de rondas se almacenan en `config` con key `match_rounds`
- Los valores válidos de canchas se almacenan en `config` con key `courts`
- Los partidos referencian estos valores de manera consistente

## Scripts Disponibles

### 1. Migración de Partidos (`migrate-matches-config.ts`)

Este script migra todos los partidos existentes para usar solo valores que estén en la configuración.

```bash
npm run migrate:matches
```

**Funcionalidades:**
- Lee las configuraciones de `match_rounds` y `courts` de la tabla `config`
- Identifica partidos con valores que no están en la configuración
- Intenta mapear valores similares automáticamente
- Actualiza los partidos con los valores correctos
- Proporciona un reporte detallado de los cambios realizados

**Mapeos automáticos incluidos:**
- `final` → `Final`
- `semifinal` → `Semifinal`
- `cuartos` → `Cuartos de Final`
- `octavos` → `Octavos de Final`
- `primera` → `Primera Ronda`
- `segunda` → `Segunda Ronda`
- `central` → `Pista Central`
- `pista 1` → `Pista 1`
- etc.

### 2. Verificación de Configuración (`verify-matches-config.ts`)

Este script verifica que todos los valores de partidos estén correctamente configurados.

```bash
npm run verify:matches
```

**Funcionalidades:**
- Muestra las configuraciones actuales de rondas y canchas
- Lista todos los valores en uso en la tabla `matches`
- Identifica valores que no están en la configuración
- Proporciona estadísticas de uso
- Sugiere valores que deberían agregarse a la configuración

### 3. Migración Completa

El script de migración principal ahora incluye automáticamente la migración de configuración de partidos:

```bash
npm run migrate
```

## Configuraciones Actuales

### Rondas (`match_rounds`)
```
Primera Ronda,Segunda Ronda,Octavos de Final,Cuartos de Final,Semifinal,Final
```

### Canchas (`courts`)
```
Pista Central,Pista 1,Pista 2,Pista 3,Pista 4,Pista 5
```

## Ejemplo de Uso

1. **Verificar el estado actual:**
   ```bash
   npm run verify:matches
   ```

2. **Ejecutar la migración:**
   ```bash
   npm run migrate:matches
   ```

3. **Verificar que todo esté correcto:**
   ```bash
   npm run verify:matches
   ```

## Agregar Nuevos Valores

Si necesitas agregar nuevas rondas o canchas:

1. **Actualizar la configuración:**
   ```sql
   UPDATE config 
   SET value = 'Primera Ronda,Segunda Ronda,Octavos de Final,Cuartos de Final,Semifinal,Final,Nueva Ronda'
   WHERE key = 'match_rounds';
   ```

2. **O usar la API:**
   ```bash
   curl -X PUT http://localhost:3000/api/config/match_rounds \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -d '{"value": "Primera Ronda,Segunda Ronda,Octavos de Final,Cuartos de Final,Semifinal,Final,Nueva Ronda"}'
   ```

## Beneficios

1. **Consistencia:** Todos los partidos usan valores estandarizados
2. **Flexibilidad:** Fácil agregar nuevas rondas o canchas
3. **Validación:** Los nuevos partidos solo pueden usar valores válidos
4. **Mantenimiento:** Cambios centralizados en un solo lugar
5. **Reportes:** Mejor análisis de datos al tener valores consistentes

## Notas Importantes

- La migración es **segura** y no elimina datos
- Los valores que no se pueden mapear se mantienen pero se marcan como inválidos
- Se recomienda ejecutar la verificación después de la migración
- El sistema funciona tanto con la migración como sin ella (backward compatible)
