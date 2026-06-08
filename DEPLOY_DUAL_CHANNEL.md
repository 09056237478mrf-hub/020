# 🚀 Dual-Channel Architecture - Deployment Checklist

## Quick Summary

✅ **Dual-channel architecture** implemented  
✅ **Hardcoded signature** removed  
✅ **Dashboard proxy counter** fixed  
✅ **TypeScript compilation** successful  
✅ **Backward compatibility** maintained  

---

## 🎯 What Changed

### 1. Channel Architecture
- **Channel A** (proxy_feeder_channel): Extracts ONLY proxies
- **Channel B** (content_feeder_channel): Processes movie/series posts

### 2. Signature Fix
- Removed hardcoded `[📢 عضویت در کانال]` text
- Now uses ONLY user-configured signature

### 3. Dashboard Stats
- Enhanced logging for proxy counts
- Accurate Total/Used/Available calculation

---

## 📋 Pre-Deployment Checklist

### ✅ Code Compilation
```bash
npx tsc
# Exit code should be 0
```

### ✅ Database Migration Ready
File created: `src/database/migrations/003_add_dual_channel_architecture.sql`

### ✅ Files Modified
- `src/types/index.ts` - Added new channel fields
- `src/bot/messageHandler.ts` - Complete rewrite
- `src/utils/proxyProcessor.ts` - Removed hardcoded signature
- `src/worker.ts` - Added default values
- `src/dashboard/server.ts` - Enhanced stats logging

---

## 🚀 Deployment Steps

### Step 1: Commit & Push

```bash
git add .
git commit -m "feat: Dual-channel architecture + hardcoded signature fix + dashboard stats fix"
git push origin main
```

### Step 2: Render Auto-Deploy

Render will automatically:
1. Pull latest code
2. Run `npm install`
3. Run `npm run build` (TypeScript compilation)
4. Run `npm run migrate` (database updates)
5. Restart bot

**Monitor**: Render dashboard → "Logs" tab

---

## 🎛️ Post-Deployment Configuration

### Step 1: Run Database Migration

If migration doesn't run automatically on Render:

```bash
# SSH into Render or use Render Shell
npm run migrate
```

Verify:
```sql
SELECT proxy_feeder_channel, content_feeder_channel 
FROM dashboard_config 
LIMIT 1;
```

### Step 2: Update Dashboard Config

**Option A: Via API**

```bash
curl -X PUT https://your-app.onrender.com/api/config \
  -H "Authorization: Bearer YOUR_ADMIN_PASSWORD" \
  -H "Content-Type: application/json" \
  -d '{
    "proxy_feeder_channel": "@your_proxy_source_channel",
    "content_feeder_channel": "@your_movie_admin_channel",
    "signature_text": "Your Channel Name",
    "signature_link": "https://t.me/yourchannel"
  }'
```

**Option B: Via Database (Supabase Dashboard)**

```sql
UPDATE dashboard_config
SET 
  proxy_feeder_channel = '@your_proxy_source_channel',
  content_feeder_channel = '@your_movie_admin_channel',
  signature_text = 'Your Channel Name',
  signature_link = 'https://t.me/yourchannel',
  updated_at = NOW()
WHERE id = (SELECT id FROM dashboard_config ORDER BY created_at DESC LIMIT 1);
```

### Step 3: Verify Configuration

```bash
curl -H "Authorization: Bearer YOUR_ADMIN_PASSWORD" \
     https://your-app.onrender.com/api/config
```

Expected response should include:
```json
{
  "proxy_feeder_channel": "@your_proxy_source_channel",
  "content_feeder_channel": "@your_movie_admin_channel",
  "signature_text": "Your Channel Name",
  "signature_link": "https://t.me/yourchannel"
}
```

---

## 🧪 Testing

### Test 1: Channel A (Proxy Feeder)

**Action**: Send a message with proxies to Channel A

**Message**:
```
vless://server.com:443?encryption=none...
vmess://base64encodedconfig...

Random text here (should be ignored)
```

**Expected Logs on Render**:
```
📨 New message from channel: your_proxy_source_channel
🔗 CHANNEL A (Proxy Feeder): Processing proxy-only message
🔗 CHANNEL A: Found 2 proxy URLs
✅ CHANNEL A: Proxy saved to pool: vless://server...
✅ CHANNEL A: Proxy saved to pool: vmess://...
✅ Forwarded 2 proxies to storage channel
✅ CHANNEL A: Processing complete
```

**Verify**:
- Check `proxies_pool` table → 2 new rows
- Check storage channel → proxies forwarded
- Target channel → NO new message (correct!)

### Test 2: Channel B (Content Feeder)

**Action**: Send a movie post to Channel B

**Message** (with photo):
```
🎬 Movie Name (2024)

Genre: Action
Quality: 1080p

Great film! [OLD PROXY](vless://old...)

@oldchannel
```

**Expected Logs**:
```
📨 New message from channel: your_movie_admin_channel
🎬 CHANNEL B (Content Feeder): Processing movie/series post
📝 CHANNEL B: Original text length: 120 characters, entities: 2
🧹 CHANNEL B: Cleaned text length: 70 characters
✅ CHANNEL B: Sent photo post to target channel
```

**Expected Output on Target Channel**:
```
🎬 Movie Name (2024)

Genre: Action
Quality: 1080p

Great film!

━━━━━━━━━━━━━━━━━━━━

[پروکسی 1](vless://...) | [پروکسی 2](vmess://...) | [پروکسی 3](ss://...)

━━━━━━━━━━━━━━━━━━━━

Your Channel Name
https://t.me/yourchannel
```

**Verify**:
- ❌ No old proxy link
- ❌ No @oldchannel mention
- ✅ Clean movie description
- ✅ Fresh proxies from pool
- ✅ YOUR signature (not hardcoded text)

### Test 3: Dashboard Stats

**Action**: Check proxy statistics

```bash
curl -H "Authorization: Bearer YOUR_PASSWORD" \
     https://your-app.onrender.com/api/stats/proxies
```

**Expected Response**:
```json
{
  "total": 25,
  "used": 12,
  "available": 13
}
```

**Verify Math**:
- `available = total - used`
- Numbers match Supabase `proxies_pool` table reality

---

## 🔍 Monitoring

### Key Log Patterns to Watch

#### ✅ Good Signs

```
🔗 CHANNEL A (Proxy Feeder): Processing proxy-only message
✅ CHANNEL A: Proxy saved to pool
🎬 CHANNEL B (Content Feeder): Processing movie/series post
✅ CHANNEL B: Sent photo post to target channel
📊 Proxy Stats - Total: X, Used: Y, Available: Z
```

#### ❌ Warning Signs

```
⚠️ CHANNEL A: No proxies found in message, ignoring
⚠️ CHANNEL B: Text too short after cleaning (5 chars), ignoring
⏳ CHANNEL B: Not enough proxies (need 6, have 2), queueing post
```

#### ❌ Error Signs

```
❌ CHANNEL A: Database error
❌ CHANNEL B: Error sending photo post
❌ Failed to fetch proxy stats
Error handling channel post:
```

### Dashboard Endpoints to Monitor

1. **Health Check**:
   ```bash
   curl https://your-app.onrender.com/health
   ```

2. **All Stats**:
   ```bash
   curl -H "Authorization: Bearer YOUR_PASSWORD" \
        https://your-app.onrender.com/api/stats
   ```

3. **Queue Status**:
   ```bash
   curl -H "Authorization: Bearer YOUR_PASSWORD" \
        https://your-app.onrender.com/api/stats/queue
   ```

---

## 🐛 Troubleshooting

### Issue: "No configuration found"

**Cause**: Dashboard config not set up

**Fix**:
```sql
-- Via Supabase Dashboard
INSERT INTO dashboard_config (
  target_channel_id,
  proxy_storage_channel,
  proxy_feeder_channel,
  content_feeder_channel,
  proxy_count,
  hyperlink_text,
  signature_text,
  signature_link,
  source_channels
) VALUES (
  '@your_target_channel',
  '@your_storage_channel',
  '@your_proxy_source',
  '@your_movie_admin',
  6,
  'پروکسی',
  'Your Channel',
  'https://t.me/yourchannel',
  ARRAY['@legacy_channel']
);
```

### Issue: Messages not being processed

**Check**:
1. Channel usernames match config exactly
2. Bot is admin in all channels
3. Bot has read permissions

**Debug**:
```
Look for log: "⏭️ Ignoring message from non-monitored channel: X"
```

### Issue: Hardcoded signature still appearing

**Check**:
1. Verify compiled code: `cat dist/utils/proxyProcessor.js | grep "عضویت در کانال"`
   - Should return nothing
2. Clear config cache:
   ```bash
   # Restart the bot
   # Or call clearCache() via code
   ```

### Issue: Dashboard shows wrong proxy count

**Check**:
1. Verify Supabase connection
2. Check `is_used` column exists and has correct data type (boolean)
3. Look for stats logs: `📊 Proxy Stats Request`

**Manual verification**:
```sql
-- Total
SELECT COUNT(*) FROM proxies_pool;

-- Used
SELECT COUNT(*) FROM proxies_pool WHERE is_used = true;

-- Available
SELECT COUNT(*) FROM proxies_pool WHERE is_used = false;
```

---

## 🔄 Rollback Plan

If something goes wrong:

### Option 1: Revert Git Commit

```bash
git revert HEAD
git push origin main
```

### Option 2: Revert Database Migration

```sql
ALTER TABLE dashboard_config DROP COLUMN IF EXISTS proxy_feeder_channel;
ALTER TABLE dashboard_config DROP COLUMN IF EXISTS content_feeder_channel;
```

### Option 3: Use Legacy Source Channels

Keep using the old `source_channels` array - it's still supported for backward compatibility.

---

## 📊 Success Metrics

Deployment is successful when:

| Metric | Target | How to Verify |
|--------|--------|---------------|
| Channel A extracts proxies only | 100% | Check logs for "CHANNEL A" |
| Channel B cleans text | 100% | Compare input vs output |
| No hardcoded signatures | 0 occurrences | Search output for "عضویت در کانال" |
| Dashboard stats accurate | ±0 variance | Compare API vs SQL query |
| Posts queued when no proxies | 100% | Check queue table growth |
| Worker processes queue | >90% | Monitor queue size decrease |

---

## 📝 Post-Deployment Tasks

### Week 1:
- [ ] Monitor logs daily for errors
- [ ] Verify Channel A only extracts proxies
- [ ] Verify Channel B cleaning is working
- [ ] Check no hardcoded signatures appear
- [ ] Verify dashboard stats are accurate

### Week 2:
- [ ] Test with edge cases (empty messages, long text, etc.)
- [ ] Monitor proxy pool growth rate
- [ ] Check queue processing efficiency
- [ ] Verify worker is processing queued posts

### Month 1:
- [ ] Review overall system performance
- [ ] Consider removing legacy `source_channels` support
- [ ] Optimize text cleaning patterns based on real data
- [ ] Fine-tune proxy dequeue strategy

---

## 🎉 Deployment Complete!

Once you see these logs consistently:

```
🔗 CHANNEL A: Proxy saved to pool
🎬 CHANNEL B: Sent photo post to target channel
📊 Proxy Stats - Total: X, Used: Y, Available: Z
```

**Your dual-channel architecture is live and working!** 🚀

---

**Deployment Date**: June 4, 2026  
**Version**: 2.0 (Dual-Channel)  
**Status**: Ready for Production  
