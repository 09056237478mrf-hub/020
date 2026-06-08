# 🔗 Telegram Proxy Link Support

## 🎯 What Was Added

Version 2.0.2 adds support for Telegram's native proxy links in addition to standard proxy protocols.

---

## 📊 Supported Proxy Formats

### 1. **Standard Proxy Protocols** (Already Supported)

- ✅ `vless://` - VLESS protocol
- ✅ `vmess://` - VMess protocol  
- ✅ `ss://` - Shadowsocks
- ✅ `trojan://` - Trojan protocol
- ✅ `mtproto://` - MTProto proxy

### 2. **Telegram Proxy Links** ⭐ NEW

- ✅ `https://t.me/proxy?server=...&port=...&secret=...`
- ✅ `tg://proxy?server=...&port=...&secret=...`

**Example**:
```
https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603010200010001fc...
```

---

## 🔧 Technical Changes

### **1. Updated Regex Patterns** (`proxyProcessor.ts`)

**Added patterns**:
```typescript
/https:\/\/t\.me\/proxy\?[^\s]+/gi
/tg:\/\/proxy\?[^\s]+/gi
```

**Now extracts**:
- All standard protocols (vless, vmess, ss, trojan, mtproto)
- Telegram web links (`https://t.me/proxy?...`)
- Telegram app links (`tg://proxy?...`)

---

### **2. Enhanced Normalization** (`proxyProcessor.ts`)

**For Telegram proxy links**:
- Extracts query parameters
- Sorts parameters alphabetically for consistent fingerprinting
- Generates unique hash even if parameters are in different order

**Example**:
```typescript
Input:  https://t.me/proxy?server=1.2.3.4&port=443&secret=abc
Output: telegram_proxy?port=443&secret=abc&server=1.2.3.4
```

This ensures the same proxy with different parameter order is detected as duplicate.

---

### **3. New Proxy Type** (`types/index.ts`)

**Added to enum**:
```typescript
proxy_type: 'vless' | 'vmess' | 'ss' | 'mtproto' | 'trojan' | 'telegram' | 'other'
```

---

### **4. Database Schema Update** (`schema.sql`)

**Updated CHECK constraint**:
```sql
CHECK (proxy_type IN ('vless', 'vmess', 'ss', 'mtproto', 'trojan', 'telegram', 'other'))
```

---

### **5. Fixed TypeScript Compilation**

**Removed deprecated property**:
- ❌ `disable_web_page_preview: true` (deprecated)
- ✅ `link_preview_options: { is_disabled: true }` (correct)

**Files fixed**:
- `src/bot/messageHandler.ts`
- `src/worker.ts`

---

## 🚀 Migration Steps

### **Step 1: Update Database Schema**

Run in Supabase SQL Editor:

```sql
-- Drop old constraint
ALTER TABLE proxies_pool 
DROP CONSTRAINT IF EXISTS proxies_pool_proxy_type_check;

-- Add new constraint with 'telegram' type
ALTER TABLE proxies_pool 
ADD CONSTRAINT proxies_pool_proxy_type_check 
CHECK (proxy_type IN ('vless', 'vmess', 'ss', 'mtproto', 'trojan', 'telegram', 'other'));
```

Or execute: `src/database/migrations/002_add_telegram_proxy_type.sql`

---

### **Step 2: Deploy Updated Code**

```bash
git add .
git commit -m "Add Telegram proxy link support and fix TypeScript compilation"
git push
```

---

### **Step 3: Test**

Send a message to your source channel:

```
https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603010200010001fc
```

**Expected logs**:
```
📨 New message from source channel: source1
📝 Extracted text length: 95 characters
🔍 Extracted 1 proxy URLs using all patterns
🔗 Found 1 proxy URLs in message
🔍 Processing proxy: https://t.me/proxy?server=87.248.129.224...
🔑 Generated fingerprint: a5f8b3c2... | Type: telegram
💾 Inserting new proxy into database...
✅ Successfully added new telegram proxy to pool
✅ Proxy successfully sent to DB: https://t.me/proxy?server=87.248.129.224...
```

---

## 📋 Example Test Messages

### Test 1: Single Telegram Proxy

```
https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603010200010001fc
```

**Expected**:
- ✅ Extracted: 1 proxy
- ✅ Type: telegram
- ✅ Saved to database

---

### Test 2: Mixed Protocols

```
Check out these proxies:

vless://abc123@example.com:443?encryption=none
https://t.me/proxy?server=1.2.3.4&port=443&secret=abc123
vmess://eyJhZGQiOiIxMjcuMC4wLjEi...
```

**Expected**:
- ✅ Extracted: 3 proxies
- ✅ Types: vless, telegram, vmess
- ✅ All saved to database

---

### Test 3: Telegram App Link

```
tg://proxy?server=192.168.1.1&port=8080&secret=xyz789
```

**Expected**:
- ✅ Extracted: 1 proxy
- ✅ Type: telegram
- ✅ Saved to database

---

### Test 4: Duplicate Detection

Send the same Telegram proxy twice (even with different parameter order):

```
# First message
https://t.me/proxy?server=1.2.3.4&port=443&secret=abc

# Second message (different order)
https://t.me/proxy?secret=abc&server=1.2.3.4&port=443
```

**Expected**:
- ✅ First: Successfully added
- ✅ Second: Detected as duplicate (same fingerprint)

---

## 🔍 How Fingerprinting Works

### Standard Proxies

**Input**:
```
vless://abc123@example.com:443?encryption=none#MyChannel
```

**Normalized**:
```
vless://abc123@example.com:443?encryption=none
(# and everything after removed, then lowercased)
```

**Fingerprint**: `SHA256(normalized)`

---

### Telegram Proxies ⭐

**Input**:
```
https://t.me/proxy?server=1.2.3.4&port=443&secret=abc
```

**Normalized**:
```
telegram_proxy?port=443&secret=abc&server=1.2.3.4
(parameters sorted alphabetically)
```

**Fingerprint**: `SHA256(normalized)`

This ensures duplicate detection even if:
- Parameters are in different order
- One uses `https://` and another uses `tg://`
- Extra spaces or formatting differences exist

---

## 📊 Database Query Examples

### Count by Proxy Type

```sql
SELECT proxy_type, COUNT(*) as count
FROM proxies_pool
GROUP BY proxy_type
ORDER BY count DESC;
```

**Expected Output**:
```
 proxy_type | count
------------+-------
 telegram   |   45
 vless      |   23
 vmess      |   18
 ss         |    8
 trojan     |    3
```

---

### Show Recent Telegram Proxies

```sql
SELECT id, 
       substring(proxy_url, 1, 60) as url_preview,
       used,
       created_at
FROM proxies_pool
WHERE proxy_type = 'telegram'
ORDER BY created_at DESC
LIMIT 10;
```

---

### Test Telegram Proxy Insert

```sql
INSERT INTO proxies_pool (proxy_url, proxy_fingerprint, proxy_type, used)
VALUES (
  'https://t.me/proxy?server=test.example.com&port=443&secret=test123',
  'test_fingerprint_telegram',
  'telegram',
  false
);

-- Verify
SELECT * FROM proxies_pool WHERE proxy_type = 'telegram' ORDER BY created_at DESC LIMIT 1;

-- Clean up
DELETE FROM proxies_pool WHERE proxy_fingerprint = 'test_fingerprint_telegram';
```

---

## 🐛 Troubleshooting

### Issue 1: Telegram Proxies Not Extracted

**Symptoms**:
```
📝 Extracted text length: 95 characters
🔍 Extracted 0 proxy URLs using all patterns
```

**Check**:
1. Verify proxy format: `https://t.me/proxy?server=...&port=...&secret=...`
2. Check for typos in URL
3. Ensure no spaces breaking the URL

---

### Issue 2: Database Insert Fails (proxy_type)

**Symptoms**:
```
❌ Insert error code: 23514
❌ Insert error message: value violates check constraint
```

**Solution**: Run migration to add 'telegram' to allowed types:
```sql
ALTER TABLE proxies_pool 
DROP CONSTRAINT IF EXISTS proxies_pool_proxy_type_check;

ALTER TABLE proxies_pool 
ADD CONSTRAINT proxies_pool_proxy_type_check 
CHECK (proxy_type IN ('vless', 'vmess', 'ss', 'mtproto', 'trojan', 'telegram', 'other'));
```

---

### Issue 3: TypeScript Compilation Error

**Error**:
```
error TS2345: Argument of type '{ disable_web_page_preview: boolean; }' is not assignable
```

**Solution**: Code already fixed. Run `npm run build` to compile.

---

## ✅ Verification Checklist

After deployment:

- [ ] Bot starts without TypeScript errors (`npm run build`)
- [ ] Supabase connection test passes
- [ ] Database schema updated (telegram proxy type allowed)
- [ ] Send Telegram proxy link → Extracted and saved
- [ ] Send standard proxy → Still works
- [ ] Send mixed protocols → All extracted
- [ ] Duplicate Telegram proxy → Detected correctly
- [ ] Check database: `SELECT COUNT(*) FROM proxies_pool WHERE proxy_type = 'telegram'`

---

## 📚 Related Files

- **Extraction Logic**: `src/utils/proxyProcessor.ts`
- **Database Schema**: `src/database/schema.sql`
- **Migration**: `src/database/migrations/002_add_telegram_proxy_type.sql`
- **Type Definitions**: `src/types/index.ts`
- **Message Handler**: `src/bot/messageHandler.ts`

---

## 🎯 Summary

✅ **Telegram proxy links now supported**  
✅ **Standard proxies still work**  
✅ **TypeScript compilation fixed**  
✅ **Duplicate detection works for all types**  
✅ **Database schema updated**  
✅ **Backward compatible**

---

**Version**: 2.0.2  
**Date**: June 2, 2026  
**Feature**: Telegram Proxy Link Support
