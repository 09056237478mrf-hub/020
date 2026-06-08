# ✅ Deployment Checklist - v2.0.2

## 🎯 Pre-Deployment

### Code Changes
- [x] TypeScript compilation errors fixed
- [x] Telegram proxy regex patterns added
- [x] `disable_web_page_preview` removed
- [x] `link_preview_options` implemented
- [x] Proxy type 'telegram' added to types
- [x] Database schema updated
- [x] Enhanced logging in place

### Documentation
- [x] `TELEGRAM_PROXY_SUPPORT.md` created
- [x] `UPDATE_SUMMARY_v2.0.2.md` created
- [x] Migration script created
- [x] This checklist created

---

## 🚀 Deployment Steps

### Step 1: Database Migration ⭐ CRITICAL

**Run in Supabase SQL Editor**:

```sql
-- Drop old constraint
ALTER TABLE proxies_pool 
DROP CONSTRAINT IF EXISTS proxies_pool_proxy_type_check;

-- Add new constraint with 'telegram' type
ALTER TABLE proxies_pool 
ADD CONSTRAINT proxies_pool_proxy_type_check 
CHECK (proxy_type IN ('vless', 'vmess', 'ss', 'mtproto', 'trojan', 'telegram', 'other'));

-- Verify
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conrelid = 'proxies_pool'::regclass;
```

**Expected Output**:
```
         conname          |                    pg_get_constraintdef                     
--------------------------+-------------------------------------------------------------
 proxies_pool_proxy_type_check | CHECK (proxy_type = ANY (ARRAY['vless', 'vmess', ...]))
```

- [ ] Migration executed successfully
- [ ] Constraint includes 'telegram'

---

### Step 2: Local Compilation Test

```bash
npm run build
```

**Expected**:
```
✅ Compiled successfully
✅ No errors
```

- [ ] TypeScript compiles without errors
- [ ] No `disable_web_page_preview` errors

---

### Step 3: Deploy to Render

```bash
git add .
git commit -m "v2.0.2: Add Telegram proxy support and fix TypeScript"
git push
```

**Monitor in Render Dashboard**:
1. Go to Render → Your Service → Logs
2. Watch deployment logs

**Expected**:
```
==> Building...
✅ Build succeeded
==> Starting service...
🔌 Initializing Supabase connection...
✅ Supabase connection test PASSED
🤖 Telegram Content Aggregator Bot Started
```

- [ ] Build succeeded
- [ ] Service started
- [ ] No runtime errors

---

### Step 4: Test Standard Proxy

**Send to source channel**:
```
vless://test123@example.com:443?encryption=none&security=tls&type=tcp
```

**Check Render logs for**:
```
🔗 Found 1 proxy URLs in message
🔍 Processing proxy: vless://test123...
✅ Successfully added new vless proxy to pool
```

- [ ] Standard proxy extracted
- [ ] Standard proxy saved to DB
- [ ] Logs show success

---

### Step 5: Test Telegram Proxy ⭐ MAIN TEST

**Send to source channel**:
```
https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603010200010001fc
```

**Check Render logs for**:
```
🔍 Extracted 1 proxy URLs using all patterns
🔗 Found 1 proxy URLs in message
🔍 Processing proxy: https://t.me/proxy?server=87.248.129.224...
🔑 Generated fingerprint: ... | Type: telegram
✅ Successfully added new telegram proxy to pool
```

- [ ] Telegram proxy extracted
- [ ] Telegram proxy saved to DB
- [ ] Type shows as 'telegram'

---

### Step 6: Verify Database

**Run in Supabase SQL Editor**:

```sql
-- Count by type
SELECT proxy_type, COUNT(*) as count
FROM proxies_pool
GROUP BY proxy_type
ORDER BY count DESC;

-- Show recent telegram proxies
SELECT id, proxy_type, used, 
       substring(proxy_url, 1, 60) as url_preview,
       created_at
FROM proxies_pool
WHERE proxy_type = 'telegram'
ORDER BY created_at DESC
LIMIT 5;
```

**Expected**:
```
 proxy_type | count
------------+-------
 telegram   |   1+
 vless      |   X
 ...
```

- [ ] Telegram proxies in database
- [ ] proxy_type = 'telegram'
- [ ] Proxies marked as unused

---

### Step 7: Test Duplicate Detection

**Send same Telegram proxy twice** (different parameter order):

```
# Message 1
https://t.me/proxy?server=1.2.3.4&port=443&secret=abc

# Message 2
https://t.me/proxy?secret=abc&server=1.2.3.4&port=443
```

**Expected logs**:
```
# First message
✅ Successfully added new telegram proxy to pool

# Second message
⚠️ Proxy was duplicate or already exists
```

- [ ] First message: Added successfully
- [ ] Second message: Detected as duplicate
- [ ] Only one entry in database

---

### Step 8: Test Mixed Protocols

**Send message with multiple proxy types**:
```
Check these proxies:

vless://abc@example.com:443
https://t.me/proxy?server=1.2.3.4&port=443&secret=test
vmess://eyJhZGQiOiIxMjcuMC4wLjEi...
```

**Expected logs**:
```
🔍 Extracted 3 proxy URLs using all patterns
✅ Successfully added new vless proxy to pool
✅ Successfully added new telegram proxy to pool
✅ Successfully added new vmess proxy to pool
```

- [ ] All 3 proxies extracted
- [ ] All 3 saved with correct types
- [ ] Available proxy count +3

---

## 🔍 Post-Deployment Verification

### Dashboard Statistics

**Open**: `http://your-dashboard-url:3000`

**Check**:
- [ ] Total Proxies increased
- [ ] Available Proxies increased
- [ ] No error alerts

---

### Database Query

```sql
-- Overall statistics
SELECT 
  COUNT(*) as total_proxies,
  COUNT(*) FILTER (WHERE proxy_type = 'telegram') as telegram_proxies,
  COUNT(*) FILTER (WHERE used = false) as available_proxies
FROM proxies_pool;
```

**Expected**:
```
 total_proxies | telegram_proxies | available_proxies 
---------------+------------------+-------------------
            X  |        1+        |         Y
```

- [ ] Total count increased
- [ ] Telegram proxies present
- [ ] Available count > 0

---

### Worker Process

**Check worker logs** (if running):
```
🔄 Available proxies: X
📋 Processing Y queued posts
```

- [ ] Worker sees available proxies
- [ ] Worker processing queue (if any)

---

## 🐛 Troubleshooting

### Issue 1: Build Fails on Render

**Check**:
- TypeScript errors in build log
- `npm install` completed successfully
- `node_modules` not cached incorrectly

**Fix**:
```bash
# Clear build cache in Render
Settings → Clear Build Cache → Manual Deploy
```

---

### Issue 2: Constraint Violation on Insert

**Error in logs**:
```
❌ Insert error code: 23514
❌ value violates check constraint "proxies_pool_proxy_type_check"
```

**Fix**: Run database migration again (Step 1)

---

### Issue 3: Telegram Proxies Not Extracted

**Logs show**:
```
🔗 Found 0 proxy URLs in message
```

**Check**:
1. Proxy format matches: `https://t.me/proxy?server=...`
2. No line breaks in URL
3. Run test manually:
   ```typescript
   const text = 'https://t.me/proxy?server=1.2.3.4&port=443&secret=abc';
   console.log(text.match(/https:\/\/t\.me\/proxy\?[^\s]+/gi));
   ```

---

### Issue 4: Duplicate Detection Not Working

**Symptoms**: Same proxy added multiple times

**Check**:
1. Fingerprints are being generated
2. Logs show: `🔑 Generated fingerprint: ...`
3. Database has unique constraint on `proxy_fingerprint`

**Fix**:
```sql
-- Verify unique constraint exists
SELECT conname 
FROM pg_constraint 
WHERE conrelid = 'proxies_pool'::regclass 
  AND contype = 'u';
```

---

## ✅ Success Criteria

All items must be checked:

### Critical
- [ ] Database migration executed
- [ ] TypeScript compiles without errors
- [ ] Bot starts on Render
- [ ] Supabase connection test passes
- [ ] Standard proxies still work
- [ ] Telegram proxies extracted
- [ ] Telegram proxies saved to database
- [ ] Duplicate detection works

### Important
- [ ] Dashboard shows increased proxy count
- [ ] Worker sees available proxies
- [ ] No error logs on Render
- [ ] Database queries return telegram proxies

### Nice to Have
- [ ] Mixed protocol message works
- [ ] Queue processing works
- [ ] Forwarding to storage channel works

---

## 🎉 Deployment Complete

Once all checks pass:

1. **Update status**: Mark deployment as successful
2. **Monitor**: Watch Render logs for next 24 hours
3. **Document**: Note any issues encountered
4. **Notify**: Inform team of new Telegram proxy support

---

## 📞 Emergency Rollback

If critical issues occur:

```bash
# Revert code
git revert HEAD
git push

# Revert database
ALTER TABLE proxies_pool 
DROP CONSTRAINT IF EXISTS proxies_pool_proxy_type_check;

ALTER TABLE proxies_pool 
ADD CONSTRAINT proxies_pool_proxy_type_check 
CHECK (proxy_type IN ('vless', 'vmess', 'ss', 'mtproto', 'trojan', 'other'));
```

---

**Version**: 2.0.2  
**Deployment Date**: ___________  
**Deployed By**: ___________  
**Status**: ⬜ Not Started | ⬜ In Progress | ⬜ Complete | ⬜ Rolled Back
