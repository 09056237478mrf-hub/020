# 🐛 Debugging Guide: Proxy Pool Stuck at 0

## 🎯 Problem

The proxy pool remains at 0 (`Available proxies: 0`) even when proxy messages are received.

## 🔍 Enhanced Logging Implemented

### 1. Database Client (`src/database/client.ts`)

**Added**:
- ✅ Connection initialization logs
- ✅ Automatic connection test on startup
- ✅ Supabase URL and key verification (first 20 chars)
- ✅ Dashboard config accessibility test

**What to look for in logs**:
```
🔌 Initializing Supabase connection...
📍 Supabase URL: https://your-project.supabase.co
🔑 Supabase Key: eyJhbGciOiJIUzI1NiIs...
🧪 Testing Supabase connection...
✅ Supabase connection test PASSED
📊 Dashboard config accessible: Yes
```

**If you see errors**:
- ❌ Check `.env` file has correct `SUPABASE_URL` and `SUPABASE_KEY`
- ❌ Verify Supabase project is active and accessible
- ❌ Check network connectivity from Render to Supabase

---

### 2. Proxy Service (`src/services/proxyService.ts`)

**Added step-by-step logging**:
```
🔍 Processing proxy: vless://abc123...
🔑 Generated fingerprint: 9f86d081884c7d659a... | Type: vless
🔎 Checking for existing proxy in database...
💾 Inserting new proxy into database...
✅ Successfully added new vless proxy to pool (ID: 123e4567-e89b...)
```

**Error scenarios logged**:
- ❌ Database insert error with code, message, and details
- ❌ Error checking existing proxy
- ❌ Critical errors with full stack trace

**What to look for**:
- If you see `🔍 Processing proxy` but NOT `✅ Successfully added`, check the error between them
- If you see `⚠️ Proxy already exists`, the proxy is a duplicate
- If you see `❌ Database insert error`, check Supabase permissions

---

### 3. Message Handler (`src/bot/messageHandler.ts`)

**Added**:
- ✅ Text length logging
- ✅ Per-proxy success/failure logging
- ✅ Full error details for failed inserts
- ✅ Channel monitoring verification

**Expected log flow**:
```
📨 New message from source channel: source1
📝 Extracted text length: 245 characters
🔗 Found 3 proxy URLs in message
✅ Proxy successfully sent to DB: vless://abc123@example.com:443...
✅ Proxy successfully sent to DB: vmess://eyJhZGQiOiIxMjcuMC4w...
✅ Proxy successfully sent to DB: ss://YWVzLTI1Ni1nY206cGFzc3dv...
✅ Forwarded 3 proxies to storage channel: @proxy_storage
```

**If proxies not being extracted**:
```
📨 New message from source channel: source1
📝 Extracted text length: 245 characters
🔗 Found 0 proxy URLs in message  ← Problem here!
```

**If database insert failing**:
```
🔗 Found 3 proxy URLs in message
❌ Database Insert Error for proxy: vless://abc123...
❌ Full Database Error: { code: '42P01', message: 'relation "proxies_pool" does not exist' }
```

---

## 🧪 Diagnostic Steps

### Step 1: Check Supabase Connection

**Run the bot and look for**:
```
✅ Supabase connection test PASSED
```

**If you see**:
```
❌ Supabase connection test FAILED
```

**Action**:
1. Verify `.env` file exists and contains:
   ```
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_KEY=your_anon_key_here
   ```
2. Check Render environment variables match `.env`
3. Test Supabase connection manually:
   ```bash
   curl -H "apikey: YOUR_KEY" https://your-project.supabase.co/rest/v1/dashboard_config
   ```

---

### Step 2: Verify Table Exists

**Check if `proxies_pool` table exists in Supabase**:

1. Open Supabase SQL Editor
2. Run:
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public';
   ```
3. Verify `proxies_pool` is in the list

**If table missing**:
- Run the schema from `src/database/schema.sql`
- Or run migration: `src/database/migrations/001_add_proxy_storage_channel.sql`

---

### Step 3: Check Proxy Extraction

**Send a test message to source channel**:
```
vless://test123@example.com:443?encryption=none&security=tls&type=tcp&host=example.com#TestProxy
```

**Look for in logs**:
```
🔗 Found 1 proxy URLs in message
```

**If shows `Found 0 proxy URLs`**:
- Problem: Regex not matching proxy format
- Check `src/utils/proxyProcessor.ts` → `extractProxyUrls()` function
- Verify proxy URL format matches regex patterns

---

### Step 4: Check Database Permissions

**If you see**:
```
❌ Database insert error: FetchError: request to https://...supabase.co failed
```

**Action**:
1. Check Supabase project is not paused
2. Verify API key has correct permissions
3. Check Supabase dashboard → Settings → API → anon key

**If you see**:
```
❌ Database insert error code: 42501
❌ Database insert error message: permission denied for table proxies_pool
```

**Action**:
1. Enable Row Level Security (RLS) policies
2. Or disable RLS for development:
   ```sql
   ALTER TABLE proxies_pool DISABLE ROW LEVEL SECURITY;
   ```

---

### Step 5: Test Manual Insert

**In Supabase SQL Editor**:
```sql
INSERT INTO proxies_pool (proxy_url, proxy_fingerprint, proxy_type, used)
VALUES ('vless://test', 'test_fingerprint_123', 'vless', false);
```

**If successful**:
- Table exists and permissions are OK
- Problem is in the bot code

**If fails**:
- Check error message
- Verify table schema matches `src/database/schema.sql`

---

## 🔍 Common Issues & Solutions

### Issue 1: Environment Variables Not Loaded

**Symptoms**:
```
❌ Missing Supabase credentials in environment variables
```

**Solution**:
```bash
# Check if .env file exists
ls -la .env

# On Render, check Environment Variables tab
# Make sure SUPABASE_URL and SUPABASE_KEY are set
```

---

### Issue 2: Table Schema Mismatch

**Symptoms**:
```
❌ Database insert error code: 42703
❌ column "proxy_storage_channel" does not exist
```

**Solution**:
Run migration:
```sql
ALTER TABLE dashboard_config 
ADD COLUMN IF NOT EXISTS proxy_storage_channel TEXT NOT NULL DEFAULT '@proxy_storage';
```

---

### Issue 3: Row Level Security (RLS) Blocking Inserts

**Symptoms**:
```
❌ Database insert error code: 42501
❌ permission denied for table proxies_pool
```

**Solution**:
```sql
-- Option 1: Disable RLS (for development)
ALTER TABLE proxies_pool DISABLE ROW LEVEL SECURITY;

-- Option 2: Add policy (for production)
CREATE POLICY "Allow all operations" ON proxies_pool
FOR ALL USING (true);
```

---

### Issue 4: Duplicate Proxies

**Symptoms**:
```
⚠️ Proxy was duplicate or already exists: vless://abc123...
```

**Not an error**: This means the proxy fingerprinting is working correctly.

**To verify proxies exist**:
```sql
SELECT COUNT(*) FROM proxies_pool;
SELECT * FROM proxies_pool ORDER BY created_at DESC LIMIT 10;
```

---

### Issue 5: Proxy Regex Not Matching

**Symptoms**:
```
📝 Extracted text length: 245 characters
🔗 Found 0 proxy URLs in message
```

**Solution**:
Check proxy format in `src/utils/proxyProcessor.ts`:
```typescript
const proxyPatterns = [
  /vless:\/\/[^\s]+/gi,
  /vmess:\/\/[^\s]+/gi,
  /ss:\/\/[^\s]+/gi,
  /trojan:\/\/[^\s]+/gi,
  /mtproto:\/\/[^\s]+/gi,
];
```

Test your proxy format against these regex patterns.

---

## 📋 Quick Diagnostic Checklist

Run through this checklist:

1. **Supabase Connection**:
   - [ ] Logs show `✅ Supabase connection test PASSED`
   - [ ] Environment variables are set correctly
   - [ ] Supabase project is active

2. **Database Schema**:
   - [ ] `proxies_pool` table exists
   - [ ] Table has columns: `id`, `proxy_url`, `proxy_fingerprint`, `proxy_type`, `used`
   - [ ] RLS is disabled or policies allow inserts

3. **Proxy Extraction**:
   - [ ] Logs show `🔗 Found X proxy URLs in message` (X > 0)
   - [ ] Test message contains valid proxy format (vless://, vmess://, etc.)

4. **Bot Configuration**:
   - [ ] Source channels configured in dashboard
   - [ ] Bot is monitoring correct channels
   - [ ] Bot has admin permissions in source channels

5. **Database Inserts**:
   - [ ] Logs show `✅ Proxy successfully sent to DB`
   - [ ] No `❌ Database Insert Error` messages
   - [ ] Can insert manually in Supabase SQL Editor

---

## 🚨 Emergency Debug Command

If still not working, add this temporary debug endpoint:

**In `src/index.ts`**, add before `bot.launch()`:
```typescript
// Temporary debug command
bot.command('testdb', async (ctx) => {
  try {
    const testProxy = 'vless://test123@example.com:443?test';
    const success = await proxyService.addProxy(testProxy);
    await ctx.reply(`Test proxy insert: ${success ? 'SUCCESS' : 'FAILED'}`);
  } catch (error) {
    await ctx.reply(`Error: ${error}`);
  }
});
```

Then send `/testdb` to your bot and see the response.

---

## 📞 Support

If issue persists after all checks:

1. **Share logs**: Copy the full log output from Render
2. **Check Supabase logs**: Supabase Dashboard → Logs
3. **Verify schema**: Export table schema from Supabase and compare with `schema.sql`

---

**Updated**: June 2, 2026  
**Version**: 2.0.1 - Enhanced Debugging
