/**
 * Guarda las ventas y asigna los números de sorteo.
 * Antes de publicar: Configuración del proyecto > Propiedades de la secuencia de comandos,
 * agregar SHEETS_TOKEN con el mismo valor que en Netlify.
 */
const SHEETS = ["Roblox", "Steam", "RobloxML", "SteamML", "RobloxNoParticipa", "SteamNoParticipa"];
const HEADERS = ["Timestamp", "Producto", "Nombre", "Teléfono", "Código/Tarjeta", "Número del Sorteo"];

// Primer número de cada producto
const BASE = {
  normal: {
    "roblox-5 USD": 50001, "roblox-10 USD": 100001, "roblox-500 Robux": 40001, "roblox-800 Robux": 80001,
    "roblox-1000 Robux": 100001, "roblox-2000 Robux": 200001,
    "steam-5 USD": 51, "steam-10 USD": 101, "steam-20 USD": 201,
  },
  "mercado-libre": {
    "roblox-5 USD": 60001, "roblox-10 USD": 110001, "roblox-500 Robux": 45001, "roblox-800 Robux": 90001,
    "roblox-1000 Robux": 110001, "roblox-2000 Robux": 210001,
    "steam-5 USD": 1051, "steam-10 USD": 1101, "steam-20 USD": 1201,
  },
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    const token = PropertiesService.getScriptProperties().getProperty("SHEETS_TOKEN");
    if (!token || d.token !== token) return reply({ success: false, error: "No autorizado" });

    const platform = d.platform === "steam" ? "Steam" : "Roblox";
    const base = BASE[d.raffleType] && BASE[d.raffleType][d.platform + "-" + d.product];
    if (!base || !d.code) return reply({ success: false, error: "Datos inválidos" });
    const sheetName = platform + (!d.participates ? "NoParticipa" : d.raffleType === "mercado-libre" ? "ML" : "");

    // Un solo guardado a la vez: evita que dos ventas reciban el mismo número
    lock.waitLock(7000);
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // ¿El código ya está cargado? Si es la misma venta, se devuelve el mismo número
    const code = String(d.code).trim().toUpperCase();
    for (const name of SHEETS) {
      for (const row of rowsOf(ss.getSheetByName(name))) {
        if (String(row[4]).trim().toUpperCase() !== code) continue;
        if (name === sheetName && row[1] === d.product) {
          return reply({ success: true, repeated: true, raffleNumber: Number(row[5]) || null });
        }
        return reply({ success: false, error: "Ese código ya está cargado en la pestaña " + name + " (" + row[1] + ")" });
      }
    }

    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    }

    let number = "";
    if (d.participates) {
      const rows = rowsOf(sheet);
      const used = new Set(rows.map((r) => Number(r[5])));
      number = base;
      rows.forEach((r) => {
        if (r[1] === d.product) number = Math.max(number, Number(r[5]) + 1 || number);
      });
      // Algunos productos comparten rango: saltear números ya usados en la pestaña
      while (used.has(number)) number++;
    }

    // El apóstrofo obliga a guardar como texto y evita fórmulas
    const safe = (v) => (v ? "'" + String(v) : "");
    sheet.appendRow([safe(d.timestamp), safe(d.product), safe(d.name), safe(d.phone), safe(d.code), number]);
    SpreadsheetApp.flush();
    return reply({ success: true, raffleNumber: number || null });
  } catch (error) {
    return reply({ success: false, error: String(error) });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function rowsOf(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getValues();
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
