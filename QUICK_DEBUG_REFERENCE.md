# 🔥 Quick Debug Reference - Proxy Pool Issues

## 🎯 Problem: Available Proxies = 0

---

## ⚡ Quick Checks (Do These First)

### 1. Check Render Logs for Connection Test

**Look for**:
```
✅ Supabase connection test PASSED
```

**If NOT found** → Environment variables issue
```bash
# In Render Dashboard:
# Settings → Environment → Add:
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_anon_key_here
```

---

### 2. Send Test Proxy Message

**Send to source channel**:
```
vless://test@example.com:443?security=tls
```

**Check logs for**:
```
🔗 Found 1 proxy URLs in message
✅ Proxy successfully sent to DB
```

**If shows "Found 0"** → Proxy format issue  
**If shows error** → Database issue (see below)

---

### 3. Run Database Test

```bash
npm run test:db
```

**Look for**:
- ✅ All steps show green checkmarks
- ✅ Insert operation successful

**If fails** → See error code solutions below

---

## 🔴 Error Code Quick Fixes

### Error Code: `42P01`
**Meaning**: Table doesn't exist

**Fix**: Run in Supabase SQL Editor:
```sql
-- Create the table
CREATE TABLE IF NOT EXISTS proxies_pool (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proxy_url TEXT NOT NULL,
    proxy_fingerprint TEXT NOT NULL UNIQUE,
    proxy_type TEXT NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    used_at TIMESTAMP WITH TIME ZONE
);
```

---

### Error Code: `42501`
**Meaning**: Permission denied (RLS blocking)

**Fix**: Run in Supabase SQL Editor:
```sql
-- Disable Row Level Security
ALTER TABLE proxies_pool DISABLE ROW LEVEL SECURITY;
```

---

### Error Code: `PGRST301`
**Meaning**: API key invalid or expired

**Fix**: 
1. Go to Supabase Dashboard → Settings → API
2. Copy the **anon public** key
3. Update in Render environment variables

---

### Error Code: `ECONNREFUSED`
**Meaning**: Can't connect to Supabase

**Fix**: 
1. Check Supabase project is not paused
2. Verify SUPABASE_URL is correct
3. Check network/firewall on Render

---

## 📋 Diagnostic Log Patterns

### ✅ GOOD (Working)
```
✅ Supabase connection test PASSED
🔗 Found 2 proxy URLs in message
✅ Proxy successfully sent to DB: vless://...
✅ Proxy successfully sent to DB: vmess://...
```

### ❌ BAD (Database Error)
```
🔗 Found 2 proxy URLs in message
❌ Database Insert Error for proxy: vless://...
❌ Insert error code: 42501
```
→ **Fix**: Disable RLS (see above)

### ⚠️ WARNING (No Proxies Found)
```
📝 Extracted text length: 156 characters
🔗 Found 0 proxy URLs in message
```
→ **Fix**: Check proxy format matches regex

### ❌ CRITICAL (No Connection)
```
❌ Supabase connection test FAILED
❌ Error code: ECONNREFUSED
```
→ **Fix**: Check environment variables and Supabase status

---

## 🔧 Manual Database Check

**In Supabase SQL Editor**, run:

```sql
-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'proxies_pool';

-- Check proxy count
SELECT COUNT(*) as total,
       COUNT(*) FILTER (WHERE used = false) as available,
       COUNT(*) FILTER (WHERE used = true) as used
FROM proxies_pool;

-- See recent proxies
SELECT id, proxy_type, used, 
       substring(proxy_url, 1, 50) as url_preview,
       created_at
FROM proxies_pool
ORDER BY created_at DESC
LIMIT 10;

-- Test insert
INSERT INTO proxies_pool (proxy_url, proxy_fingerprint, proxy_type, used)
VALUES ('vless://test', 'test_123', 'vless', false);
```

**If any query fails** → Note the error and fix accordingly

---

## 🚨 Emergency Commands

### Reset ALL Proxies to Unused
```sql
UPDATE proxies_pool SET used = false, used_at = null;
```

### Delete Test Proxies
```sql
DELETE FROM proxies_pool WHERE proxy_url LIKE 'vless://test%';
```

### Drop and Recreate Table
```sql
DROP TABLE IF EXISTS proxies_pool CASCADE;
-- Then run schema.sql
```

---

## 📞 Still Not Working?

### Collect This Info:

1. **Render Logs** (last 100 lines):
   ```
   [Copy from Render Dashboard → Logs]
   ```

2. **Database Test Output**:
   ```bash
   npm run test:db
   ```

3. **Supabase Table Check**:
   ```sql
   SELECT COUNT(*) FROM proxies_pool;
   ```

4. **Manual Insert Test**:
   ```sql
   INSERT INTO proxies_pool (proxy_url, proxy_fingerprint, proxy_type, used)
   VALUES ('vless://manual_test', 'manual_fingerprint', 'vless', false);
   ```

Share these results for further diagnosis.

---

## 📚 Full Guides

- **Complete Debugging**: `DEBUGGING_PROXY_POOL.md`
- **Enhanced Logging**: `ENHANCED_LOGGING_SUMMARY.md`
- **Architecture**: `ARCHITECTURE.md`

---

**Quick Fix Priority**:
1. ✅ Check connection test log
2. ✅ Run `npm run test:db`
3. ✅ Check for error code 42501 → Disable RLS
4. ✅ Check for error code 42P01 → Create table
5. ✅ Send test proxy and check logs

---

**Version**: 2.0.1  
**Last Updated**: June 2, 2026
