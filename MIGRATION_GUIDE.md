# 🔄 Migration Guide: Dual-Channel Architecture

## Overview

This update introduces a **Proxy Storage Channel** (کانال انبار پروکسی) architecture that separates raw proxy storage from main content delivery.

## What's New

### 1. **Proxy Storage Channel**
- All extracted proxies are **immediately forwarded** to a dedicated proxy storage channel
- Provides a live archive of all proxy URLs
- Completely separate from the main content channel

### 2. **Smart Message Filtering**
- **Pure Proxy Messages**: Messages containing ONLY proxies (< 10 chars of text) are:
  - ✅ Saved to database pool
  - ✅ Forwarded to proxy storage channel
  - ❌ NOT forwarded to main target channel
  
- **Rich Content Posts**: Posts with media/text content are:
  - ✅ Cleaned and formatted
  - ✅ Enhanced with proxy hyperlinks
  - ✅ Forwarded to main target channel
  - ❌ NOT forwarded to proxy storage channel

### 3. **Professional Output Formatting**
Messages now feature a beautiful grid layout:

```
[Clean Movie/Series Description]

━━━━━━━━━━━━━━━━━━━━
[پروکسی 1](url) | [پروکسی 2](url) | [پروکسی 3](url)
[پروکسی 4](url) | [پروکسی 5](url) | [پروکسی 6](url)

━━━━━━━━━━━━━━━━━━━━

🎬 به کانال ما بپیوندید!
[📢 عضویت در کانال](https://t.me/your_channel)
```

## Migration Steps

### Step 1: Update Database Schema

Execute the following SQL in your Supabase SQL Editor:

```sql
-- Add proxy_storage_channel column to existing configuration
ALTER TABLE dashboard_config 
ADD COLUMN IF NOT EXISTS proxy_storage_channel TEXT NOT NULL DEFAULT '@proxy_storage';

-- Update hyperlink_text default to Persian
UPDATE dashboard_config 
SET hyperlink_text = 'پروکسی' 
WHERE hyperlink_text = 'CONNECT';
```

### Step 2: Create Proxy Storage Channel

1. Create a new Telegram channel for proxy storage
2. Add your bot as an administrator with "Post Messages" permission
3. Note the channel username (e.g., `@proxy_storage_archive`)

### Step 3: Update Configuration

Open your dashboard at `http://localhost:3000` and:

1. Set **Proxy Storage Channel** to your new channel (e.g., `@proxy_storage_archive`)
2. Update **Hyperlink Display Text** to `پروکسی` (or your preferred text)
3. Update **Signature Text** to your Persian/English signature
4. Save configuration

### Step 4: Restart Services

```bash
# Stop all running services (Ctrl+C on each terminal)

# Restart main bot
npm run dev

# Restart background worker
npm run worker

# Restart dashboard (optional)
npm run dashboard
```

## Configuration Examples

### Persian Channel Configuration

```json
{
  "target_channel_id": "@flash_moviez",
  "proxy_storage_channel": "@proxy_storage_archive",
  "source_channels": ["@source1", "@source2"],
  "proxy_count": 6,
  "hyperlink_text": "پروکسی",
  "signature_text": "🎬 برای دریافت جدیدترین فیلم‌ها و سریال‌ها به کانال ما بپیوندید!",
  "signature_link": "https://t.me/flash_moviez"
}
```

### English Channel Configuration

```json
{
  "target_channel_id": "@movies_channel",
  "proxy_storage_channel": "@proxy_archive",
  "source_channels": ["@source1", "@source2"],
  "proxy_count": 3,
  "hyperlink_text": "PROXY",
  "signature_text": "🎬 Join us for the latest movies and series!",
  "signature_link": "https://t.me/movies_channel"
}
```

## Architecture Flow

```
SOURCE CHANNEL
     |
     v
[Extract Proxies] ──────────> PROXY STORAGE CHANNEL
     |                         (Raw proxy archive)
     v
[Check Content Type]
     |
     ├─> PURE PROXIES? ──> STOP (don't forward to main)
     |
     └─> RICH CONTENT? ──> Format + Add Proxies ──> MAIN TARGET CHANNEL
                                                      (Professional posts)
```

## Benefits

✅ **Clean Separation**: Proxy archive vs. content delivery
✅ **Professional Output**: Beautiful formatted posts for main channel
✅ **No Clutter**: Pure proxy messages don't pollute main channel
✅ **Live Archive**: All proxies preserved in dedicated channel
✅ **Flexibility**: Different formatting for different purposes

## Troubleshooting

### Proxies not appearing in storage channel

1. Verify bot is admin in proxy storage channel
2. Check channel ID format (must start with `@`)
3. Review logs: `📨 New message from source channel`

### Posts not appearing in main channel

1. Check if message has > 10 characters of actual text
2. Verify sufficient proxies in pool
3. Check queue status in dashboard

### Configuration not saving

1. Verify admin password
2. Check browser console for errors
3. Ensure all required fields are filled

## Support

For issues or questions, check:
- Bot logs for error messages
- Dashboard statistics for system health
- Supabase database for data integrity

---

**Migration Date**: June 2, 2026
**Version**: 2.0.0 - Dual-Channel Architecture
