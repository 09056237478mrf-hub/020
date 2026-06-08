# Changelog - Dual-Channel Architecture

## Version 2.0.0 - June 2, 2026

### 🎯 Major Architectural Changes

#### ✨ New Features

1. **Proxy Storage Channel (کانال انبار پروکسی)**
   - Dedicated channel for raw proxy archive
   - All extracted proxies immediately forwarded to storage channel
   - Complete separation from main content channel
   - Configured via `proxy_storage_channel` field

2. **Smart Message Filtering**
   - Distinguishes between pure proxy messages and rich content
   - Pure proxy messages (<10 chars text):
     - ✅ Saved to database
     - ✅ Forwarded to proxy storage channel
     - ❌ NOT forwarded to main channel (prevents clutter)
   - Rich content (media/text posts):
     - ✅ Cleaned and formatted
     - ✅ Enhanced with proxy grid
     - ✅ Forwarded to main target channel

3. **Professional Output Formatting**
   - Beautiful grid layout with 3 proxies per row
   - Decorative separators (━━━━━━━━━)
   - Persian/English support
   - Clean, modern appearance
   - Example format:
     ```
     [Content]
     
     ━━━━━━━━━━━━━━━━━━━━
     [پروکسی 1](url) | [پروکسی 2](url) | [پروکسی 3](url)
     
     ━━━━━━━━━━━━━━━━━━━━
     
     🎬 Signature
     [📢 Join](link)
     ```

#### 🔧 Code Changes

**Database Schema** (`src/database/schema.sql`):
- Added `proxy_storage_channel TEXT NOT NULL DEFAULT '@proxy_storage'`
- Updated default `hyperlink_text` to `'پروکسی'` for Persian support
- Migration script: `src/database/migrations/001_add_proxy_storage_channel.sql`

**TypeScript Types** (`src/types/index.ts`):
- Added `proxy_storage_channel: string` to `DashboardConfig` interface

**Message Handler** (`src/bot/messageHandler.ts`):
- Added `forwardProxiesToStorageChannel()` method
- Implemented immediate proxy forwarding logic
- Added smart message type detection
- Updated to use `buildFinalMessageProfessional()`
- Removed unused `ctx` parameters (fixed linting warnings)

**Proxy Processor** (`src/utils/proxyProcessor.ts`):
- Added `buildFinalMessageProfessional()` function
- Implements 3-column grid layout
- Adds decorative separators
- Persian-friendly formatting

**Background Worker** (`src/worker.ts`):
- Updated to use `buildFinalMessageProfessional()`
- Maintains consistent formatting across queue processing

**Dashboard** (`public/index.html`):
- Added "Proxy Storage Channel" input field
- Updated UI labels for clarity
- Added support for `proxy_storage_channel` in config save/load

#### 📝 Documentation

**New Files**:
- `MIGRATION_GUIDE.md` - Complete migration instructions
- `CHANGELOG.md` - This file
- `src/database/migrations/001_add_proxy_storage_channel.sql` - SQL migration

**Updated Files**:
- `README.md` - Architecture diagrams and flow updated
- `.env.example` - Configuration examples

### 🔄 Migration Required

**For existing users**:

1. Run SQL migration:
   ```sql
   ALTER TABLE dashboard_config 
   ADD COLUMN IF NOT EXISTS proxy_storage_channel TEXT NOT NULL DEFAULT '@proxy_storage';
   ```

2. Create proxy storage channel in Telegram

3. Update dashboard configuration with new channel ID

4. Restart all services

See `MIGRATION_GUIDE.md` for detailed instructions.

### 🐛 Bug Fixes

- Fixed unused `ctx` parameter warnings in `messageHandler.ts`
- Improved type safety across all service methods
- Enhanced error handling in proxy forwarding

### 🎨 UI/UX Improvements

- Added emoji icons to dashboard field labels
- Clearer separation between target and storage channels
- Persian language support in defaults
- Professional grid layout for proxy display

### ⚙️ Configuration Changes

**New Required Field**:
- `proxy_storage_channel`: Channel ID for raw proxy archive

**Updated Defaults**:
- `hyperlink_text`: Changed from `'CONNECT'` to `'پروکسی'`
- `signature_text`: Updated to Persian example

### 📊 Performance

- No performance impact
- Same database queries as before
- Additional single Telegram API call per proxy batch (forwarding to storage)

### 🔐 Security

- No security changes
- Same authentication model
- Storage channel inherits bot permissions

### 🧪 Testing Recommendations

1. Test pure proxy message handling (should NOT appear in main channel)
2. Test rich content message handling (should appear in main channel with grid)
3. Verify proxy forwarding to storage channel
4. Check dashboard configuration save/load
5. Verify background worker formatting

### 📚 Resources

- **Migration Guide**: `MIGRATION_GUIDE.md`
- **Architecture Diagrams**: `README.md`
- **SQL Migration**: `src/database/migrations/001_add_proxy_storage_channel.sql`

---

## Version 1.0.0 - Initial Release

- Basic proxy extraction and pooling
- Content cleaning and forwarding
- Queue system
- Admin dashboard
- Anti-duplication system
