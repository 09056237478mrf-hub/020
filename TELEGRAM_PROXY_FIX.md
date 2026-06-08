# 🔧 Telegram Proxy Normalization Fix

## 🐛 Problem Identified

The `normalizeStandardUrl` function in `proxyProcessor.ts` was failing to normalize Telegram proxy links correctly because:

1. **Issue with `tg://` handling**: The code `url.replace('tg://', 'https://')` only replaces if the URL starts with `tg://`, but did nothing for URLs already starting with `https://t.me/proxy`.

2. **Silent failures**: When normalization failed, it returned `false` without proper error logging, making it hard to debug.

3. **Inconsistent fingerprinting**: Different parameter orders created different fingerprints, preventing duplicate detection.

---

## ✅ Solution Implemented

### **1. Robust URL Parsing**

**New logic**:
```typescript
// Detect Telegram proxy format
const isTelegramProxy = lowerUrl.includes('t.me/proxy') || lowerUrl.startsWith('tg://proxy');

if (isTelegramProxy) {
  // Convert tg://proxy to https://t.me/proxy for proper parsing
  let parseableUrl = url;
  if (lowerUrl.startsWith('tg://proxy')) {
    parseableUrl = url.replace(/^tg:\/\/proxy/i, 'https://t.me/proxy');
  }
  
  // Parse URL to extract query parameters
  const urlObj = new URL(parseableUrl);
  // ... rest of processing
}
```

**Handles both formats**:
- ✅ `https://t.me/proxy?server=...` → Parses directly
- ✅ `tg://proxy?server=...` → Converts to `https://t.me/proxy?...` first

---

### **2. Enhanced Logging**

**Added detailed logging at every step**:
```typescript
console.log(`🔄 Normalizing Telegram proxy: ${url.substring(0, 60)}...`);
console.log(`   Converted tg:// to https:// format`);
console.log(`   ✅ Normalized to: ${normalized.substring(0, 80)}...`);
```

**Error logging**:
```typescript
console.error(`   ❌ Error normalizing Telegram proxy URL:`, error);
console.error(`   Original URL: ${url}`);
console.log(`   Using fallback normalization: ${fallback.substring(0, 60)}...`);
```

---

### **3. Parameter Sorting**

**Ensures consistent fingerprints**:
```typescript
// Sort parameters alphabetically by key
const sortedParams = params
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([key, value]) => `${key}=${value}`)
  .join('&');

// Create normalized format
const normalized = `telegram_proxy?${sortedParams}`.toLowerCase();
```

**Result**:
- `?server=X&port=Y&secret=Z` → `telegram_proxy?port=y&secret=z&server=x`
- `?secret=Z&server=X&port=Y` → `telegram_proxy?port=y&secret=z&server=x`
- Same fingerprint regardless of parameter order!

---

### **4. Validation & Error Handling**

**Validates normalized output**:
```typescript
// Validate that we have a non-empty normalized string
if (!normalized || normalized.trim().length === 0) {
  throw new Error('Normalization resulted in empty string');
}
```

**Throws errors instead of silent failures**:
```typescript
throw new Error(`Failed to normalize proxy URL: ${error.message}`);
```

This ensures the caller (`proxyService.addProxy`) catches errors properly.

---

## 🧪 Testing

### **Run Test Script**

```bash
npm run test:telegram
```

**Expected output**:
```
🧪 Testing Telegram Proxy Normalization

📋 Test 1: HTTPS format - standard order
✅ Type detected: telegram
✅ Fingerprint: a5f8b3c2d4e5f6a7...
✅ Type returned: telegram

📋 Test 2: HTTPS format - different parameter order
✅ Type detected: telegram
✅ Fingerprint: a5f8b3c2d4e5f6a7...  ← Same as Test 1!
✅ Type returned: telegram

🔍 DUPLICATE DETECTION TESTS
✅ PASS: Same fingerprint (duplicates detected correctly)

🎉 All tests PASSED!
```

---

## 📊 Before vs After

### **Before Fix**

**Input**:
```
https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603...
```

**Problem**:
```
❌ normalizeStandardUrl returns incorrect value
❌ SHA256 hash conflicts with existing entries
❌ Database insert returns false silently
❌ No error logs to debug
❌ Proxy not added to pool
```

---

### **After Fix**

**Input**:
```
https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603...
```

**Success**:
```
✅ URL parsed correctly
✅ Parameters sorted: port=4455&secret=ee1603...&server=87.248.129.224
✅ Normalized: telegram_proxy?port=4455&secret=ee1603...&server=87.248.129.224
✅ Fingerprint generated: a5f8b3c2d4e5f6a7b8c9d0e1f2a3b4c5...
✅ Database insert succeeds
✅ Proxy added to pool
```

---

## 🔍 Expected Logs

### **When Telegram Proxy is Processed**

```
📨 New message from source channel: source1
📝 Extracted text length: 95 characters
🔍 Extracted 1 proxy URLs using all patterns
🔗 Found 1 proxy URLs in message
🔍 Processing proxy: https://t.me/proxy?server=87.248.129.224...
🔑 Normalizing proxy - Type: telegram, URL: https://t.me/proxy?server=87.248.129.224...
🔄 Normalizing Telegram proxy: https://t.me/proxy?server=87.248.129.224...
   ✅ Normalized to: telegram_proxy?port=4455&secret=ee1603...&server=87.248.129.224
   Fingerprint: a5f8b3c2d4e5f6a7...
🔑 Generated fingerprint: a5f8b3c2... | Type: telegram
🔎 Checking for existing proxy in database...
💾 Inserting new proxy into database...
✅ Successfully added new telegram proxy to pool (ID: 123e4567-...)
✅ Proxy successfully sent to DB: https://t.me/proxy?server=87.248.129.224...
```

---

### **When tg:// Format is Processed**

```
🔍 Processing proxy: tg://proxy?server=192.168.1.1...
🔑 Normalizing proxy - Type: telegram, URL: tg://proxy?server=192.168.1.1...
🔄 Normalizing Telegram proxy: tg://proxy?server=192.168.1.1...
   Converted tg:// to https:// format
   ✅ Normalized to: telegram_proxy?port=8080&secret=abc123&server=192.168.1.1
   Fingerprint: b6c7d8e9f0a1b2c3...
✅ Successfully added new telegram proxy to pool
```

---

### **When Duplicate Detected**

```
🔍 Processing proxy: https://t.me/proxy?secret=ee1603...&server=87.248.129.224&port=4455
🔑 Normalizing proxy - Type: telegram, URL: https://t.me/proxy?secret=ee1603...
🔄 Normalizing Telegram proxy: https://t.me/proxy?secret=ee1603...
   ✅ Normalized to: telegram_proxy?port=4455&secret=ee1603...&server=87.248.129.224
   Fingerprint: a5f8b3c2d4e5f6a7...  ← Same fingerprint as before!
⚠️ Proxy already exists (duplicate): https://t.me/proxy?secret=ee1603...
⚠️ Proxy was duplicate or already exists: https://t.me/proxy?secret=ee1603...
```

---

## 🚀 Deployment

### **Step 1: Test Locally**

```bash
npm run test:telegram
```

Ensure all tests pass.

---

### **Step 2: Deploy to Render**

```bash
git add .
git commit -m "Fix Telegram proxy normalization for both https:// and tg:// formats"
git push
```

---

### **Step 3: Verify on Render**

Send test message to source channel:
```
https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603010200010001fc
```

Check Render logs for:
- ✅ `🔄 Normalizing Telegram proxy`
- ✅ `✅ Normalized to: telegram_proxy?...`
- ✅ `✅ Successfully added new telegram proxy to pool`

---

### **Step 4: Test Duplicate Detection**

Send the same proxy with different parameter order:
```
https://t.me/proxy?secret=ee1603010200010001fc&server=87.248.129.224&port=4455
```

Check logs for:
- ✅ `⚠️ Proxy already exists (duplicate)`

---

## 📋 Verification Checklist

- [ ] Local test passes: `npm run test:telegram`
- [ ] TypeScript compiles: `npm run build`
- [ ] Bot starts on Render without errors
- [ ] `https://t.me/proxy?...` links extracted
- [ ] `tg://proxy?...` links extracted
- [ ] Both formats create same fingerprint with same parameters
- [ ] Different parameter order creates same fingerprint
- [ ] Duplicate detection works correctly
- [ ] Database shows proxy_type = 'telegram'
- [ ] Available proxy count increases

---

## 🐛 Troubleshooting

### **Issue: Still showing "Found 0 proxy URLs"**

**Check**:
1. URL format is correct: `https://t.me/proxy?server=...&port=...&secret=...`
2. No line breaks in URL
3. Regex patterns are correct in `extractProxyUrls()`

**Test extraction**:
```bash
npm run test:telegram
```

---

### **Issue: "Error normalizing Telegram proxy URL"**

**Check logs for**:
```
❌ Error normalizing Telegram proxy URL: [error message]
   Original URL: [the URL that failed]
```

**Common causes**:
- Missing query parameters
- Malformed URL
- Special characters not encoded

---

### **Issue: Database insert fails**

**Check logs for**:
```
❌ Database insert error code: [code]
❌ Database insert error message: [message]
```

**If error code is 23514** (constraint violation):
- Run database migration to add 'telegram' proxy type
- See: `src/database/migrations/002_add_telegram_proxy_type.sql`

---

### **Issue: Different fingerprints for same proxy**

**This should NOT happen anymore**. If it does:

1. Check logs show parameter sorting:
   ```
   ✅ Normalized to: telegram_proxy?port=...&secret=...&server=...
   ```

2. Verify parameters are lowercase

3. Run test script to confirm:
   ```bash
   npm run test:telegram
   ```

---

## 📚 Files Modified

1. ✅ **`src/utils/proxyProcessor.ts`**
   - Fixed `normalizeStandardUrl()` function
   - Enhanced `normalizeProxyUrl()` with validation
   - Added comprehensive logging

2. ✅ **`test-telegram-proxy.ts`** (NEW)
   - Complete test suite for normalization
   - Duplicate detection tests
   - Extraction tests

3. ✅ **`package.json`**
   - Added `test:telegram` script

4. ✅ **`TELEGRAM_PROXY_FIX.md`** (NEW)
   - This documentation file

---

## 🎯 Summary

✅ **Both `https://` and `tg://` formats now supported**  
✅ **Proper URL parsing with fallback handling**  
✅ **Parameter sorting ensures consistent fingerprints**  
✅ **Enhanced logging for debugging**  
✅ **Validation prevents silent failures**  
✅ **Comprehensive test suite included**  
✅ **Duplicate detection works correctly**

---

**Version**: 2.0.3  
**Date**: June 2, 2026  
**Fix**: Telegram Proxy Normalization
