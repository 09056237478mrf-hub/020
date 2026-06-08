# Quick Reference - Media Groups & Formatting

## ✅ What Was Implemented

### 1. Media Group (Album) Support
- Detects `media_group_id` in messages
- Collects all items (1-second timeout)
- Sends using `sendMediaGroup()`
- Queue support for albums

### 2. Advanced Formatting Preserved
- **Bold**, *Italic*, <u>Underline</u>, ~~Strikethrough~~
- ||Spoiler||, > Quote, `Code`, ```Pre```
- Uses Telegram entities for accuracy

### 3. Clean Output Layout
- No hardcoded separators (`━━━━`)
- No numbered proxies (`پروکسی 1`)
- Format: `پروکسی | پروکسی | پروکسی`

### 4. Entity-Based Cleaning
- Removes hyperlinks at entity level
- Removes @mentions accurately
- Preserves all formatting

---

## 📁 Files Created

1. **src/utils/entityProcessor.ts**
   - `reconstructFormattedText()` - Preserves formatting
   - `cleanAndFormatText()` - Cleans + formats
   - `formatProxiesSimple()` - Clean proxy links
   - `buildFormattedMessage()` - Final message

2. **src/services/mediaGroupService.ts**
   - `addToGroup()` - Collect album items
   - 1-second grouping timeout
   - Auto cleanup

---

## 📝 Files Modified

1. **src/bot/messageHandler.ts** - Complete rewrite
   - Media group detection
   - Entity processing
   - `sendMediaGroup()` support

2. **src/worker.ts**
   - Media group queue support
   - JSON array detection
   - `sendMediaGroup()` from queue

---

## 🎨 Output Format

```
[Admin content with formatting preserved]

پروکسی | پروکسی | پروکسی | پروکسی | پروکسی | پروکسی

⚡ https://t.me/Flash_proxyy
```

**Clean**: No separators, no numbers, dynamic text

---

## 🧪 Testing Checklist

### Test 1: Single Photo with Formatting
- [ ] Bold text preserved
- [ ] Spoiler tags work
- [ ] Quotes appear correctly
- [ ] Proxies at bottom (no numbers)
- [ ] Signature at very bottom

### Test 2: Album (3 Videos)
- [ ] All 3 videos in one album
- [ ] Caption on first video only
- [ ] Formatting preserved in caption
- [ ] Proxies formatted correctly

### Test 3: Link Removal
- [ ] Old proxy links removed
- [ ] @mentions removed
- [ ] t.me links removed
- [ ] Content preserved

### Test 4: Queue with Album
- [ ] Album queued when not enough proxies
- [ ] Worker detects media group
- [ ] Sends complete album

---

## 🚀 Deploy

```bash
npx tsc  # Already done, no errors
git add .
git commit -m "feat: Media groups + formatting + clean layout"
git push origin main
```

---

## 📊 Dashboard Config

```json
{
  "hyperlink_text": "پروکسی",
  "proxy_count": 6,
  "signature_text": "⚡",
  "signature_link": "https://t.me/Flash_proxyy"
}
```

**Output uses these dynamically** - no hardcoded values!

---

## ✅ Status

**Compilation**: ✅ Success (exit code 0)  
**New Files**: 2 files created  
**Modified Files**: 2 files rewritten  
**Documentation**: Complete  
**Ready**: For immediate deployment  

---

**Version**: 3.0  
**Date**: June 4, 2026  
**Priority**: High
