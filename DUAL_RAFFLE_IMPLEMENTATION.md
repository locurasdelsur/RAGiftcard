# Dual Raffle System Implementation Summary

## ✅ What's Been Implemented

### 1. **UI Changes** (app/page.tsx)
- ✅ Added `RaffleType` type: `"normal" | "mercado-libre"`
- ✅ Added raffle type selector dropdown with emojis:
  - 📝 Sorteo Normal
  - 🛒 Mercado Libre
- ✅ Integrated raffle type into form submission
- ✅ Default selection: "normal"

### 2. **API Route Updates** (app/api/generate/route.ts)
- ✅ Separate base numbers for each raffle type and platform
- ✅ Independent raffle number sequences:
  - **Normal Raffle**:
    - Roblox: 50001-50999+
    - Steam: 51-150+
  - **Mercado Libre**:
    - Roblox: 60001-60999+
    - Steam: 1051-1150+
- ✅ Validation for raffle type parameter
- ✅ Integration with export-sheets endpoint

### 3. **Export Sheets Endpoint** (app/api/export-sheets/route.ts)
- ✅ POST endpoint to record raffle entries
- ✅ GET endpoint to retrieve entries (with optional type filter)
- ✅ In-memory storage (can be upgraded to database)
- ✅ Webhook support for Google Sheets integration
- ✅ Stores: type, code, raffle number, name, phone, platform, product, timestamp

### 4. **Google Sheets Integration Ready**
- ✅ Environment variable support: `GOOGLE_SHEETS_WEBHOOK_URL`
- ✅ Automatic fallback if webhook unavailable (doesn't block gift card generation)
- ✅ Complete setup guide included

## 📊 Number Sequence Details

### Roblox Platform
```
Normal:        50001, 50002, 50003, ...
Mercado Libre: 60001, 60002, 60003, ...
```

### Steam Platform
```
Normal:        51, 52, 53, ...
Mercado Libre: 1051, 1052, 1053, ...
```

Each raffle type has completely independent counting.

## 🔄 Data Flow

```
User selects raffle type (Normal or Mercado Libre)
    ↓
Generates gift card with code
    ↓
If participates in raffle:
    ├→ Get next number (type-specific sequence)
    ├→ Send to /api/export-sheets
    │  ├→ Store in memory
    │  └→ Send to Google Sheets webhook (if configured)
    └→ Display gift card with raffle number
    
Separate entry stored for each raffle type
```

## 📁 Files Modified/Created

### Modified
- `app/page.tsx` - Added raffle type selector UI
- `app/api/generate/route.ts` - Added raffle type support and separate sequences

### Created
- `app/api/export-sheets/route.ts` - New endpoint for storing/exporting entries
- `GOOGLE_SHEETS_SETUP.md` - Complete setup instructions
- `DUAL_RAFFLE_IMPLEMENTATION.md` - This file

## 🚀 Next Steps

### To Enable Google Sheets Integration
1. Follow the instructions in `GOOGLE_SHEETS_SETUP.md`
2. Create a Google Sheet with two sheets: "Sorteo Normal" and "Sorteo Mercado Libre"
3. Create a Google Apps Script to handle POST requests
4. Set `GOOGLE_SHEETS_WEBHOOK_URL` environment variable
5. Test with both raffle types

### To Use Database Instead of In-Memory Storage
1. Add a database integration (Supabase, Neon, etc.)
2. Create raffle_entries table with columns: type, code, raffle_number, name, phone, platform, product, created_at
3. Update `app/api/export-sheets/route.ts` to use database operations
4. Update `/api/export-sheets` GET endpoint to query from database

### For Production
- Consider implementing rate limiting on the API
- Add audit logging for raffle entries
- Implement proper error handling and retry logic
- Consider database migrations for persistent storage

## ✨ Features

✅ **Independent Raffles**: Normal and Mercado Libre have separate number sequences  
✅ **User-Selectable**: Dropdown in UI to choose raffle type  
✅ **Automatic Exports**: Entries automatically sent to Google Sheets (when configured)  
✅ **Graceful Degradation**: Gift cards still generate even if export fails  
✅ **Type-Safe**: Full TypeScript support with RaffleType union type  
✅ **Flexible Storage**: Easy to upgrade from in-memory to database  
✅ **Well-Documented**: Complete setup guide and API documentation  

## 🧪 Testing Checklist

- [ ] Select "Sorteo Normal" and generate gift card with raffle participation
- [ ] Verify raffle number starts at 50001 (Roblox) or 51 (Steam)
- [ ] Generate another card, verify number increments
- [ ] Select "Mercado Libre" and generate gift card
- [ ] Verify raffle number starts at 60001 (Roblox) or 1051 (Steam)
- [ ] Generate another card, verify independent increment
- [ ] Check GET /api/export-sheets?type=normal returns correct count
- [ ] Check GET /api/export-sheets?type=mercado-libre returns correct count
- [ ] Set up Google Sheets webhook and verify entries appear

## 📝 Notes

- Numbers are only generated when user participates in raffle (checkbox enabled)
- Both raffle types are completely independent
- Numbers display as just the number (e.g., #50001) without type suffix
- API endpoint is ready for Google Sheets Apps Script integration
- In-memory storage means data is lost on server restart (upgrade to DB for persistence)

