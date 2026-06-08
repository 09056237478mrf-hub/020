# 📊 Hourly Reports & Enhanced Proxy Fingerprinting

## Overview

This document describes the implementation of two critical features:
1. **Hourly Status Reports** - Automated reports sent to a dedicated channel
2. **Enhanced Proxy Fingerprinting** - Unique identification based on protocol + host + port + secret

---

## 🕐 Feature 1: Hourly Status Reports

### Purpose

Automatically send bot status reports every hour to a dedicated report channel for monitoring system health and performance.

### Configuration

#### Environment Variable

Add to your `.env` file:
```env
REPORT_CHANNEL_ID=@your_report_channel
```

**Options**:
- Channel username: `@report_channel`
- Channel ID: `-1001234567890`
- Leave as `@your_report_channel` to disable reports

#### How It Works

1. **Initialization**: Report service starts when bot launches
2. **First Report**: Sends immediately on startup
3. **Interval**: Sends every 3,600,000 milliseconds (exactly 1 hour)
4. **Graceful Shutdown**: Stops cleanly when bot terminates

### Report Format

```
📊 Hourly Bot Status Report

Timestamp: 06/08/2026, 15:30 UTC

Proxies in Database Queue: 42
Movie/Series Posts in Queue: 3
Total Proxies Processed Overall: 156

━━━━━━━━━━━━━━━━━━━━

Status: ✅ Operational
```

### Implementation Details

#### New File: `src/services/reportService.ts`

**Key Methods**:

```typescript
// Start hourly reports
start(reportChannelId: string): void

// Stop hourly reports
stop(): void

// Send report manually (for testing)
triggerManualReport(): Promise<void>

// Build formatted report message
private buildReportMessage(
  availableProxies: number,
  queuedPosts: number,
  totalProxies: number
): string
```

#### Statistics Collected

| Metric | Source | Description |
|--------|--------|-------------|
| **Proxies in Database Queue** | `proxyService.getStats()` | Available unused proxies |
| **Movie/Series Posts in Queue** | `postService.getQueueStats()` | Posts waiting for proxies |
| **Total Proxies Processed Overall** | `proxyService.getStats()` | All proxies in database |

#### Modified Files

**`src/index.ts`**:
- Import `ReportService`
- Initialize service on bot launch
- Start hourly interval
- Stop service on shutdown

```typescript
// Initialize hourly report service
const reportService = new ReportService(bot);
const reportChannelId = process.env.REPORT_CHANNEL_ID;

// Start bot
bot.launch()
  .then(() => {
    // Start hourly reporting if configured
    if (reportChannelId) {
      reportService.start(reportChannelId);
      console.log(`📊 Hourly reports enabled for: ${reportChannelId}`);
    }
  });

// Graceful shutdown
process.once('SIGINT', () => {
  reportService.stop();
  bot.stop('SIGINT');
});
```

### Testing

#### Test 1: Manual Report

```bash
# In Node.js console or add to bot command
reportService.triggerManualReport();
```

**Expected**: Report sent immediately to configured channel

#### Test 2: Hourly Interval

1. Start bot
2. Wait 1 hour
3. Check report channel

**Expected**: New report appears every hour

#### Test 3: Disabled Reports

1. Set `REPORT_CHANNEL_ID=@your_report_channel` (default placeholder)
2. Start bot

**Expected**: Log message "⚠️ Report channel not configured, hourly reports disabled"

### Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| No reports sent | Channel ID not configured | Update `REPORT_CHANNEL_ID` in `.env` |
| 400 Bad Request | Bot not admin in channel | Add bot as admin to report channel |
| Reports stop after restart | Service not initialized | Verify `index.ts` modifications |

---

## 🔑 Feature 2: Enhanced Proxy Fingerprinting

### Purpose

Prevent duplicate proxies while allowing proxies with same IP but different ports or secrets. Uses **protocol + host + port + secret** for unique identification.

### Old vs New Fingerprinting

#### ❌ Old Method (Too Broad)

```
URL: vless://uuid1@server.com:443?params#remark1
URL: vless://uuid2@server.com:8443?params#remark2

Old Fingerprint: Both considered duplicates (same server)
Result: Second proxy rejected incorrectly
```

#### ✅ New Method (Precise)

```
URL: vless://uuid1@server.com:443?params#remark1
Fingerprint: vless://server.com:443:uuid1

URL: vless://uuid2@server.com:8443?params#remark2  
Fingerprint: vless://server.com:8443:uuid2

Result: Both proxies accepted (different port + UUID)
```

### Fingerprint Components by Protocol

#### VLESS

**Format**: `vless://uuid@server:port?params#remark`

**Fingerprint**: `vless://server:port:uuid`

**Example**:
```
URL: vless://a1b2c3@example.com:443?type=ws#Channel1
Fingerprint: vless://example.com:443:a1b2c3
```

#### VMESS

**Format**: `vmess://base64(json_config)`

**Fingerprint**: `vmess://server:port:uuid`

**Extracted from JSON**:
- `add` → server
- `port` → port
- `id` → uuid

**Example**:
```
JSON: {"add":"example.com","port":"443","id":"a1b2c3","ps":"Channel1"}
Fingerprint: vmess://example.com:443:a1b2c3
```

#### Trojan

**Format**: `trojan://password@server:port?params#remark`

**Fingerprint**: `trojan://server:port:password`

**Example**:
```
URL: trojan://mypass123@example.com:443?sni=example.com#Channel1
Fingerprint: trojan://example.com:443:mypass123
```

#### Shadowsocks (SS)

**Format**: `ss://base64(method:password)@server:port#remark`

**Fingerprint**: `ss://server:port:method:password`

**Example**:
```
URL: ss://YWVzLTI1Ni1nY206cGFzczEyMw==@example.com:8388#Channel1
Decoded: aes-256-gcm:pass123
Fingerprint: ss://example.com:8388:aes-256-gcm:pass123
```

#### Telegram Proxy

**Format**: `https://t.me/proxy?server=X&port=Y&secret=Z` or `tg://proxy?server=X&port=Y&secret=Z`

**Fingerprint**: `telegram_proxy://server:port:secret`

**Example**:
```
URL: https://t.me/proxy?server=149.154.167.99&port=443&secret=dd12345
Fingerprint: telegram_proxy://149.154.167.99:443:dd12345
```

### Implementation

#### New Functions in `proxyProcessor.ts`

```typescript
// Extract VLESS components
extractVlessComponents(url: string): string

// Extract Trojan components  
extractTrojanComponents(url: string): string

// Extract Shadowsocks components
extractShadowsocksComponents(url: string): string

// Updated VMESS normalization
normalizeVmessUrl(url: string): string

// Updated standard URL normalization
normalizeStandardUrl(url: string): string
```

#### Fingerprint Generation Flow

```
1. Proxy URL received
   ↓
2. Detect protocol type
   ↓
3. Extract components:
   - Server/Host (lowercased)
   - Port
   - Secret (UUID, password, etc.)
   ↓
4. Build normalized string:
   protocol://server:port:secret
   ↓
5. Generate SHA256 hash
   ↓
6. Store in database as fingerprint
```

### Benefits

| Benefit | Description |
|---------|-------------|
| **No False Duplicates** | Same server with different ports allowed |
| **Unique Secrets** | Different UUIDs/passwords = different proxies |
| **Protocol Aware** | Same server with different protocols allowed |
| **Remark Independent** | Channel tags don't affect fingerprint |

### Examples

#### ✅ Example 1: Different Ports (Allowed)

```typescript
Proxy 1: vless://uuid1@server.com:443?params
Fingerprint: vless://server.com:443:uuid1

Proxy 2: vless://uuid1@server.com:8443?params  
Fingerprint: vless://server.com:8443:uuid1

Result: ✅ Both added (different ports)
```

#### ✅ Example 2: Different UUIDs (Allowed)

```typescript
Proxy 1: vless://uuid1@server.com:443?params
Fingerprint: vless://server.com:443:uuid1

Proxy 2: vless://uuid2@server.com:443?params
Fingerprint: vless://server.com:443:uuid2

Result: ✅ Both added (different UUIDs)
```

#### ✅ Example 3: Different Protocols (Allowed)

```typescript
Proxy 1: vless://uuid1@server.com:443?params
Fingerprint: vless://server.com:443:uuid1

Proxy 2: trojan://pass1@server.com:443?params
Fingerprint: trojan://server.com:443:pass1

Result: ✅ Both added (different protocols)
```

#### ❌ Example 4: True Duplicate (Rejected)

```typescript
Proxy 1: vless://uuid1@server.com:443?params#Channel1
Fingerprint: vless://server.com:443:uuid1

Proxy 2: vless://uuid1@server.com:443?params#Channel2
Fingerprint: vless://server.com:443:uuid1

Result: ❌ Second rejected (identical components, different remark ignored)
```

### Console Logs

#### Successful Addition

```
🔑 Normalizing proxy - Type: vless, URL: vless://a1b2c3@example.com:443...
   VLESS fingerprint components: server=example.com, port=443, uuid=a1b2c3...
   Fingerprint: 3f8b4d9a2c1e5f7a...
✅ Successfully added new vless proxy to pool (ID: 123)
```

#### Duplicate Detection

```
🔑 Normalizing proxy - Type: vless, URL: vless://a1b2c3@example.com:443...
   VLESS fingerprint components: server=example.com, port=443, uuid=a1b2c3...
   Fingerprint: 3f8b4d9a2c1e5f7a...
⚠️ Proxy already exists (duplicate): vless://a1b2c3@example.com:443...
```

---

## 🔧 Feature 3: Fixed Signature Formatting

### Issue

Previously, signature was formatted in a way that could break HTML parsing or not display properly.

### Fix

**Updated in `entityProcessor.ts` and `proxyProcessor.ts`**:

#### Before

```typescript
// Could cause parsing issues or awkward spacing
message += `\n\n${signatureText} <a href="${signatureLink}">${signatureLink}</a>`;
```

#### After

```typescript
// Clean separation: text on one line, link on next line
if (signatureText && signatureLink) {
  message += `\n\n${signatureText}\n<a href="${signatureLink}">${signatureLink}</a>`;
} else if (signatureText) {
  message += `\n\n${signatureText}`;
} else if (signatureLink) {
  message += `\n\n<a href="${signatureLink}">${signatureLink}</a>`;
}
```

### Output Example

```
[Movie content]

پروکسی | پروکسی | پروکسی | پروکسی | پروکسی | پروکسی

⚡
https://t.me/Flash_proxyy
```

**Benefits**:
- ✅ Clean HTML formatting
- ✅ No parsing errors
- ✅ Proper text flow
- ✅ Works with all Telegram clients

---

## 📊 Summary of Changes

### New Files

| File | Purpose |
|------|---------|
| `src/services/reportService.ts` | Hourly status report generation and sending |

### Modified Files

| File | Changes |
|------|---------|
| `.env` | Added `REPORT_CHANNEL_ID` |
| `.env.example` | Added `REPORT_CHANNEL_ID` documentation |
| `src/index.ts` | Initialize and start report service |
| `src/utils/proxyProcessor.ts` | Enhanced fingerprinting with component extraction |
| `src/utils/entityProcessor.ts` | Fixed signature formatting |

### Modified Functions

| Function | File | Change |
|----------|------|--------|
| `normalizeVmessUrl()` | `proxyProcessor.ts` | Extract server + port + uuid |
| `normalizeStandardUrl()` | `proxyProcessor.ts` | Use component extraction |
| `buildFormattedMessage()` | `entityProcessor.ts` | Fix signature spacing |
| `buildFinalMessage()` | `proxyProcessor.ts` | Fix signature spacing |
| `buildFinalMessageProfessional()` | `proxyProcessor.ts` | Fix signature spacing |

### New Functions

| Function | File | Purpose |
|----------|------|---------|
| `extractVlessComponents()` | `proxyProcessor.ts` | Extract VLESS server, port, UUID |
| `extractTrojanComponents()` | `proxyProcessor.ts` | Extract Trojan server, port, password |
| `extractShadowsocksComponents()` | `proxyProcessor.ts` | Extract SS server, port, method, password |

---

## 🚀 Deployment

### Compile

```bash
npx tsc
```

**Status**: ✅ Exit code 0 (no errors)

### Update Environment

```bash
# Add to .env
REPORT_CHANNEL_ID=@your_report_channel
```

### Deploy

```bash
git add .
git commit -m "feat: Hourly reports + enhanced proxy fingerprinting + signature fix"
git push origin main
```

### Monitor

**Bot Startup Logs**:
```
🤖 Telegram Content Aggregator Bot Started
📡 Listening for channel posts...
📊 Hourly reports enabled for: @report_channel
```

**First Report**:
- Check report channel immediately after startup
- Report should appear within seconds

**Hourly Reports**:
- Reports appear every 60 minutes
- Check timestamps in report messages

**Proxy Processing**:
```
🔑 Normalizing proxy - Type: vless, URL: vless://...
   VLESS fingerprint components: server=example.com, port=443, uuid=a1b2c3...
   Fingerprint: 3f8b4d9a2c1e5f7a...
✅ Successfully added new vless proxy to pool
```

---

## 🧪 Testing

### Test 1: Hourly Reports

1. Configure `REPORT_CHANNEL_ID` in `.env`
2. Start bot
3. Verify first report sent immediately
4. Wait 1 hour, verify second report

### Test 2: Enhanced Fingerprinting

**Test Case: Same Server, Different Ports**

```bash
# Add proxy 1
vless://uuid1@server.com:443?params

# Add proxy 2  
vless://uuid1@server.com:8443?params

# Expected: Both added successfully
```

**Test Case: Same Components**

```bash
# Add proxy 1
vless://uuid1@server.com:443?params#Channel1

# Add proxy 2
vless://uuid1@server.com:443?params#Channel2

# Expected: Second rejected as duplicate
```

### Test 3: Signature Formatting

1. Send post to Channel B
2. Check final output on target channel
3. Verify signature appears on separate lines
4. Verify no parsing errors

---

## ✅ Implementation Status

**Hourly Reports**: ✅ Complete  
**Enhanced Fingerprinting**: ✅ Complete  
**Signature Fix**: ✅ Complete  
**Compilation**: ✅ No errors  
**Documentation**: ✅ Complete  

**Priority**: Critical (P0)  
**Version**: 3.1 (Reports + Fingerprinting)  
**Date**: June 8, 2026  

---

## 📝 Configuration Checklist

- [ ] Add `REPORT_CHANNEL_ID` to `.env`
- [ ] Create report channel in Telegram
- [ ] Add bot as admin to report channel
- [ ] Deploy updated code
- [ ] Verify first report received
- [ ] Test proxy fingerprinting with different ports
- [ ] Test proxy fingerprinting with different UUIDs
- [ ] Verify signature formatting in final posts

---

**Implementation Complete**: ✅ Ready for Deployment
