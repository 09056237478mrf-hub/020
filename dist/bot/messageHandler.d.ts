import { Context, Telegraf } from 'telegraf';
export declare class MessageHandler {
    private bot;
    constructor(bot: Telegraf);
    /**
     * Forwards raw proxies to the dedicated proxy storage channel
     */
    private forwardProxiesToStorageChannel;
    /**
     * Normalizes channel identifier for comparison
     */
    private normalizeChannelId;
    /**
     * Checks if a channel matches the given identifier
     */
    private isChannelMatch;
    /**
     * Main handler for incoming channel posts
     */
    handleChannelPost(ctx: Context): Promise<void>;
    /**
     * Handles messages from Channel A (Proxy-Only Injection Source)
     */
    private handleProxyFeederChannel;
    /**
     * Handles media group (album) posts
     */
    private handleMediaGroupPost;
    /**
     * Handles single content post from Channel B
     */
    private handleContentFeederChannel;
    /**
     * Handles single media post
     */
    private handleMediaPost;
    /**
     * Handles text-only post
     */
    private handleTextPost;
    /**
     * Sends media group (album) to target channel
     */
    private sendMediaGroupPost;
    /**
     * Sends single media post to target channel
     */
    private sendSingleMediaPost;
    /**
     * Sends text post to target channel
     */
    private sendTextPost;
}
//# sourceMappingURL=messageHandler.d.ts.map