# Google Sheets Integration Setup

## Overview
The dual raffle system is configured to automatically export raffle entries to Google Sheets. This document explains how to set up the integration.

## Architecture

### Two Independent Raffles
- **Sorteo Normal**: Starting numbers at 50001 (Roblox) and 51 (Steam)
- **Mercado Libre**: Starting numbers at 60001 (Roblox) and 1051 (Steam)

Each raffle type maintains its own independent sequence and will be exported to separate sheets in Google Sheets.

## Setting Up Google Sheets Export

### Option 1: Using Google Apps Script (Recommended)

1. **Create a Google Sheet**
   - Go to [sheets.google.com](https://sheets.google.com)
   - Create a new spreadsheet named "Gift Card Raffles"
   - Create two sheets:
     - "Sorteo Normal"
     - "Sorteo Mercado Libre"
   - Add headers to each sheet:
     ```
     Timestamp | Tipo | Código | Raffle # | Nombre | Teléfono | Plataforma | Producto
     ```

2. **Create Google Apps Script**
   - Open your Google Sheet
   - Click Tools → Apps Script
   - Replace the code with:

```javascript
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSheet();
  const data = JSON.parse(e.postData.contents);
  
  // Determine which sheet to use
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetName = data.type === "normal" ? "Sorteo Normal" : "Sorteo Mercado Libre";
  const targetSheet = ss.getSheetByName(sheetName);
  
  if (!targetSheet) {
    return ContentService.createTextOutput(JSON.stringify({
      error: "Sheet not found"
    })).setMimeType(ContentService.MimeType.JSON);
  }
  
  // Append data
  targetSheet.appendRow([
    new Date().toLocaleString("es-AR"),
    data.type === "normal" ? "Normal" : "Mercado Libre",
    data.code,
    data.raffleNumber || "",
    data.name || "",
    data.phone || "",
    data.platform,
    data.product
  ]);
  
  return ContentService.createTextOutput(JSON.stringify({
    success: true
  })).setMimeType(ContentService.MimeType.JSON);
}
```

3. **Deploy as Web App**
   - Click Deploy → New Deployment
   - Select Type: "Web app"
   - Execute as: Your email
   - Who has access: "Anyone"
   - Click Deploy
   - Copy the deployment URL

4. **Set Environment Variable**
   - Add to your `.env.local`:
   ```
   GOOGLE_SHEETS_WEBHOOK_URL=<your-apps-script-url>
   ```

### Option 2: Using Vercel Environment Variables

If using the Vercel UI:
1. Go to your project Settings → Environment Variables
2. Add:
   - `GOOGLE_SHEETS_WEBHOOK_URL`: Your Apps Script web app URL

## How It Works

1. User selects raffle type (Normal or Mercado Libre)
2. When they generate a gift card and participate in the raffle:
   - API generates a raffle number specific to that raffle type
   - Entry is saved in memory (and can be persisted to database)
   - Webhook is triggered to send data to Google Sheets
3. Google Apps Script receives the data and appends it to the appropriate sheet

## In-Memory Storage

Currently, entries are stored in memory. For production use with persistent data:

### Upgrade Path
1. Add a database integration (Supabase, Neon, etc.)
2. Create `raffle_entries` table:
   ```sql
   CREATE TABLE raffle_entries (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     type VARCHAR(20) NOT NULL, -- 'normal' or 'mercado-libre'
     code VARCHAR(255) NOT NULL,
     raffle_number INTEGER,
     name VARCHAR(255),
     phone VARCHAR(10),
     platform VARCHAR(50),
     product VARCHAR(100),
     created_at TIMESTAMP DEFAULT NOW()
   );
   ```
3. Update `/app/api/export-sheets/route.ts` to use database instead of in-memory array

## Testing

### Test Raffle Type Selection
1. Open the app
2. Select "Sorteo Normal" from the raffle type dropdown
3. Fill in the form and generate a gift card
4. Check your Google Sheet's "Sorteo Normal" tab for the entry

### Test Mercado Libre
1. Select "Mercado Libre" from the raffle type dropdown
2. Generate another gift card
3. Check your Google Sheet's "Sorteo Mercado Libre" tab

### Verify Independent Sequences
- Normal Roblox: Should start at #50001
- Mercado Libre Roblox: Should start at #60001
- They should increment independently

## Troubleshooting

### Entries not appearing in Google Sheets
1. Check if `GOOGLE_SHEETS_WEBHOOK_URL` is set correctly
2. Verify the Apps Script deployment URL is accessible
3. Check browser console for any fetch errors
4. Check the `/api/export-sheets` endpoint logs

### Wrong numbers showing
- Verify the raffle type is being selected correctly in the UI
- Check that different raffle types are generating different number ranges

### Database Migration
When ready to move from in-memory to database storage:
1. Set up your database integration
2. Update `export-sheets/route.ts` to use database operations
3. No changes needed to the frontend or generate route

## API Endpoints

### POST /api/generate
Generates a gift card and optionally creates a raffle entry

**Request:**
```json
{
  "platform": "roblox",
  "product": "5 USD",
  "code": "XXXX-XXXX",
  "name": "Juan Pérez",
  "phone": "1234",
  "participates": true,
  "raffleType": "normal"
}
```

**Response:**
```json
{
  "success": true,
  "templateUrl": "...",
  "code": "XXXX-XXXX",
  "raffleNumber": 50001,
  "platform": "roblox",
  "product": "5 USD",
  "raffleType": "normal"
}
```

### POST /api/export-sheets
Records a raffle entry and sends to Google Sheets

### GET /api/export-sheets
Retrieves stored entries (optional `?type=normal` or `?type=mercado-libre`)

