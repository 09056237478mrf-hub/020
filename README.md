# 🤖 Telegram Content Aggregator Bot

Professional, highly robust Telegram scraping and content aggregator system built with TypeScript, Telegraf v4, and Supabase.

## 🌟 Features

- **🗄️ Dual-Channel Architecture**: Separate proxy storage channel from main content channel
- **⚡ Immediate Proxy Forwarding**: Raw proxies saved and forwarded instantly to archive channel
- **🎨 Professional Formatting**: Beautiful grid layout with Persian/English support
- **🧠 Smart Message Filtering**: Distinguishes pure proxy messages from rich content
- **🔐 Intelligent Proxy Management**: Two-stage processing with strict fingerprinting
- **✨ Content Cleaning**: Automatically removes source channel branding
- **📋 Queue System**: Posts wait until sufficient unique proxies are available
- **🔄 Duplicate Detection**: Content hash-based system prevents duplicate posts
- **🎛️ Admin Dashboard**: Beautiful web interface for configuration
- **🚀 Production Ready**: Comprehensive error handling, logging, and type safety

## 🏗️ Architecture

### System Components

1. **Main Bot** (`src/index.ts`): Listens to source channels and processes incoming messages
2. **Background Worker** (`src/worker.ts`): Monitors queue and forwards posts when proxies are available
3. **Dashboard Server** (`src/dashboard/server.ts`): Admin panel for configuration management

### Database Schema

- `dashboard_config`: Stores bot configuration
- `proxies_pool`: Unique proxy links with fingerprinting
- `processed_posts`: Anti-duplication tracking
- `queued_posts`: Posts waiting for sufficient proxies

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- Supabase account
- Telegram Bot Token (from [@BotFather](https://t.me/BotFather))

### Installation

1. Clone and install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
BOT_TOKEN=your_telegram_bot_token
BOT_API_ID=your_api_id
BOT_API_HASH=your_api_hash
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
DASHBOARD_PORT=3000
ADMIN_PASSWORD=secure_password_here
```

3. Run database migrations:
```bash
npm run migrate
```

Or manually execute the SQL from `src/database/schema.sql` in your Supabase SQL Editor.

### Running the Bot

#### Development Mode

Terminal 1 - Main Bot:
```bash
npm run dev
```

Terminal 2 - Background Worker:
```bash
npm run worker
```

Terminal 3 - Dashboard:
```bash
npm run dashboard
```

#### Production Mode

```bash
npm run build
npm start  # Main bot
node dist/worker.js  # Background worker
node dist/dashboard/server.js  # Dashboard
```

## 🎛️ Dashboard Configuration

Access the dashboard at `http://localhost:3000`

### Configuration Options

1. **Target Channel ID**: Main channel for formatted content posts (e.g., `@flash_moviez`)

2. **Proxy Storage Channel**: Dedicated channel for raw proxy archive (e.g., `@proxy_storage`) ⭐ NEW

3. **Source Channels**: Comma-separated list of channels to monitor (e.g., `@source1, @source2`)

4. **Proxy Count Slider**: Number of unique proxies (1-10) to append to each post

5. **Hyperlink Text**: Display text for proxy links (e.g., "پروکسی" → `[پروکسی 1](vless://...)`)

6. **Signature Text**: Custom text appended to every message

7. **Signature Link**: Main channel join link (e.g., `https://t.me/flash_moviez`)

## 🔧 How It Works

### Dual-Channel Architecture Flow

```
┌──────────────────┐
│  SOURCE CHANNEL  │
└────────┬─────────┘
         │
         ▼
┌────────────────────────────┐
│  EXTRACT PROXY URLS        │
│  (vless, vmess, ss, etc.)  │
└────────┬───────────────────┘
         │
         ├──────────────────────────────┐
         │                              │
         ▼                              ▼
┌─────────────────────┐     ┌──────────────────────┐
│  SAVE TO DATABASE   │     │ FORWARD TO PROXY     │
│  (unique proxies)   │     │ STORAGE CHANNEL      │
└─────────────────────┘     │ (raw archive)        │
         │                  └──────────────────────┘
         ▼
┌─────────────────────────────┐
│  CHECK MESSAGE TYPE         │
│                             │
│  • Pure proxies (<10 chars) │ ──> STOP (don't forward)
│  • Rich content             │ ──> Continue processing
└────────┬────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  CLEAN & FORMAT CONTENT      │
│  • Remove @mentions          │
│  • Strip source links        │
│  • Fetch N proxies from pool │
│  • Build professional layout │
└────────┬─────────────────────┘
         │
         ▼
┌──────────────────────────────┐
│  FORWARD TO TARGET CHANNEL   │
│  (formatted posts only)      │
└──────────────────────────────┘
```

### Two-Stage Proxy Processing

#### Stage 1: Immediate Extraction, Storage & Forwarding ⭐ NEW

When a message arrives from a source channel:

1. **Extract** all proxy URLs using comprehensive regex patterns
2. **Normalize & Fingerprint**:
   - Standard proxies: Strip remarks (#tags) and lowercase
   - VMESS proxies: Decode base64, remove `ps` field, sort JSON keys, re-encode
   - Generate SHA256 hash for uniqueness
3. **Save to Database**: Add unique proxies to `proxies_pool` with `used: false`
4. **Forward to Proxy Storage Channel**: Send raw proxies immediately to archive channel

#### Stage 2: Smart Content Processing ⭐ NEW

1. **Determine Message Type**:
   - **Pure Proxy Messages** (<10 chars text): STOP processing (already archived)
   - **Rich Content** (media/text posts): Continue to formatting

2. **Clean & Format** (rich content only):
   - Remove @mentions and source links
   - Check anti-duplication system
   - Fetch N unused proxies from pool
   - Build professional grid layout

3. **Queue or Forward**:
   - If enough proxies: Forward to main target channel
   - If insufficient: Queue for background worker

### Professional Output Format

```
[Clean Movie/Series Description]

━━━━━━━━━━━━━━━━━━━━
[پروکسی 1](url) | [پروکسی 2](url) | [پروکسی 3](url)
[پروکسی 4](url) | [پروکسی 5](url) | [پروکسی 6](url)

━━━━━━━━━━━━━━━━━━━━

🎬 به کانال ما بپیوندید!
[📢 عضویت در کانال](https://t.me/your_channel)
```

### Content Formatting

Final messages are formatted as:

```
[Cleaned Content Text]

[CONNECT 1](vless://proxy1...)
[CONNECT 2](vmess://proxy2...)
[CONNECT 3](ss://proxy3...)

🎬 Join our channel for more content!
[Join Channel](https://t.me/flash_moviez)
```

## 📊 API Endpoints

### Dashboard API

All endpoints require `Authorization: Bearer YOUR_ADMIN_PASSWORD` header.

- `GET /api/config` - Get current configuration
- `PUT /api/config` - Update configuration
- `GET /api/stats` - Get all statistics
- `GET /api/stats/proxies` - Get proxy pool statistics
- `GET /api/stats/queue` - Get queue statistics
- `POST /api/proxies/reset` - Reset all proxies to unused

## 🛡️ Anti-Duplication System

### Content Hash Generation

```typescript
SHA256(cleanedText + mediaFileId)
```

- Each post gets a unique hash
- Stored in `processed_posts` table
- Prevents same content from being forwarded twice

### Proxy Fingerprinting

Ensures the same proxy is never added twice, even if it comes with different remarks or formatting.

## 🔐 Security Features

- Password-protected dashboard API
- Bearer token authentication
- SQL injection prevention via parameterized queries
- Input validation on all user inputs

## 📝 Logging

The system provides comprehensive logging:

- `📨` New message from source channel
- `🔗` Proxy URLs found and added
- `✅` Posts successfully forwarded
- `📥` Posts queued waiting for proxies
- `⚠️` Warnings for insufficient proxies
- `❌` Errors with detailed context

## 🐛 Troubleshooting

### Bot not receiving messages

1. Ensure bot is added as admin to source channels
2. Check `source_channels` config matches channel usernames
3. Verify bot has "Post Messages" permission

### Proxies not being extracted

1. Check source messages contain valid proxy URLs
2. Review proxy patterns in `src/utils/proxyProcessor.ts`
3. Check Supabase table for duplicate fingerprints

### Posts stuck in queue

1. Check available proxy count: Dashboard → Statistics
2. Run background worker: `npm run worker`
3. Manually add proxies or reset used proxies via dashboard API

## 📦 Project Structure

```
├── src/
│   ├── bot/
│   │   └── messageHandler.ts      # Telegram message processing
│   ├── dashboard/
│   │   └── server.ts               # Express admin panel
│   ├── database/
│   │   ├── client.ts               # Supabase client
│   │   ├── migrate.ts              # Migration runner
│   │   └── schema.sql              # Database schema
│   ├── services/
│   │   ├── configService.ts        # Configuration management
│   │   ├── proxyService.ts         # Proxy pool operations
│   │   └── postService.ts          # Post queue operations
│   ├── utils/
│   │   └── proxyProcessor.ts       # Proxy extraction & normalization
│   ├── types/
│   │   └── index.ts                # TypeScript type definitions
│   ├── index.ts                    # Main bot entry
│   └── worker.ts                   # Background queue processor
├── public/
│   └── index.html                  # Dashboard UI
├── package.json
├── tsconfig.json
└── README.md
```

## 🚀 Deployment

### Using PM2

```bash
npm run build

pm2 start dist/index.js --name telegram-bot
pm2 start dist/worker.js --name telegram-worker
pm2 start dist/dashboard/server.js --name telegram-dashboard

pm2 save
pm2 startup
```

### Using Docker

Create `Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
CMD ["node", "dist/index.js"]
```

Build and run:

```bash
docker build -t telegram-aggregator .
docker run -d --env-file .env telegram-aggregator
```

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please follow TypeScript best practices and include tests for new features.

---

Built with ❤️ using TypeScript, Telegraf, and Supabase
