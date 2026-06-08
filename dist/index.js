"use strict";
/**
 * Main Bot Entry Point
 * Listens to source channels and processes incoming messages
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const telegraf_1 = require("telegraf");
const dotenv_1 = __importDefault(require("dotenv"));
const messageHandler_1 = require("./bot/messageHandler");
const reportService_1 = __importDefault(require("./services/reportService"));
dotenv_1.default.config();
if (!process.env.BOT_TOKEN) {
    console.error('❌ BOT_TOKEN is required in .env file');
    process.exit(1);
}
const bot = new telegraf_1.Telegraf(process.env.BOT_TOKEN);
const messageHandler = new messageHandler_1.MessageHandler(bot);
// Initialize hourly report service
const reportService = new reportService_1.default(bot);
const reportChannelId = process.env.REPORT_CHANNEL_ID;
// Handle channel posts
bot.on('channel_post', (ctx) => messageHandler.handleChannelPost(ctx));
// Handle errors
bot.catch((err, ctx) => {
    console.error('Bot error:', err);
});
// Start bot
bot.launch()
    .then(() => {
    console.log('🤖 Telegram Content Aggregator Bot Started');
    console.log('📡 Listening for channel posts...');
    // Validate and start hourly reporting if configured
    if (reportChannelId && reportChannelId.trim() !== '' && reportChannelId !== '@your_report_channel') {
        try {
            reportService.start(reportChannelId);
            console.log(`📊 Hourly reports enabled for: ${reportChannelId}`);
        }
        catch (error) {
            console.error('❌ Error starting report service:', error);
            console.error('⚠️ [WARNING] Hourly reports disabled due to initialization error');
        }
    }
    else {
        console.log('⚠️ [WARNING] REPORT_CHANNEL_ID is not configured. Hourly reports are disabled.');
    }
})
    .catch((error) => {
    console.error('Failed to start bot:', error);
    process.exit(1);
});
// Graceful shutdown
process.once('SIGINT', () => {
    reportService.stop();
    bot.stop('SIGINT');
});
process.once('SIGTERM', () => {
    reportService.stop();
    bot.stop('SIGTERM');
});
//# sourceMappingURL=index.js.map