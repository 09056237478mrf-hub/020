# 🧪 Testing Guide - Dual-Channel Architecture

## 🎯 Overview

This guide provides comprehensive test scenarios to verify the dual-channel architecture is working correctly.

---

## ✅ Pre-Testing Checklist

Before running tests, ensure:

- [ ] Database migration completed
- [ ] Proxy storage channel created
- [ ] Bot added as admin to storage channel
- [ ] Dashboard configuration updated
- [ ] All services running (main bot, worker, dashboard)
- [ ] Source channels configured

---

## 🧪 Test Scenarios

### Test 1: Pure Proxy Message (Most Important) ⭐

**Objective**: Verify pure proxy messages are archived but NOT forwarded to main channel.

**Steps**:
1. Send a message to your source channel containing ONLY proxies:
   ```
   vless://abc123@example.com:443?...
   vmess://eyJhZGQiOiIxMjcuMC4wLjEiLCJhaWQiOiIw...
   ss://YWVzLTI1Ni1nY206cGFzc3dvcmQ=@192.168.1.1:8388
   ```

**Expected Results**:
- ✅ Bot logs: `🔗 Found 3 proxy URLs in message`
- ✅ Bot logs: `✅ Forwarded 3 proxies to storage channel`
- ✅ Bot logs: `✋ Pure proxy message detected. Skipping main channel.`
- ✅ Proxies appear in **Proxy Storage Channel**
- ❌ Message does NOT appear in **Main Target Channel**
- ✅ Database: 3 new rows in `proxies_pool`

**Pass Criteria**: Pure proxy message archived but NOT forwarded to main.

---

### Test 2: Media Post with Caption

**Objective**: Verify photo/video posts are formatted and forwarded to main channel.

**Steps**:
1. Send a photo with caption to source channel:
   ```
   [Upload any photo]
   
   🎬 Inception (2010)
   Director: Christopher Nolan
   ⭐ Rating: 8.8/10
   
   @source_channel
   https://t.me/source_channel
   
   vless://proxy1...
   vmess://proxy2...
   ```

**Expected Results**:
- ✅ Bot logs: `📨 New message from source channel: source1`
- ✅ Bot logs: `🔗 Found 2 proxy URLs in message`
- ✅ Bot logs: `✅ Forwarded 2 proxies to storage channel`
- ✅ Bot logs: `✅ Sent photo post to target channel`
- ✅ Raw proxies appear in **Proxy Storage Channel**
- ✅ Formatted post appears in **Main Target Channel** with:
  - Photo attached
  - Caption cleaned (no @mentions or links)
  - Proxy grid at bottom (e.g., 6 proxies from pool)
  - Decorative separators
  - Signature at bottom
- ✅ Database: `processed_posts` has new entry

**Expected Output Format**:
```
[Photo]

🎬 Inception (2010)
Director: Christopher Nolan
⭐ Rating: 8.8/10

━━━━━━━━━━━━━━━━━━━━
[پروکسی 1](url) | [پروکسی 2](url) | [پروکسی 3](url)
[پروکسی 4](url) | [پروکسی 5](url) | [پروکسی 6](url)

━━━━━━━━━━━━━━━━━━━━

🎬 به کانال ما بپیوندید!
[📢 عضویت در کانال](https://t.me/your_channel)
```

**Pass Criteria**: Media post cleaned, formatted with grid, and forwarded to main.

---

### Test 3: Text-Only Post

**Objective**: Verify text posts (no media) are processed correctly.

**Steps**:
1. Send a text message to source channel:
   ```
   🎭 Breaking News: New Season Released!
   
   Watch now on our channel.
   
   @source_channel
   ```

**Expected Results**:
- ✅ Bot logs: `📨 New message from source channel`
- ✅ Bot logs: `✅ Sent text post to target channel`
- ✅ Post appears in **Main Target Channel** with:
  - Text cleaned
  - Proxy grid (if available)
  - Signature
- ✅ Database: `processed_posts` has new entry

**Pass Criteria**: Text post cleaned, formatted, and forwarded.

---

### Test 4: Duplicate Detection

**Objective**: Verify duplicate posts are not forwarded twice.

**Steps**:
1. Send the same photo with same caption twice to source channel

**Expected Results**:
- ✅ First time: Post forwarded to main channel
- ✅ Second time: Bot logs `Duplicate post detected, skipping`
- ❌ Duplicate does NOT appear in main channel
- ✅ Database: Only one entry in `processed_posts`

**Pass Criteria**: Duplicate posts blocked successfully.

---

### Test 5: Proxy Deduplication

**Objective**: Verify same proxy is not added twice to pool.

**Steps**:
1. Send a proxy to source channel:
   ```
   vless://abc123@example.com:443?encryption=none&security=tls&type=tcp&host=example.com#TestProxy
   ```
2. Send the same proxy again (even with different remark):
   ```
   vless://abc123@example.com:443?encryption=none&security=tls&type=tcp&host=example.com#DifferentRemark
   ```

**Expected Results**:
- ✅ First time: Bot logs `✅ Added new vless proxy to pool`
- ✅ Second time: Bot logs `Proxy already exists (duplicate)`
- ✅ Database: Only one entry in `proxies_pool` (same fingerprint)

**Pass Criteria**: Proxy fingerprinting prevents duplicates.

---

### Test 6: Queue System

**Objective**: Verify posts are queued when insufficient proxies available.

**Steps**:
1. Reset all proxies via dashboard (or delete all from `proxies_pool`)
2. Send a media post to source channel

**Expected Results**:
- ✅ Bot logs: `📥 Post queued, waiting for X proxies`
- ✅ Database: New entry in `queued_posts`
- ❌ Post does NOT appear in main channel yet
- ✅ Dashboard: "Queued Posts" count increases

**Pass Criteria**: Post queued when proxies insufficient.

---

### Test 7: Background Worker Processing

**Objective**: Verify worker processes queue when proxies become available.

**Steps**:
1. Ensure post is queued (from Test 6)
2. Send enough proxies to source channel
3. Wait for worker cycle (max 30 seconds)

**Expected Results**:
- ✅ Worker logs: `📋 Processing X queued posts`
- ✅ Worker logs: `✅ Successfully sent queued post`
- ✅ Post appears in main channel with grid layout
- ✅ Database: Entry removed from `queued_posts`
- ✅ Database: Entry added to `processed_posts`
- ✅ Dashboard: "Queued Posts" count decreases

**Pass Criteria**: Worker successfully processes queue.

---

### Test 8: VMESS Proxy Normalization

**Objective**: Verify VMESS proxies are fingerprinted correctly.

**Steps**:
1. Send a VMESS proxy to source channel:
   ```
   vmess://eyJhZGQiOiIxMjcuMC4wLjEiLCJwcyI6IlRlc3QgU2VydmVyIiwicG9ydCI6IjQ0MyIsImlkIjoiYWJjMTIzIiwiYWlkIjoiMCJ9
   ```
2. Send the same VMESS with different `ps` (display name):
   ```
   vmess://eyJhZGQiOiIxMjcuMC4wLjEiLCJwcyI6IkRpZmZlcmVudCBOYW1lIiwicG9ydCI6IjQ0MyIsImlkIjoiYWJjMTIzIiwiYWlkIjoiMCJ9
   ```

**Expected Results**:
- ✅ First time: Added to pool
- ✅ Second time: Detected as duplicate (same fingerprint despite different `ps`)
- ✅ Database: Only one entry

**Pass Criteria**: VMESS fingerprinting ignores display name.

---

### Test 9: Dashboard Configuration

**Objective**: Verify dashboard can update all settings.

**Steps**:
1. Open dashboard: `http://localhost:3000`
2. Update all fields:
   - Target Channel ID: `@test_target`
   - Proxy Storage Channel: `@test_storage`
   - Source Channels: `@test_source1, @test_source2`
   - Proxy Count: 5
   - Hyperlink Text: `TEST_PROXY`
   - Signature Text: `Test Signature`
   - Signature Link: `https://t.me/test`
3. Click "Save Configuration"

**Expected Results**:
- ✅ Green success message: "Configuration saved successfully!"
- ✅ Page reload shows updated values
- ✅ Database: `dashboard_config` table updated
- ✅ Bot uses new configuration immediately (within cache TTL)

**Pass Criteria**: Dashboard saves and loads configuration correctly.

---

### Test 10: Link Preview Suppression

**Objective**: Verify proxy links don't show ugly previews.

**Steps**:
1. Send a media post with proxies to source channel
2. Check the formatted post in main target channel

**Expected Results**:
- ✅ Proxy hyperlinks are clickable
- ❌ No link preview cards displayed
- ✅ Message looks clean and professional

**Pass Criteria**: Link previews are suppressed.

---

### Test 11: Persian/RTL Support

**Objective**: Verify Persian text displays correctly.

**Steps**:
1. Set "Hyperlink Text" to `پروکسی` in dashboard
2. Set "Signature Text" to `🎬 به کانال ما بپیوندید!`
3. Send a media post with Persian caption

**Expected Results**:
- ✅ Persian text displays correctly (right-to-left)
- ✅ Proxy links show as `[پروکسی 1]`, `[پروکسی 2]`, etc.
- ✅ Signature shows Persian text

**Pass Criteria**: Persian/RTL text renders correctly.

---

### Test 12: Multi-Row Proxy Grid

**Objective**: Verify proxy grid layout with multiple rows.

**Steps**:
1. Set "Proxy Count" to 9 in dashboard
2. Ensure 9+ proxies in pool
3. Send a media post

**Expected Results**:
- ✅ Post shows 3 rows of proxies:
  ```
  [پروکسی 1](url) | [پروکسی 2](url) | [پروکسی 3](url)
  [پروکسی 4](url) | [پروکسی 5](url) | [پروکسی 6](url)
  [پروکسی 7](url) | [پروکسی 8](url) | [پروکسی 9](url)
  ```

**Pass Criteria**: Grid layout handles multiple rows correctly.

---

## 📊 Dashboard Testing

### Statistics Verification

**Steps**:
1. Open dashboard
2. Check statistics section

**Expected**:
- ✅ Total Proxies: Shows correct count from database
- ✅ Available Proxies: Shows count where `used = false`
- ✅ Used Proxies: Shows count where `used = true`
- ✅ Queued Posts: Shows count from `queued_posts`
- ✅ Statistics auto-refresh every 10 seconds

---

## 🐛 Error Handling Tests

### Test 13: Invalid Channel ID

**Steps**:
1. Set "Proxy Storage Channel" to invalid ID: `@nonexistent_channel_xyz`
2. Send proxies to source channel

**Expected Results**:
- ✅ Bot logs error: `Error forwarding proxies to storage channel`
- ✅ Bot continues processing (doesn't crash)
- ✅ Proxies still saved to database

**Pass Criteria**: Graceful error handling, no crash.

---

### Test 14: Bot Not Admin

**Steps**:
1. Remove bot admin permissions from proxy storage channel
2. Send proxies to source channel

**Expected Results**:
- ✅ Bot logs error (403 Forbidden or similar)
- ✅ Bot continues processing
- ✅ Proxies still saved to database

**Pass Criteria**: Graceful error handling.

---

### Test 15: Database Connection Lost

**Steps**:
1. Temporarily disable Supabase connection (wrong credentials)
2. Send message to source channel

**Expected Results**:
- ✅ Bot logs database error
- ✅ Bot doesn't crash (error caught)

**Pass Criteria**: Robust error handling.

---

## 📝 Test Results Template

Copy this template for each test:

```
Test #: ___
Test Name: ___________________
Date: ___________________
Tester: ___________________

Status: [ ] PASS  [ ] FAIL  [ ] PARTIAL

Expected Results:
- [ ] Result 1
- [ ] Result 2
- [ ] Result 3

Actual Results:
___________________________________
___________________________________

Issues Found:
___________________________________

Notes:
___________________________________
```

---

## 🎯 Success Criteria

✅ **All 15 tests PASS**  
✅ **No crashes or unhandled errors**  
✅ **Dashboard statistics accurate**  
✅ **Pure proxy messages correctly filtered**  
✅ **Rich content formatted professionally**  
✅ **Queue system works correctly**  
✅ **Persian text displays properly**

---

## 🚀 Automated Testing (Future)

For production deployments, consider:

- **Unit tests** for utility functions
- **Integration tests** for services
- **End-to-end tests** using Telegram test environment
- **Load testing** for high-volume scenarios

---

**Version**: 2.0.0  
**Testing Date**: ___________  
**Testing Status**: ___________
