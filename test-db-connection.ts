/**
 * Database Connection Test Script
 * Run this to verify Supabase connection and table access
 * 
 * Usage: npx ts-node test-db-connection.ts
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

async function testDatabaseConnection() {
  console.log('🧪 Database Connection Test\n');
  console.log('━'.repeat(50));

  // Step 1: Check environment variables
  console.log('\n📋 Step 1: Checking Environment Variables');
  console.log('─'.repeat(50));
  
  if (!process.env.SUPABASE_URL) {
    console.error('❌ SUPABASE_URL is missing!');
    return;
  }
  if (!process.env.SUPABASE_KEY) {
    console.error('❌ SUPABASE_KEY is missing!');
    return;
  }
  
  console.log(`✅ SUPABASE_URL: ${process.env.SUPABASE_URL}`);
  console.log(`✅ SUPABASE_KEY: ${process.env.SUPABASE_KEY.substring(0, 20)}...`);

  // Step 2: Create Supabase client
  console.log('\n🔌 Step 2: Creating Supabase Client');
  console.log('─'.repeat(50));
  
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_KEY
  );
  console.log('✅ Supabase client created');

  // Step 3: Test dashboard_config table
  console.log('\n📊 Step 3: Testing dashboard_config Table');
  console.log('─'.repeat(50));
  
  try {
    const { data: configData, error: configError } = await supabase
      .from('dashboard_config')
      .select('*')
      .limit(1);
    
    if (configError) {
      console.error('❌ Error accessing dashboard_config:', configError);
      console.error('   Code:', configError.code);
      console.error('   Message:', configError.message);
    } else {
      console.log('✅ dashboard_config accessible');
      console.log('   Rows found:', configData?.length || 0);
      if (configData && configData.length > 0) {
        console.log('   Target Channel:', configData[0].target_channel_id);
        console.log('   Proxy Storage:', configData[0].proxy_storage_channel || 'N/A');
      }
    }
  } catch (error) {
    console.error('❌ Critical error accessing dashboard_config:', error);
  }

  // Step 4: Test proxies_pool table
  console.log('\n🔗 Step 4: Testing proxies_pool Table');
  console.log('─'.repeat(50));
  
  try {
    const { data: proxyData, error: proxyError, count } = await supabase
      .from('proxies_pool')
      .select('*', { count: 'exact', head: false })
      .limit(5);
    
    if (proxyError) {
      console.error('❌ Error accessing proxies_pool:', proxyError);
      console.error('   Code:', proxyError.code);
      console.error('   Message:', proxyError.message);
      
      if (proxyError.code === '42P01') {
        console.log('\n💡 Table does not exist. Run migration:');
        console.log('   Execute src/database/schema.sql in Supabase SQL Editor');
      } else if (proxyError.code === '42501') {
        console.log('\n💡 Permission denied. Disable RLS:');
        console.log('   ALTER TABLE proxies_pool DISABLE ROW LEVEL SECURITY;');
      }
    } else {
      console.log('✅ proxies_pool accessible');
      console.log('   Total rows:', count || 0);
      console.log('   Sample rows:', proxyData?.length || 0);
      
      if (proxyData && proxyData.length > 0) {
        console.log('\n   Sample Proxies:');
        proxyData.forEach((proxy, idx) => {
          console.log(`   ${idx + 1}. Type: ${proxy.type}, Used: ${proxy.is_used}, URL: ${proxy.proxy_url.substring(0, 40)}...`);
        });
      }
    }
  } catch (error) {
    console.error('❌ Critical error accessing proxies_pool:', error);
  }

  // Step 5: Test insert operation
  console.log('\n💾 Step 5: Testing Insert Operation');
  console.log('─'.repeat(50));
  
  const testProxy = `vless://test-${Date.now()}@example.com:443?test`;
  const testFingerprint = `test_fingerprint_${Date.now()}`;
  
  try {
    const { data: insertData, error: insertError } = await supabase
      .from('proxies_pool')
      .insert({
        proxy_url: testProxy,
        fingerprint: testFingerprint,
        type: 'vless',
        is_used: false
      })
      .select();
    
    if (insertError) {
      console.error('❌ Insert operation FAILED:', insertError);
      console.error('   Code:', insertError.code);
      console.error('   Message:', insertError.message);
      
      if (insertError.code === '42501') {
        console.log('\n💡 RLS is blocking inserts. Run:');
        console.log('   ALTER TABLE proxies_pool DISABLE ROW LEVEL SECURITY;');
      }
    } else {
      console.log('✅ Insert operation SUCCESSFUL');
      console.log('   Inserted ID:', insertData?.[0]?.id);
      
      // Clean up test data
      await supabase
        .from('proxies_pool')
        .delete()
        .eq('fingerprint', testFingerprint);
      console.log('✅ Test data cleaned up');
    }
  } catch (error) {
    console.error('❌ Critical error during insert:', error);
  }

  // Step 6: Count available proxies
  console.log('\n📈 Step 6: Proxy Pool Statistics');
  console.log('─'.repeat(50));
  
  try {
    const { count: totalCount } = await supabase
      .from('proxies_pool')
      .select('*', { count: 'exact', head: true });
    
    const { count: usedCount } = await supabase
      .from('proxies_pool')
      .select('*', { count: 'exact', head: true })
      .eq('is_used', true);
    
    const { count: availableCount } = await supabase
      .from('proxies_pool')
      .select('*', { count: 'exact', head: true })
      .eq('is_used', false);
    
    console.log(`📊 Total Proxies: ${totalCount || 0}`);
    console.log(`✅ Available Proxies: ${availableCount || 0}`);
    console.log(`🔒 Used Proxies: ${usedCount || 0}`);
    
    if ((totalCount || 0) === 0) {
      console.log('\n⚠️  Proxy pool is empty!');
      console.log('   Send proxy messages to source channel to populate pool.');
    }
  } catch (error) {
    console.error('❌ Error getting statistics:', error);
  }

  // Summary
  console.log('\n' + '━'.repeat(50));
  console.log('🎯 Test Complete\n');
}

// Run the test
testDatabaseConnection().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
