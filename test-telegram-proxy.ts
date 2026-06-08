/**
 * Test script for Telegram proxy normalization
 * Run: npx ts-node test-telegram-proxy.ts
 */

import { extractProxyUrls, normalizeProxyUrl, getProxyType } from './src/utils/proxyProcessor';

console.log('🧪 Testing Telegram Proxy Normalization\n');
console.log('═'.repeat(80));

// Test cases
const testCases = [
  {
    name: 'HTTPS format - standard order',
    url: 'https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603010200010001fc'
  },
  {
    name: 'HTTPS format - different parameter order',
    url: 'https://t.me/proxy?secret=ee1603010200010001fc&server=87.248.129.224&port=4455'
  },
  {
    name: 'TG format - standard order',
    url: 'tg://proxy?server=192.168.1.1&port=8080&secret=abc123'
  },
  {
    name: 'TG format - different parameter order',
    url: 'tg://proxy?secret=abc123&port=8080&server=192.168.1.1'
  },
  {
    name: 'VLESS proxy (for comparison)',
    url: 'vless://abc123@example.com:443?encryption=none&security=tls#TestProxy'
  }
];

// Store fingerprints for duplicate detection testing
const fingerprints: { [key: string]: string } = {};

testCases.forEach((testCase, index) => {
  console.log(`\n📋 Test ${index + 1}: ${testCase.name}`);
  console.log('─'.repeat(80));
  console.log(`Input URL: ${testCase.url}`);
  console.log('');
  
  try {
    // Test type detection
    const type = getProxyType(testCase.url);
    console.log(`✅ Type detected: ${type}`);
    
    // Test normalization
    const result = normalizeProxyUrl(testCase.url);
    console.log(`✅ Fingerprint: ${result.normalized}`);
    console.log(`✅ Type returned: ${result.type}`);
    
    // Store fingerprint
    fingerprints[testCase.name] = result.normalized;
    
  } catch (error) {
    console.error('❌ TEST FAILED:', error);
    if (error instanceof Error) {
      console.error('   Error message:', error.message);
      console.error('   Stack:', error.stack);
    }
  }
});

// Duplicate detection tests
console.log('\n\n' + '═'.repeat(80));
console.log('🔍 DUPLICATE DETECTION TESTS');
console.log('═'.repeat(80));

// Test 1: HTTPS same parameters, different order
console.log('\n📋 Test: HTTPS proxies with different parameter order');
const fp1 = fingerprints['HTTPS format - standard order'];
const fp2 = fingerprints['HTTPS format - different parameter order'];
if (fp1 === fp2) {
  console.log('✅ PASS: Same fingerprint (duplicates detected correctly)');
  console.log(`   Fingerprint: ${fp1}`);
} else {
  console.log('❌ FAIL: Different fingerprints (should be the same!)');
  console.log(`   FP1: ${fp1}`);
  console.log(`   FP2: ${fp2}`);
}

// Test 2: TG same parameters, different order
console.log('\n📋 Test: TG proxies with different parameter order');
const fp3 = fingerprints['TG format - standard order'];
const fp4 = fingerprints['TG format - different parameter order'];
if (fp3 === fp4) {
  console.log('✅ PASS: Same fingerprint (duplicates detected correctly)');
  console.log(`   Fingerprint: ${fp3}`);
} else {
  console.log('❌ FAIL: Different fingerprints (should be the same!)');
  console.log(`   FP3: ${fp3}`);
  console.log(`   FP4: ${fp4}`);
}

// Test 3: HTTPS vs TG with same parameters
console.log('\n📋 Test: HTTPS vs TG format with same server/port/secret');
const httpsProxy = 'https://t.me/proxy?server=test.com&port=443&secret=abc';
const tgProxy = 'tg://proxy?server=test.com&port=443&secret=abc';

try {
  const httpsFP = normalizeProxyUrl(httpsProxy);
  const tgFP = normalizeProxyUrl(tgProxy);
  
  if (httpsFP.normalized === tgFP.normalized) {
    console.log('✅ PASS: Same fingerprint (format doesn\'t matter)');
    console.log(`   Fingerprint: ${httpsFP.normalized}`);
  } else {
    console.log('❌ FAIL: Different fingerprints (should be the same!)');
    console.log(`   HTTPS FP: ${httpsFP.normalized}`);
    console.log(`   TG FP: ${tgFP.normalized}`);
  }
} catch (error) {
  console.error('❌ TEST FAILED:', error);
}

// Test 4: Extraction test
console.log('\n\n' + '═'.repeat(80));
console.log('🔍 EXTRACTION TEST');
console.log('═'.repeat(80));

const sampleMessage = `
Check out these proxies:

https://t.me/proxy?server=87.248.129.224&port=4455&secret=ee1603010200010001fc
tg://proxy?server=192.168.1.1&port=8080&secret=abc123
vless://abc@example.com:443?encryption=none

Enjoy!
`;

console.log('\nSample message:');
console.log(sampleMessage);
console.log('\nExtracting proxies...\n');

const extracted = extractProxyUrls(sampleMessage);
console.log(`✅ Extracted ${extracted.length} proxies:`);
extracted.forEach((proxy, index) => {
  console.log(`   ${index + 1}. ${proxy}`);
});

// Summary
console.log('\n\n' + '═'.repeat(80));
console.log('📊 TEST SUMMARY');
console.log('═'.repeat(80));

let passed = 0;
let failed = 0;

// Check results
if (fp1 === fp2) passed++; else failed++;
if (fp3 === fp4) passed++; else failed++;

console.log(`✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);
console.log(`📊 Total:  ${passed + failed}`);

if (failed === 0) {
  console.log('\n🎉 All tests PASSED! Telegram proxy normalization is working correctly.\n');
} else {
  console.log('\n⚠️  Some tests FAILED. Review the output above.\n');
  process.exit(1);
}
