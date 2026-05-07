/**
 * Google Apps Script para recibir datos del generador de gift cards
 * Copia este código en Google Apps Script (extensions.google.com)
 * 
 * Estructura de hojas esperadas:
 * - Roblox (Sorteo Normal - participantes)
 * - Steam (Sorteo Normal - participantes)
 * - RobloxML (Sorteo Mercado Libre - participantes)
 * - SteamML (Sorteo Mercado Libre - participantes)
 * - RobloxNoParticipa (No participan)
 * - SteamNoParticipa (No participan)
 * 
 * Columnas en todas las hojas:
 * A: Timestamp
 * B: Producto
 * C: Nombre
 * D: Teléfono
 * E: Código/Tarjeta
 * F: Número del Sorteo (vacío si no participa)
 */

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // Obtener la hoja destino
    const sheetName = data.sheetName;
    const targetSheet = ss.getSheetByName(sheetName);
    
    // Si la hoja no existe, crearla
    if (!targetSheet) {
      Logger.log("Creando hoja: " + sheetName);
      createSheet(ss, sheetName);
    }
    
    const sheet = ss.getSheetByName(sheetName);
    
    // Agregar fila con los datos
    // Formato: Timestamp | Producto | Nombre | Teléfono | Código | Número de Sorteo
    sheet.appendRow([
      data.timestamp,
      data.product,
      data.name,
      data.phone,
      data.code,
      data.raffleNumber || ""
    ]);
    
    // Opcional: Formatear las celdas
    formatSheet(sheet);
    
    return ContentService.createTextOutput(
      JSON.stringify({
        success: true,
        sheet: sheetName,
        message: "Datos guardados correctamente"
      })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    Logger.log("Error: " + error.toString());
    return ContentService.createTextOutput(
      JSON.stringify({
        success: false,
        error: error.toString()
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Crea una nueva hoja con encabezados
 */
function createSheet(ss, sheetName) {
  const newSheet = ss.insertSheet(sheetName);
  
  // Agregar encabezados
  newSheet.appendRow([
    "Timestamp",
    "Producto",
    "Nombre",
    "Teléfono",
    "Código/Tarjeta",
    "Número del Sorteo"
  ]);
  
  // Formatear encabezados
  const headerRange = newSheet.getRange(1, 1, 1, 6);
  headerRange.setBackground("#4285F4");
  headerRange.setFontColor("#FFFFFF");
  headerRange.setFontWeight("bold");
  
  // Ajustar ancho de columnas
  newSheet.setColumnWidth(1, 180); // Timestamp
  newSheet.setColumnWidth(2, 120); // Producto
  newSheet.setColumnWidth(3, 150); // Nombre
  newSheet.setColumnWidth(4, 120); // Teléfono
  newSheet.setColumnWidth(5, 200); // Código
  newSheet.setColumnWidth(6, 150); // Número del Sorteo
}

/**
 * Formatea la hoja con estilos
 */
function formatSheet(sheet) {
  // Obtener última fila
  const lastRow = sheet.getLastRow();
  
  // Formatear solo si hay más de una fila (hay encabezados + datos)
  if (lastRow > 1) {
    const dataRange = sheet.getRange(2, 1, lastRow - 1, 6);
    
    // Alternar colores de fila
    const backgrounds = [];
    for (let i = 0; i < lastRow - 1; i++) {
      backgrounds.push([
        i % 2 === 0 ? "#FFFFFF" : "#F0F0F0",
        "#F0F0F0",
        "#FFFFFF",
        "#F0F0F0",
        "#FFFFFF",
        "#F0F0F0"
      ]);
    }
    dataRange.setBackgrounds(backgrounds);
  }
}

/**
 * Prueba la función (ejecutar esto manualmente para probar)
 */
function testWebhook() {
  const testData = {
    sheetName: "Roblox",
    product: "5 USD",
    name: "Test User",
    phone: "1234567890",
    code: "TEST-1234",
    raffleNumber: 50001,
    timestamp: new Date().toLocaleString("es-AR")
  };
  
  // Crear un evento simulado
  const e = {
    postData: {
      contents: JSON.stringify(testData)
    }
  };
  
  const result = doPost(e);
  Logger.log(result.getContent());
}
