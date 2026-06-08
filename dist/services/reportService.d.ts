/**
 * Report Service
 * Handles hourly status reports sent to the report channel
 */
import { Telegraf } from 'telegraf';
export declare class ReportService {
    private bot;
    private reportChannelId;
    private intervalId;
    constructor(bot: Telegraf);
    /**
     * Starts the hourly reporting service
     */
    start(reportChannelId: string): void;
    /**
     * Stops the hourly reporting service
     */
    stop(): void;
    /**
     * Sends a status report to the report channel
     */
    private sendReport;
    /**
     * Builds the formatted report message in HTML
     */
    private buildReportMessage;
    /**
     * Manually triggers a report (for testing)
     */
    triggerManualReport(): Promise<void>;
}
export default ReportService;
//# sourceMappingURL=reportService.d.ts.map