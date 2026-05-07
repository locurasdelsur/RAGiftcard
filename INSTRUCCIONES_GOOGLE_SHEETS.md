# Guía de Instalación - Sistema de Sorteos con Google Sheets

## Estructura de Hojas Requeridas

El sistema creará automáticamente 6 hojas en tu Google Sheets:

### Hojas con Participantes en Sorteo:
1. **Roblox** - Sorteo Normal (Roblox + participan)
2. **Steam** - Sorteo Normal (Steam + participan)
3. **RobloxML** - Sorteo Mercado Libre (Roblox + participan)
4. **SteamML** - Sorteo Mercado Libre (Steam + participan)

### Hojas sin Sorteo:
5. **RobloxNoParticipa** - Roblox (no participan en sorteo)
6. **SteamNoParticipa** - Steam (no participan en sorteo)

## Columnas en Todas las Hojas

```
A: Timestamp              (ej: 6/5/2026 10:30:45)
B: Producto              (ej: 5 USD, 10 USD)
C: Nombre                (ej: Juan Pérez)
D: Teléfono             (ej: 1234567890)
E: Código/Tarjeta       (ej: XXXX-XXXX-XXXX)
F: Número del Sorteo    (solo en hojas de participantes, vacío en "NoParticipa")
```

## Instrucciones de Instalación

### Paso 1: Crear Google Sheet
1. Ve a [Google Sheets](https://sheets.google.com)
2. Crea un nuevo documento llamado "Sorteos Gift Cards"
3. Guarda el ID del documento (está en la URL)
   - URL: `https://docs.google.com/spreadsheets/d/{SHEET_ID}/edit`

### Paso 2: Crear Google Apps Script
1. En el Google Sheet, ve a **Extensiones > Apps Script**
2. Elimina el código existente
3. Copia y pega el código de `GOOGLE_APPS_SCRIPT.js` que está en este proyecto
4. Guarda el proyecto (Ctrl+S)

### Paso 3: Configurar Variable de Entorno
En tu proyecto de v0:
1. Ve a **Settings** (arriba a la derecha)
2. Selecciona **Vars**
3. Agrega una nueva variable:
   - **Nombre**: `GOOGLE_SHEETS_WEBHOOK_URL`
   - **Valor**: 
   ```
   https://script.google.com/macros/s/AKfycbysqGjAEFAvQ3GDqAnYeKnRPBaTqj7iz07p3-wi8A9_GKToFAMJ1EMb92-umUbK5NRZ/exec
   ```
4. Guarda la variable

### Paso 4: Probar la Integración
1. Abre tu aplicación (preview de v0)
2. Completa el formulario de gift card
3. Marca "Participar en sorteo"
4. Genera una gift card
5. Verifica que en tu Google Sheet se hayan creado las hojas automáticamente con los datos

## Datos Que Se Envían

Cuando alguien genera una gift card, se envía:

```json
{
  "sheetName": "Roblox",           // Determina a qué hoja ir
  "code": "XXXX-XXXX",             // Código de la tarjeta
  "raffleNumber": 50001,            // Número del sorteo (null si no participa)
  "name": "Juan Pérez",
  "phone": "1234567890",
  "product": "5 USD",
  "timestamp": "6/5/2026 10:30:45"
}
```

## Lógica de Enrutamiento a Hojas

```
Si PARTICIPA en Sorteo:
  - Sorteo Normal + Roblox     → Hoja "Roblox"
  - Sorteo Normal + Steam      → Hoja "Steam"
  - Mercado Libre + Roblox     → Hoja "RobloxML"
  - Mercado Libre + Steam      → Hoja "SteamML"

Si NO PARTICIPA en Sorteo:
  - Roblox                     → Hoja "RobloxNoParticipa"
  - Steam                      → Hoja "SteamNoParticipa"
```

## Troubleshooting

### Error: "GOOGLE_SHEETS_WEBHOOK_URL not configured"
- Verifica que agregaste la variable en Settings > Vars
- Verifica que el nombre es exacto: `GOOGLE_SHEETS_WEBHOOK_URL`

### Error 403 o "Access Denied"
- En Google Apps Script, ve a **Información**
- Verifica que el Script está corriendo como tu cuenta
- En **Permisos**, autoriza el acceso

### Los datos no se guardan
1. Abre la consola de Google Apps Script (Ctrl+Enter)
2. Ejecuta `testWebhook()` manualmente
3. Verifica los logs para ver si hay errores
4. Asegúrate de que las hojas existen con los nombres exactos

### Crear las hojas manualmente
Si prefieres crearlas antes que el script las genere automáticamente:
1. Crea 6 hojas nuevas con los nombres exactos (sin acentos)
2. En cada una, agrega los encabezados en la fila 1
3. El script agregará los datos automáticamente

## Variables de Entorno Configuradas

```
GOOGLE_SHEETS_WEBHOOK_URL = https://script.google.com/macros/s/AKfycbysqGjAEFAvQ3GDqAnYeKnRPBaTqj7iz07p3-wi8A9_GKToFAMJ1EMb92-umUbK5NRZ/exec
```

✅ Esta variable ya debe estar configurada en Settings > Vars

## Notas Importantes

- El script crea las hojas automáticamente si no existen
- Los encabezados se crean automáticamente la primera vez
- El formato de timestamp es: `6/5/2026 10:30:45` (formato argentino)
- Los números de sorteo solo aparecen si el usuario participa
- Las hojas se formatean automáticamente con colores alternados
