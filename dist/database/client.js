"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.supabase = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
    console.error('❌ Missing Supabase credentials in environment variables');
    throw new Error('Missing Supabase credentials in environment variables');
}
console.log('🔌 Initializing Supabase connection...');
console.log(`📍 Supabase URL: ${process.env.SUPABASE_URL}`);
console.log(`🔑 Supabase Key: ${process.env.SUPABASE_KEY?.substring(0, 20)}...`);
exports.supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
// Test database connection
async function testConnection() {
    try {
        console.log('🧪 Testing Supabase connection...');
        const { data, error } = await exports.supabase
            .from('dashboard_config')
            .select('id')
            .limit(1);
        if (error) {
            console.error('❌ Supabase connection test FAILED:', error);
            console.error('❌ Error code:', error.code);
            console.error('❌ Error message:', error.message);
        }
        else {
            console.log('✅ Supabase connection test PASSED');
            console.log(`📊 Dashboard config accessible: ${data ? 'Yes' : 'No'}`);
        }
    }
    catch (error) {
        console.error('❌ Critical error testing Supabase connection:', error);
    }
}
// Run connection test after a short delay to allow initialization
setTimeout(testConnection, 1000);
exports.default = exports.supabase;
//# sourceMappingURL=client.js.map