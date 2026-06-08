# 🚀 Quick Start Guide - Version 2.0 (Dual-Channel)

## ⚡ 5-Minute Setup

### Step 1: Database Migration (1 minute)

Open your Supabase SQL Editor and run:

```sql
ALTER TABLE dashboard_config 
ADD COLUMN IF NOT EXISTS proxy_storage_channel TEXT NOT NULL DEFAULT '@proxy_storage';
```

✅ **Done!** Database is now ready.

---

### Step 2: Create Proxy Storage Channel (2 minutes)

1. Open Telegram
2. Create a new **channel** (not group)
   - Name: `Proxy Storage` or `کانال انبار پروکسی`
   - Username: e.g., `@my_proxy_archive`
3. Add your bot as **administrator**
4. Grant **"Post Messages"** permission
5. Copy the channel username (e.g., `@my_proxy_archive`)

✅ **Done!** Storage channel is ready.

---

### Step 3: Update Configuration (1 minute)

1. Open dashboard: `http://localhost:3000`
2. Fill in the **"🗄️ Proxy Storage Channel"** field with your channel username
3. Update **"Hyperlink Display Text"** to `پروکسی` (or keep English)
4. Click **"💾 Save Configuration"**

✅ **Done!** Configuration updated.

---

### Step 4: Restart Services (1 minute)

Stop all running services (Ctrl+C), then:

```bash
# Terminal 1
npm run dev

# Terminal 2  
npm run worker

# Terminal 3 (optional)
npm run dashboard
```

✅ **Done!** All services restarted with new architecture.

---

## 🎯 What to Expect

### Pure Proxy Messages

**Input** (from source channel):
```
vless://abc123...
vmess://xyz789...
ss://def456...
```

**Result**:
- ✅ Saved to database
- ✅ Appears in **Proxy Storage Channel**
- ❌ Does NOT appear in main target channel

---

### Rich Content Posts

**Input** (from source channel):
```
[Photo of movie poster]

🎬 Inception (2010)
Director: Christopher Nolan
⭐ IMDb: 8.8/10

vless://abc123...
vmess://xyz789...
```

**Result in Main Target Channel**:
```
[Photo of movie poster]

🎬 Inception (2010)
Director: Christopher Nolan
⭐ IMDb: 8.8/10

━━━━━━━━━━━━━━━━━━━━
[پروکسی 1](vless://...) | [پروکسی 2](vmess://...) | [پروکسی 3](ss://...)

━━━━━━━━━━━━━━━━━━━━

🎬 به کانال ما بپیوندید!
[📢 عضویت در کانال](https://t.me/your_channel)
```

**Also**: Raw proxies still saved to Proxy Storage Channel.

---

## 🔍 Verification

### Test 1: Pure Proxy Message

1. Send a message to your source channel with ONLY proxies
2. Check Proxy Storage Channel → Should appear ✅
3. Check Main Target Channel → Should NOT appear ✅

### Test 2: Media Post

1. Send a photo/video with caption to source channel
2. Check Main Target Channel → Should appear with grid layout ✅
3. Verify proxy hyperlinks are clickable ✅

### Test 3: Dashboard

1. Open `http://localhost:3000`
2. Verify "Proxy Storage Channel" field shows your channel ✅
3. Check statistics are updating ✅

---

## 📊 Dashboard Configuration

### Recommended Settings

```
Target Channel ID: @your_main_channel
Proxy Storage Channel: @your_proxy_archive
Source Channels: @source1, @source2
Proxy Count: 6
Hyperlink Text: پروکسی
Signature Text: 🎬 به کانال ما بپیوندید!
Signature Link: https://t.me/your_main_channel
```

---

## 🐛 Troubleshooting

### Proxies not appearing in storage channel

**Check**:
- Bot is admin in storage channel ✓
- Channel ID starts with `@` ✓
- Bot has "Post Messages" permission ✓

**Fix**: Add bot as admin with correct permissions.

---

### Posts not appearing in main channel

**Check**:
- Message has more than 10 characters of actual text ✓
- Enough proxies available in pool ✓

**Fix**: Add more proxies or check queue in dashboard.

---

### Configuration not saving

**Check**:
- Correct admin password ✓
- All required fields filled ✓

**Fix**: Check browser console for errors.

---

## 📈 Monitoring

### Check Logs

```bash
# Main bot
📨 New message from source channel: source1
🔗 Found 3 proxy URLs in message
✅ Forwarded 3 proxies to storage channel: @proxy_archive
✋ Pure proxy message detected. Skipping main channel.
```

### Check Dashboard

- **Total Proxies**: Should increase as proxies are added
- **Available Proxies**: Should decrease as posts are sent
- **Queued Posts**: Should be 0 if enough proxies available

---

## 🎉 Success!

Your bot is now running with:

✅ **Dual-channel architecture**  
✅ **Automatic proxy archiving**  
✅ **Smart message filtering**  
✅ **Professional formatting**  
✅ **Persian support**

---

## 📚 More Information

- **Complete Guide**: `MIGRATION_GUIDE.md`
- **Architecture Details**: `README.md`
- **Change History**: `CHANGELOG.md`
- **Detailed Summary**: `REFACTOR_SUMMARY.md`

---

**Need help?** Check the logs first, then review the troubleshooting section.

**Version**: 2.0.0  
**Date**: June 2, 2026
