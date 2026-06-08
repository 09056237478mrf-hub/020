"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProxyService = void 0;
const client_1 = __importDefault(require("../database/client"));
const proxyProcessor_1 = require("../utils/proxyProcessor");
class ProxyService {
    /**
     * Adds a new proxy to the pool if it's unique
     */
    async addProxy(proxyUrl) {
        try {
            console.log(`🔍 Processing proxy: ${proxyUrl.substring(0, 50)}...`);
            const { normalized: fingerprint, type } = (0, proxyProcessor_1.normalizeProxyUrl)(proxyUrl);
            const proxyType = (0, proxyProcessor_1.getProxyType)(proxyUrl);
            console.log(`🔑 Generated fingerprint: ${fingerprint.substring(0, 20)}... | Type: ${proxyType}`);
            // Check if proxy already exists
            console.log(`🔎 Checking for existing proxy in database...`);
            const { data: existing, error: checkError } = await client_1.default
                .from('proxies_pool')
                .select('id')
                .eq('fingerprint', fingerprint)
                .single();
            if (checkError && checkError.code !== 'PGRST116') {
                // PGRST116 means "no rows found", which is expected for new proxies
                console.error('❌ Error checking existing proxy:', checkError);
                console.error('❌ Check error code:', checkError.code);
                console.error('❌ Check error message:', checkError.message);
                console.error('❌ Check error details:', checkError.details);
                throw checkError;
            }
            if (existing) {
                console.log(`⚠️ Proxy already exists (duplicate): ${proxyUrl.substring(0, 50)}...`);
                return false;
            }
            // Insert new proxy - using exact database column names
            console.log(`💾 Inserting new proxy into database...`);
            const { data: insertedData, error: insertError } = await client_1.default
                .from('proxies_pool')
                .insert({
                proxy_url: proxyUrl,
                type: proxyType,
                fingerprint: fingerprint,
                is_used: false
            })
                .select();
            if (insertError) {
                console.error('❌ Database insert error:', insertError);
                console.error('❌ Insert error code:', insertError.code);
                console.error('❌ Insert error message:', insertError.message);
                console.error('❌ Insert error details:', insertError.details);
                console.error('❌ Insert error hint:', insertError.hint);
                throw insertError;
            }
            if (!insertedData || insertedData.length === 0) {
                console.error('❌ Insert succeeded but no data returned');
                throw new Error('Database insert returned no data');
            }
            console.log(`✅ Successfully added new ${proxyType} proxy to pool (ID: ${insertedData[0]?.id})`);
            return true;
        }
        catch (error) {
            console.error('❌ CRITICAL Error in addProxy:', error);
            if (error instanceof Error) {
                console.error('❌ Error name:', error.name);
                console.error('❌ Error message:', error.message);
                console.error('❌ Error stack:', error.stack);
            }
            // Re-throw to ensure errors are never silently swallowed
            throw error;
        }
    }
    /**
     * Gets N unused proxies and marks them as used
     */
    async dequeueProxies(count) {
        try {
            console.log(`🔄 Attempting to dequeue ${count} proxies...`);
            // Fetch unused proxies - using is_used column
            const { data: proxies, error: fetchError } = await client_1.default
                .from('proxies_pool')
                .select('*')
                .eq('is_used', false)
                .order('created_at', { ascending: true })
                .limit(count);
            if (fetchError) {
                console.error('❌ Error fetching proxies:', fetchError);
                console.error('❌ Fetch error code:', fetchError.code);
                console.error('❌ Fetch error message:', fetchError.message);
                console.error('❌ Fetch error details:', fetchError.details);
                throw fetchError;
            }
            if (!proxies || proxies.length === 0) {
                console.log(`⚠️ No unused proxies available in pool`);
                return [];
            }
            if (proxies.length < count) {
                console.log(`⚠️ Not enough proxies. Requested: ${count}, Available: ${proxies.length}`);
                // Return empty array if we don't have enough proxies
                return [];
            }
            console.log(`✅ Found ${proxies.length} unused proxies`);
            // Mark proxies as used - using is_used column
            const proxyIds = proxies.map((p) => p.id);
            const { error: updateError } = await client_1.default
                .from('proxies_pool')
                .update({
                is_used: true,
                used_at: new Date().toISOString()
            })
                .in('id', proxyIds);
            if (updateError) {
                console.error('❌ Error marking proxies as used:', updateError);
                console.error('❌ Update error code:', updateError.code);
                console.error('❌ Update error message:', updateError.message);
                console.error('❌ Update error details:', updateError.details);
                throw updateError;
            }
            console.log(`✅ Successfully marked ${proxies.length} proxies as used`);
            return proxies.map((p) => p.proxy_url);
        }
        catch (error) {
            console.error('❌ CRITICAL Error in dequeueProxies:', error);
            if (error instanceof Error) {
                console.error('❌ Error name:', error.name);
                console.error('❌ Error message:', error.message);
                console.error('❌ Error stack:', error.stack);
            }
            // Return empty array on error to prevent crashes
            return [];
        }
    }
    /**
     * Gets count of available unused proxies
     */
    async getAvailableProxyCount() {
        try {
            const { count, error } = await client_1.default
                .from('proxies_pool')
                .select('*', { count: 'exact', head: true })
                .eq('is_used', false);
            if (error) {
                console.error('❌ Error counting proxies:', error);
                console.error('❌ Count error code:', error.code);
                console.error('❌ Count error message:', error.message);
                console.error('❌ Count error details:', error.details);
                throw error;
            }
            return count || 0;
        }
        catch (error) {
            console.error('❌ CRITICAL Error in getAvailableProxyCount:', error);
            return 0;
        }
    }
    /**
     * Resets all proxies to unused state (admin function)
     */
    async resetAllProxies() {
        try {
            console.log('🔄 Resetting all proxies to unused state...');
            const { error } = await client_1.default
                .from('proxies_pool')
                .update({ is_used: false, used_at: null })
                .eq('is_used', true);
            if (error) {
                console.error('❌ Error resetting proxies:', error);
                console.error('❌ Reset error code:', error.code);
                console.error('❌ Reset error message:', error.message);
                console.error('❌ Reset error details:', error.details);
                throw error;
            }
            console.log('✅ All proxies reset to unused state');
        }
        catch (error) {
            console.error('❌ CRITICAL Error in resetAllProxies:', error);
            throw error;
        }
    }
    /**
     * Gets proxy pool statistics
     */
    async getStats() {
        try {
            const { count: total, error: totalError } = await client_1.default
                .from('proxies_pool')
                .select('*', { count: 'exact', head: true });
            if (totalError) {
                console.error('❌ Error counting total proxies:', totalError);
                throw totalError;
            }
            const { count: used, error: usedError } = await client_1.default
                .from('proxies_pool')
                .select('*', { count: 'exact', head: true })
                .eq('is_used', true);
            if (usedError) {
                console.error('❌ Error counting used proxies:', usedError);
                throw usedError;
            }
            const stats = {
                total: total || 0,
                used: used || 0,
                available: (total || 0) - (used || 0)
            };
            console.log(`📊 Proxy stats - Total: ${stats.total}, Used: ${stats.used}, Available: ${stats.available}`);
            return stats;
        }
        catch (error) {
            console.error('❌ CRITICAL Error in getStats:', error);
            // Return zeros on error to prevent crashes
            return {
                total: 0,
                used: 0,
                available: 0
            };
        }
    }
}
exports.ProxyService = ProxyService;
exports.default = new ProxyService();
//# sourceMappingURL=proxyService.js.map