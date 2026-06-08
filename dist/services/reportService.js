"use strict";
/**
 * Report Service
 * Handles hourly status reports sent to the report channel
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportService = void 0;
const proxyService_1 = __importDefault(require("./proxyService"));
const postService_1 = __importDefault(require("./postService"));
class ReportService {
    constructor(bot) {
        this.reportChannelId = null;
        this.intervalId = null;
        this.bot = bot;
    }
    /**
     * Starts the hourly reporting service
     */
    start(reportChannelId) {
        if (!reportChannelId || reportChannelId === '@your_report_channel' || reportChannelId.trim() === '') {
            console.log('⚠️ [WARNING] REPORT_CHANNEL_ID is not configured. Hourly reports are disabled.');
            return;
        }
        this.reportChannelId = reportChannelId;
        console.log(`📊 Hourly report service started for channel: ${reportChannelId}`);
        // Send initial report (wrapped in try/catch)
        this.sendReport().catch(error => {
            console.error('❌ Error sending initial report:', error);
        });
        // Set up hourly interval (3600000 ms = 1 hour)
        this.intervalId = setInterval(() => {
            // Wrap in try/catch to prevent crashes
            try {
                this.sendReport().catch(error => {
                    console.error('❌ Error in scheduled report:', error);
                });
            }
            catch (error) {
                console.error('❌ Critical error in report interval:', error);
                // Log but do not crash the process
            }
        }, 3600000); // Exactly 1 hour
    }
    /**
     * Stops the hourly reporting service
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            console.log('📊 Hourly report service stopped');
        }
    }
    /**
     * Sends a status report to the report channel
     */
    async sendReport() {
        if (!this.reportChannelId) {
            console.log('⚠️ No report channel configured, skipping report');
            return;
        }
        try {
            console.log('📊 Generating hourly status report...');
            // Gather statistics (wrap in try/catch)
            let proxyStats;
            let queueStats;
            try {
                proxyStats = await proxyService_1.default.getStats();
            }
            catch (error) {
                console.error('❌ Error fetching proxy stats:', error);
                proxyStats = { total: 0, used: 0, available: 0 };
            }
            try {
                queueStats = await postService_1.default.getQueueStats();
            }
            catch (error) {
                console.error('❌ Error fetching queue stats:', error);
                queueStats = { total: 0, oldestAge: null };
            }
            // Build HTML-formatted report message
            const reportMessage = this.buildReportMessage(proxyStats.available, queueStats.total, proxyStats.total);
            // Send to report channel (wrap Telegram API call in try/catch)
            try {
                await this.bot.telegram.sendMessage(this.reportChannelId, reportMessage, {
                    parse_mode: 'HTML',
                    link_preview_options: { is_disabled: true }
                });
                console.log(`✅ Hourly report sent to ${this.reportChannelId}`);
            }
            catch (telegramError) {
                console.error('❌ Telegram API error sending report:', telegramError);
                if (telegramError instanceof Error) {
                    console.error('❌ Telegram error message:', telegramError.message);
                }
                // Log error but do not throw - prevent crash
            }
        }
        catch (error) {
            console.error('❌ Critical error in sendReport:', error);
            if (error instanceof Error) {
                console.error('❌ Error name:', error.name);
                console.error('❌ Error message:', error.message);
                console.error('❌ Error stack:', error.stack);
            }
            // Do not re-throw - prevent process crash
        }
    }
    /**
     * Builds the formatted report message in HTML
     */
    buildReportMessage(availableProxies, queuedPosts, totalProxies) {
        const timestamp = new Date().toLocaleString('en-US', {
            timeZone: 'UTC',
            hour12: false,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        return `📊 <b>Hourly Bot Status Report</b>

<b>Timestamp:</b> ${timestamp} UTC

<b>Proxies in Database Queue:</b> ${availableProxies}
<b>Movie/Series Posts in Queue:</b> ${queuedPosts}
<b>Total Proxies Processed Overall:</b> ${totalProxies}

━━━━━━━━━━━━━━━━━━━━

Status: ✅ Operational`;
    }
    /**
     * Manually triggers a report (for testing)
     */
    async triggerManualReport() {
        console.log('📊 Manually triggering status report...');
        await this.sendReport();
    }
}
exports.ReportService = ReportService;
exports.default = ReportService;
//# sourceMappingURL=reportService.js.map