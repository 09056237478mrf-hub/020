# Quick Reference Card - Dual-Channel Architecture

## 🎯 What Changed

| Component | Change | Status |
|-----------|--------|--------|
| Channel Architecture | Single → Dual (A + B) | ✅ Done |
| Hardcoded Signature | `[📢 عضویت در کانال]` → User config | ✅ Fixed |
| Dashboard Stats | Inaccurate → Accurate | ✅ Fixed |
| Backward Compatibility | N/A → Full support | ✅ Added |

---

## 📡 Channel Configuration

### Channel A: Proxy Feeder
```json
{
  "proxy_feeder_channel": "@your_proxy_source"
}
```
**Behavior**: Extracts ONLY proxies, ignores everything else

### Channel B: Content Feeder
```json
{
  "content_feeder_channel": "@your_movie_admin"
}
```
**Behavior**: Processes movie posts with rigorous cleaning

---

## 🚀 Deployment Commands

```bash
# Deploy
git add .
git commit -m "feat: Dual-channel + signature fix + stats fix"
git push origin main

# After deployment
npm run migrate

# Update config
curl -X PUT https://your-app.onrender.com/api/config \
  -H "Authorization: Bearer YOUR_PASSWORD" \
  -H "Content-Type: application/json" \
  -d '{
    "proxy_feeder_channel": "@proxy_source",
    "content_feeder_channel": "@movie_admin",
    "signature_text": "Your Channel",
    "signature_link": "https://t.me/yourchannel"
  }'
```

---

## 🔍 Testing Quick Check

### Channel A Test
**Send**: `vless://server.com...`  
**Look for**: `🔗 CHANNEL A: Proxy saved to pool`  
**Verify**: Proxy in database, NOT in target channel

### Channel B Test
**Send**: Movie post with old proxy  
**Look for**: `🎬 CHANNEL B: Sent photo post`  
**Verify**: Clean text, fresh proxies, YOUR signature

### Dashboard Test
**Check**: `/api/stats/proxies`  
**Verify**: Total = Used + Available

---

## 📋 Log Patterns

### ✅ Success
```
🔗 CHANNEL A: Proxy saved to pool
🎬 CHANNEL B: Sent photo post to target channel
📊 Proxy Stats - Total: X, Used: Y, Available: Z
```

### ⚠️ Warnings
```
⚠️ CHANNEL A: No proxies found, ignoring
⏳ CHANNEL B: Not enough proxies, queueing post
```

### ❌ Errors
```
❌ CHANNEL A: Database error
❌ CHANNEL B: Error sending post
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| "No config found" | Run migration, set up dashboard_config |
| Messages not processed | Check channel usernames match config |
| Hardcoded signature appears | Verify dist/ compiled correctly |
| Wrong proxy count | Check `is_used` column type is boolean |

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `DUAL_CHANNEL_ARCHITECTURE.md` | Technical details |
| `DEPLOY_DUAL_CHANNEL.md` | Deployment guide |
| `IMPLEMENTATION_SUMMARY.md` | Overview |
| `QUICK_REFERENCE.md` | This card |

---

## ✅ Success Checklist

- [ ] Code deployed to Render
- [ ] Migration applied
- [ ] Config updated with channels
- [ ] Channel A extracts proxies only
- [ ] Channel B sends clean posts
- [ ] No hardcoded signatures
- [ ] Dashboard stats accurate

---

**Version**: 2.0 (Dual-Channel)  
**Date**: June 4, 2026  
**Status**: ✅ Production Ready
