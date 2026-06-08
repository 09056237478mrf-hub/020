# 🏗️ System Architecture - Dual-Channel Design

## 🎯 Overview

The Telegram Content Aggregator uses a **dual-channel architecture** to separate raw proxy storage from formatted content delivery.

---

## 📊 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         SOURCE CHANNELS                          │
│                  (@source1, @source2, @source3)                 │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     TELEGRAM BOT LISTENER                        │
│                    (messageHandler.ts)                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
          ┌──────────────┴──────────────┐
          │                             │
          ▼                             ▼
┌──────────────────┐          ┌──────────────────┐
│  PROXY STORAGE   │          │  CONTENT         │
│  CHANNEL         │          │  PROCESSING      │
│  (Raw Archive)   │          │  PIPELINE        │
└──────────────────┘          └────────┬─────────┘
                                       │
                         ┌─────────────┴─────────────┐
                         │                           │
                         ▼                           ▼
                ┌─────────────────┐        ┌─────────────────┐
                │  MAIN TARGET    │        │  QUEUE SYSTEM   │
                │  CHANNEL        │        │  (Supabase)     │
                │  (Formatted)    │        └────────┬────────┘
                └─────────────────┘                 │
                                                    ▼
                                          ┌──────────────────┐
                                          │ BACKGROUND       │
                                          │ WORKER           │
                                          │ (worker.ts)      │
                                          └──────────────────┘
```

---

## 🔄 Message Processing Flow

### Stage 1: Message Reception

```
┌──────────────────────────────────────────────────────────────┐
│ 1. Message arrives from source channel                       │
│    - Photo/Video with caption                                │
│    - Text message                                            │
│    - Pure proxy list                                         │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────────┐
│ 2. Extract text content                                      │
│    - message.text (for text messages)                        │
│    - message.caption (for media messages)                    │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────────┐
│ 3. Extract proxy URLs using regex patterns                   │
│    - vless://...                                             │
│    - vmess://...                                             │
│    - ss://...                                                │
│    - trojan://...                                            │
│    - mtproto://...                                           │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ├─────────────────────────────────────────┐
                     │                                         │
                     ▼                                         ▼
```

---

### Stage 2: Proxy Processing

```
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│ DATABASE STORAGE                 │  │ PROXY STORAGE CHANNEL            │
│                                  │  │                                  │
│ For each extracted proxy:        │  │ Forward all proxies immediately: │
│ 1. Normalize URL                 │  │ 1. Join proxies with \n\n        │
│    - Remove remarks (#tags)      │  │ 2. Send to storage channel       │
│    - Lowercase                   │  │ 3. Disable link preview          │
│    - VMESS: decode & sort        │  │                                  │
│ 2. Generate SHA256 fingerprint   │  │ Result: Live proxy archive       │
│ 3. Check for duplicates          │  │                                  │
│ 4. Insert if unique              │  │                                  │
│                                  │  │                                  │
│ Result: Deduplicated proxy pool  │  │                                  │
└──────────────────────────────────┘  └──────────────────────────────────┘
```

---

### Stage 3: Content Type Detection

```
┌──────────────────────────────────────────────────────────────┐
│ CLEAN TEXT                                                    │
│ - Remove @mentions                                            │
│ - Strip t.me/telegram.me links                                │
│ - Remove source watermarks                                    │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────────┐
│ CHECK CONTENT LENGTH                                          │
│                                                               │
│ if (cleanedText.length < 10) → PURE PROXY MESSAGE            │
│ else → RICH CONTENT MESSAGE                                  │
└────────────────────┬─────────────────────────────────────────┘
                     │
         ┌───────────┴───────────┐
         │                       │
         ▼                       ▼
┌──────────────────┐    ┌──────────────────┐
│ PURE PROXY       │    │ RICH CONTENT     │
│                  │    │                  │
│ Action: STOP     │    │ Action: CONTINUE │
│                  │    │                  │
│ Already saved to │    │ Proceed to       │
│ DB & forwarded   │    │ formatting       │
│ to storage       │    │                  │
│                  │    │                  │
│ Do NOT forward   │    │ Forward to main  │
│ to main channel  │    │ target channel   │
└──────────────────┘    └────────┬─────────┘
                                 │
                                 ▼
```

---

### Stage 4: Rich Content Formatting

```
┌──────────────────────────────────────────────────────────────┐
│ 1. Generate content hash                                      │
│    SHA256(cleanedText + mediaFileId)                         │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────────┐
│ 2. Check duplicate detection system                          │
│    Query: processed_posts WHERE content_hash = ?             │
│    If exists → STOP (already sent)                           │
└────────────────────┬─────────────────────────────────────────┘
                     │
                     ▼
┌──────────────────────────────────────────────────────────────┐
│ 3. Fetch required proxies from pool                          │
│    SELECT * FROM proxies_pool                                │
│    WHERE used = false                                        │
│    LIMIT config.proxy_count                                  │
└────────────────────┬─────────────────────────────────────────┘
                     │
         ┌───────────┴───────────┐
         │                       │
         ▼                       ▼
┌──────────────────┐    ┌──────────────────┐
│ NOT ENOUGH       │    │ ENOUGH PROXIES   │
│ PROXIES          │    │ AVAILABLE        │
│                  │    │                  │
│ → Queue post     │    │ → Build message  │
│   for later      │    │ → Send to target │
│                  │    │ → Mark processed │
└──────────────────┘    └──────────────────┘
```

---

## 📦 Component Details

### 1. Message Handler (`messageHandler.ts`)

**Responsibilities**:
- Listen to channel posts
- Extract proxy URLs
- Forward proxies to storage channel
- Determine message type
- Route to appropriate processor

**Key Methods**:
```typescript
handleChannelPost(ctx)        // Main entry point
forwardProxiesToStorageChannel(proxies, channelId)
handleMediaPost(message, cleanedText, sourceChannel)
handleTextPost(message, cleanedText, sourceChannel)
sendMediaPost(type, fileId, text, proxies, config)
sendTextPost(text, proxies, config)
```

---

### 2. Proxy Service (`proxyService.ts`)

**Responsibilities**:
- Add proxies to pool
- Dequeue proxies for posts
- Manage used/unused state
- Provide statistics

**Key Methods**:
```typescript
addProxy(proxyUrl)                    // Add unique proxy
dequeueProxies(count)                 // Get N unused proxies
getAvailableProxyCount()              // Count available
resetAllProxies()                     // Admin function
getStats()                            // Pool statistics
```

---

### 3. Post Service (`postService.ts`)

**Responsibilities**:
- Track processed posts
- Manage post queue
- Prevent duplicates

**Key Methods**:
```typescript
isPostProcessed(contentHash)          // Check duplicate
markPostProcessed(hash, channel, id)  // Mark as sent
queuePost(post)                       // Add to queue
getQueuedPosts(limit)                 // Retrieve queued
removeFromQueue(postId)               // Remove from queue
```

---

### 4. Config Service (`configService.ts`)

**Responsibilities**:
- Load configuration
- Update configuration
- Cache config for performance

**Key Methods**:
```typescript
getConfig()                           // Get current config
updateConfig(updates)                 // Update config
clearCache()                          // Invalidate cache
```

---

### 5. Background Worker (`worker.ts`)

**Responsibilities**:
- Process queued posts
- Monitor proxy availability
- Retry failed posts

**Process Flow**:
```
Every 30 seconds:
1. Get available proxy count
2. Get queued posts (oldest first)
3. For each queued post:
   - Check if enough proxies available
   - Dequeue proxies
   - Build formatted message
   - Send to target channel
   - Mark as processed
   - Remove from queue
```

---

## 🗄️ Database Schema

### Tables

```
dashboard_config
├── id (uuid, PK)
├── target_channel_id (text)
├── proxy_storage_channel (text) ⭐ NEW
├── source_channels (text[])
├── proxy_count (integer, 1-10)
├── hyperlink_text (text)
├── signature_text (text)
└── signature_link (text)

proxies_pool
├── id (uuid, PK)
├── proxy_url (text)
├── proxy_fingerprint (text, unique)
├── proxy_type (enum)
├── used (boolean)
├── created_at (timestamp)
└── used_at (timestamp)

processed_posts
├── id (uuid, PK)
├── content_hash (text, unique)
├── source_channel (text)
├── message_id (integer)
└── processed_at (timestamp)

queued_posts
├── id (uuid, PK)
├── source_channel (text)
├── message_id (integer)
├── media_type (enum)
├── media_file_id (text)
├── cleaned_text (text)
├── content_hash (text, unique)
├── required_proxies (integer)
├── created_at (timestamp)
└── retry_count (integer)
```

---

## 🎨 Message Formatting

### Input (Source Channel)

```
[Photo]

🎬 Inception (2010)
Director: Christopher Nolan
⭐ IMDb: 8.8/10
🎭 Genre: Sci-Fi, Action

@source_channel
https://t.me/source_channel

vless://abc123...
vmess://xyz789...
```

### Processing Steps

1. **Extract proxies**: `vless://abc123...`, `vmess://xyz789...`
2. **Clean text**: Remove `@source_channel`, `https://t.me/source_channel`
3. **Fetch 6 proxies** from pool
4. **Build grid layout**

### Output (Main Target Channel)

```
[Photo]

🎬 Inception (2010)
Director: Christopher Nolan
⭐ IMDb: 8.8/10
🎭 Genre: Sci-Fi, Action

━━━━━━━━━━━━━━━━━━━━
[پروکسی 1](url) | [پروکسی 2](url) | [پروکسی 3](url)
[پروکسی 4](url) | [پروکسی 5](url) | [پروکسی 6](url)

━━━━━━━━━━━━━━━━━━━━

🎬 به کانال ما بپیوندید!
[📢 عضویت در کانال](https://t.me/flash_moviez)
```

### Output (Proxy Storage Channel)

```
vless://abc123...

vmess://xyz789...
```

---

## 🔐 Security & Performance

### Security Features

- ✅ Password-protected dashboard API
- ✅ Bearer token authentication
- ✅ SQL injection prevention (parameterized queries)
- ✅ Input validation on all endpoints

### Performance Optimizations

- ✅ Configuration caching (30s TTL)
- ✅ Database indexes on frequently queried columns
- ✅ Batch proxy processing
- ✅ Efficient fingerprinting algorithm

---

## 📈 Scalability

### Current Limits

- **Proxies**: Unlimited (database storage)
- **Posts**: Unlimited (queue system)
- **Source Channels**: Unlimited (array field)
- **Concurrent Processing**: Single-threaded (Node.js)

### Scaling Recommendations

- **High Volume**: Deploy multiple worker instances
- **High Availability**: Use PM2 or Docker with restart policies
- **Database**: Supabase handles scaling automatically

---

## 🎯 Design Decisions

### Why Two Channels?

✅ **Separation of Concerns**: Archive vs. Content Delivery  
✅ **Clean Main Channel**: No proxy clutter  
✅ **Live Archive**: Historical proxy tracking  
✅ **Flexibility**: Different audiences, different purposes

### Why Queue System?

✅ **Graceful Degradation**: Posts wait for proxies  
✅ **No Data Loss**: Everything gets sent eventually  
✅ **User Control**: Admin can see pending posts

### Why Professional Formatting?

✅ **User Experience**: Clean, readable posts  
✅ **Brand Identity**: Consistent visual style  
✅ **Localization**: Persian/English support

---

**Version**: 2.0.0  
**Date**: June 2, 2026  
**Architecture**: Dual-Channel Design
