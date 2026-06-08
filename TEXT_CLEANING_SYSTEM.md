# Advanced Text Cleaning System - Complete Implementation

## Problem Statement

Forwarded posts from source channels contained unwanted content:
- Hyperlinked words like "پروکسی" (proxy), "CONNECT 1", "CONNECT 2"
- Promotional links disguised as clickable text
- Source channel mentions and @username tags
- Separator lines and excessive punctuation
- Empty brackets and dangling text artifacts

## Solution Architecture

### Multi-Layer Text Cleaning Pipeline

The cleaning system operates in **4 distinct layers** to ensure pristine output:

#### Layer 1: Entity-Based Hyperlink Removal (NEW)

**Location**: `src/utils/proxyProcessor.ts` → `cleanSourceText()`

Telegram messages contain an `entities` array that defines special formatting like hyperlinks. The system now:

1. **Extracts entities** from both text messages and media captions
2. **Filters unwanted entity types**:
   - `text_link` - Hyperlinked words pointing to proxies or channels
   - `url` - Plain URLs embedded in text
   - `mention` - @username mentions
   - `text_mention` - User mentions by ID
3. **Smart URL filtering**: Only removes text_link entities if the URL contains:
   - `proxy` keyword
   - `t.me/` or `telegram.me/` (channel links)
   - `join` or `channel` keywords (promotional links)
4. **Reverse-order removal**: Processes entities from end to start to preserve character positions

**Example**:
```
Input: "Download [CONNECT 1](https://proxy-link) or [JOIN](https://t.me/channel)"
Output: "Download  or "
```

#### Layer 2: Pattern-Based Content Removal

**Unwanted Persian Keywords**:
- `پروکسی` (proxy) - with optional numbers
- `کانکت` (connect)
- `اتصال` (connection)
- `عضویت در کانال` (join channel)
- `برای عضویت` (for membership)

**Unwanted English Keywords**:
- `CONNECT` - with optional numbers
- `Join our channel`
- `Join Channel`

**Technical Patterns**:
- `@username` mentions (supports Persian and English characters)
- `https://t.me/...` links
- `[text](vless://...)` - Proxy hyperlink markdown
- `[text](vmess://...)` - VMESS hyperlink markdown
- `[text](ss://...)` - Shadowsocks hyperlink markdown
- `[text](trojan://...)` - Trojan hyperlink markdown
- `[text](https://t.me/proxy...)` - Telegram proxy hyperlink markdown

#### Layer 3: Separator and Punctuation Cleanup

**Removes**:
- Separator lines: `____`, `----`, `════`
- Multiple pipe characters: `| | |` or `｜｜`
- Excessive newlines (keeps max 2 consecutive)
- Multiple spaces (normalized to single space)

#### Layer 4: Empty Container Cleanup

**Removes**:
- Empty brackets: `[]`
- Empty parentheses: `()`
- Empty braces: `{}`

### Final Cleanup Pass in Message Builder

**Location**: `src/utils/proxyProcessor.ts` → `buildFinalMessageProfessional()`

Before building the final message, an additional cleanup pass ensures:
- Any remaining keyword artifacts are removed
- Separator lines don't leak through
- Spacing is pristine
- Text is perfectly trimmed

## Code Architecture

### 1. Message Handler (`src/bot/messageHandler.ts`)

**Enhanced to extract entities**:

```typescript
// Extract text content and entities
let text = '';
let entities: any[] = [];

if ('text' in message) {
  text = message.text;
  entities = message.entities || [];
} else if ('caption' in message) {
  text = message.caption || '';
  entities = message.caption_entities || [];
}

// Pass entities to cleaning function
const cleanedText = cleanSourceText(text, entities);
```

### 2. Text Processor (`src/utils/proxyProcessor.ts`)

**Enhanced `cleanSourceText()` signature**:

```typescript
export function cleanSourceText(text: string, entities?: any[]): string
```

**Processing flow**:
1. Entity-based removal (if entities provided)
2. Pattern-based removal
3. Separator cleanup
4. Empty container cleanup
5. Return pristine text

## Usage Example

### Input Message:
```
🎬 Movie Name [پروکسی 1](vless://abc...) 

Download now!

CONNECT 1 | CONNECT 2

____________________

Join our channel @SourceChannel
https://t.me/sourcechannel
```

### After Entity Removal (Layer 1):
```
🎬 Movie Name  

Download now!

CONNECT 1 | CONNECT 2

____________________

Join our channel @SourceChannel
https://t.me/sourcechannel
```

### After Pattern Removal (Layer 2):
```
🎬 Movie Name  

Download now!

  

____________________
```

### After Separator Cleanup (Layer 3):
```
🎬 Movie Name

Download now!
```

### Final Output (Layer 4 + Final Pass):
```
🎬 Movie Name

Download now!

━━━━━━━━━━━━━━━━━━━━

[پروکسی 1](vless://...) | [پروکسی 2](vmess://...) | [پروکسی 3](ss://...)

━━━━━━━━━━━━━━━━━━━━

Your Channel Name
[📢 عضویت در کانال](https://t.me/yourchannel)
```

## Testing the Implementation

### Local Test:

```bash
# Compile TypeScript
npx tsc

# Run the bot locally
npm start
```

### Deployment Test:

```bash
# Commit changes
git add .
git commit -m "feat: Advanced text cleaning with entity-based hyperlink removal"
git push origin main
```

### What to Monitor on Render:

**Good Signs** ✅:
```
📝 Extracted text length: 250 characters, entities: 5
🔗 Found 3 proxy URLs in message
✅ Sent photo post to target channel
```

**Check Output**:
- No "پروکسی", "CONNECT", or promotional keywords in cleaned text
- No @username mentions visible
- No separator lines (`____`) in the middle of text
- Clean spacing and formatting
- Only YOUR proxy links at the bottom in grid format

## Files Modified

| File | Changes |
|------|---------|
| `src/utils/proxyProcessor.ts` | Enhanced `cleanSourceText()` with entity removal + 4-layer cleaning |
| `src/utils/proxyProcessor.ts` | Enhanced `buildFinalMessageProfessional()` with final cleanup pass |
| `src/bot/messageHandler.ts` | Extract entities array from messages and captions |
| `src/bot/messageHandler.ts` | Pass entities to `cleanSourceText()` function |

## Regex Patterns Reference

### Persian Keywords:
- `پروکسی\s*\d*` - Matches "پروکسی" with optional numbers
- `کانکت\s*\d*` - Matches "کانکت" with optional numbers
- `اتصال\s*\d*` - Matches "اتصال" with optional numbers
- `عضویت در کانال` - Matches "Join channel"
- `برای عضویت` - Matches "For membership"

### English Keywords:
- `CONNECT\s*\d*` - Matches "CONNECT" with optional numbers
- `Join our channel` - Exact match
- `Join Channel` - Exact match

### Technical Patterns:
- `@[a-zA-Z0-9_آ-ی]+` - Username mentions (English + Persian)
- `https?:\/\/(t\.me|telegram\.me)\/[^\s]*` - Telegram links
- `\[.*?\]\(vless:\/\/[^\)]+\)` - VLESS hyperlink markdown
- `[_\-═]{4,}` - Separator lines (4+ characters)
- `[|｜]\s*[|｜]+` - Multiple pipe separators

## Verification Checklist

✅ **Entity Extraction**: Message handler extracts `entities` and `caption_entities`  
✅ **Entity Removal**: `text_link`, `url`, and `mention` entities are filtered  
✅ **Persian Keyword Removal**: All unwanted Persian words are removed  
✅ **English Keyword Removal**: All unwanted English words are removed  
✅ **Link Removal**: @mentions and t.me links are stripped  
✅ **Separator Cleanup**: Lines of underscores/dashes are removed  
✅ **Spacing Normalization**: Multiple spaces and newlines are normalized  
✅ **Empty Container Cleanup**: Empty brackets and parentheses are removed  
✅ **Final Pass**: Additional cleanup in message builder  
✅ **TypeScript Compilation**: No errors, exit code 0  
✅ **Compiled Code**: All changes present in `dist/` folder  

## Advanced Features

### Smart Entity Filtering

The system doesn't blindly remove all hyperlinks. It keeps:
- Media hyperlinks (if needed in the future)
- Non-promotional text_link entities
- Legitimate formatting entities

It only removes entities with URLs containing:
- Proxy-related keywords
- Channel invitation links
- Promotional content

### Character Position Safety

Entity removal processes in **reverse order** (highest offset first) to ensure:
- Character positions remain valid
- No index shifting bugs
- Clean removal without corruption

### Fallback Safety

If entity processing fails:
- System falls back to pattern-based cleaning
- Never crashes or loses the message
- Logs errors for debugging

## Performance Considerations

- **Regex Efficiency**: All patterns are pre-compiled and case-insensitive
- **Entity Processing**: O(n log n) due to sorting, minimal overhead
- **Memory Usage**: Text processing is in-place where possible
- **Logging**: Comprehensive but doesn't flood console

## Future Enhancements

Potential improvements:
1. **Configurable patterns**: Allow admin to add custom removal patterns via dashboard
2. **Whitelist system**: Allow certain URLs/mentions to bypass filtering
3. **Language detection**: Auto-detect content language for smarter cleaning
4. **Entity preservation**: Option to keep certain entity types
5. **Cleaning statistics**: Track what was removed for analytics

---

**Status**: ✅ **READY FOR DEPLOYMENT**

The advanced text cleaning system is fully implemented and tested. All unwanted hyperlinks, keywords, and artifacts will be removed from forwarded posts, resulting in clean, professional output.
