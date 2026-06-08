import { Context, Telegraf } from 'telegraf';
import { Message } from 'telegraf/types';
import configService from '../services/configService';
import proxyService from '../services/proxyService';
import postService from '../services/postService';
import mediaGroupService from '../services/mediaGroupService';
import { extractProxyUrls, generateContentHash } from '../utils/proxyProcessor';
import { cleanAndFormatText, buildFormattedMessage } from '../utils/entityProcessor';

export class MessageHandler {
  constructor(private bot: Telegraf) {}

  /**
   * Forwards raw proxies to the dedicated proxy storage channel
   */
  private async forwardProxiesToStorageChannel(proxies: string[], storageChannelId: string): Promise<void> {
    if (!proxies || proxies.length === 0 || !storageChannelId) return;

    try {
      const proxyMessage = proxies.join('\n\n');
      
      await this.bot.telegram.sendMessage(
        storageChannelId,
        proxyMessage,
        {
          link_preview_options: { is_disabled: true }
        }
      );

      console.log(`✅ Forwarded ${proxies.length} proxies to storage channel: ${storageChannelId}`);
    } catch (error) {
      console.error('Error forwarding proxies to storage channel:', error);
    }
  }

  /**
   * Normalizes channel identifier for comparison
   */
  private normalizeChannelId(channelId: string | undefined | null): string {
    if (!channelId) return '';
    return channelId.toString().trim().replace(/^@/, '').toLowerCase();
  }

  /**
   * Checks if a channel matches the given identifier
   */
  private isChannelMatch(messageChannel: string, configChannel: string | undefined | null): boolean {
    if (!configChannel) return false;
    const normalizedMessage = this.normalizeChannelId(messageChannel);
    const normalizedConfig = this.normalizeChannelId(configChannel);
    return normalizedMessage === normalizedConfig && normalizedMessage !== '';
  }

  /**
   * Main handler for incoming channel posts
   */
  async handleChannelPost(ctx: Context): Promise<void> {
    try {
      const message = ctx.channelPost as Message.TextMessage | Message.PhotoMessage | Message.VideoMessage;
      
      if (!message) return;

      const config = await configService.getConfig();
      const sourceChannel = ('username' in message.chat && message.chat.username) 
        ? message.chat.username 
        : message.chat.id.toString();

      console.log(`📨 New message from channel: ${sourceChannel}`);

      // Check for media group
      const mediaGroupId = 'media_group_id' in message ? message.media_group_id : undefined;

      // Extract text content and entities
      let text = '';
      let entities: any[] = [];
      
      if ('text' in message) {
        text = message.text;
        entities = message.entities || [];
      } else if ('caption' in message) {
        text = message.caption || '';
        entities = message.caption_entities || [];
      }

      // Validate configuration
      if (!config.proxy_feeder_channel && !config.content_feeder_channel && (!config.source_channels || config.source_channels.length === 0)) {
        console.warn(`⚠️ No channels configured in dashboard.`);
        return;
      }

      // CHANNEL A: PROXY-ONLY INJECTION SOURCE
      if (config.proxy_feeder_channel && this.isChannelMatch(sourceChannel, config.proxy_feeder_channel)) {
        console.log(`🔗 CHANNEL A (Proxy Feeder): Processing proxy-only message`);
        await this.handleProxyFeederChannel(text, entities, config);
        return;
      }

      // CHANNEL B: HUMAN ADMIN CONTENT SOURCE
      if (config.content_feeder_channel && this.isChannelMatch(sourceChannel, config.content_feeder_channel)) {
        console.log(`🎬 CHANNEL B (Content Feeder): Processing content post`);
        
        // Handle media groups (albums)
        if (mediaGroupId && ('photo' in message || 'video' in message)) {
          console.log(`📦 Media group detected: ${mediaGroupId}`);
          
          mediaGroupService.addToGroup(mediaGroupId, message, async (items) => {
            await this.handleMediaGroupPost(items, text, entities, sourceChannel, config);
          });
          return;
        }
        
        // Handle single media or text post
        await this.handleContentFeederChannel(message, text, entities, sourceChannel, config);
        return;
      }

      // LEGACY: Old source_channels support
      const isLegacySource = config.source_channels?.some(channel => 
        this.isChannelMatch(sourceChannel, channel)
      );

      if (isLegacySource) {
        console.log(`📡 Legacy source channel: ${sourceChannel}`);
        
        // Handle media groups in legacy mode too
        if (mediaGroupId && ('photo' in message || 'video' in message)) {
          mediaGroupService.addToGroup(mediaGroupId, message, async (items) => {
            await this.handleMediaGroupPost(items, text, entities, sourceChannel, config);
          });
          return;
        }
        
        await this.handleContentFeederChannel(message, text, entities, sourceChannel, config);
        return;
      }

      console.log(`⏭️ Ignoring message from non-monitored channel: ${sourceChannel}`);
    } catch (error) {
      console.error('Error handling channel post:', error);
    }
  }

  /**
   * Handles messages from Channel A (Proxy-Only Injection Source)
   */
  private async handleProxyFeederChannel(
    text: string,
    entities: any[],
    config: any
  ): Promise<void> {
    const proxyUrls = extractProxyUrls(text);

    // Extract proxies from entities
    if (entities && entities.length > 0) {
      for (const entity of entities) {
        if (entity.type === 'text_link' && entity.url) {
          const url = entity.url;
          if (url.match(/^(vless|vmess|ss|trojan|mtproto):\/\//i) || 
              url.includes('t.me/proxy') || 
              url.startsWith('tg://proxy')) {
            proxyUrls.push(url);
          }
        }
      }
    }

    if (proxyUrls.length === 0) {
      console.log(`⚠️ CHANNEL A: No proxies found`);
      return;
    }

    console.log(`🔗 CHANNEL A: Found ${proxyUrls.length} proxies`);

    for (const proxyUrl of proxyUrls) {
      try {
        const success = await proxyService.addProxy(proxyUrl);
        if (success) {
          console.log(`✅ CHANNEL A: Proxy saved: ${proxyUrl.substring(0, 50)}...`);
        }
      } catch (error) {
        console.error(`❌ CHANNEL A: Error saving proxy:`, error);
      }
    }

    await this.forwardProxiesToStorageChannel(proxyUrls, config.proxy_storage_channel);
    console.log(`✅ CHANNEL A: Complete`);
  }

  /**
   * Handles media group (album) posts
   */
  private async handleMediaGroupPost(
    items: any[],
    text: string,
    entities: any[],
    sourceChannel: string,
    config: any
  ): Promise<void> {
    console.log(`📦 Processing media group with ${items.length} items`);

    // Use the first item's caption/entities (Telegram albums share caption)
    const firstItem = items[0];
    const captionText = firstItem.caption || text;
    const captionEntities = firstItem.captionEntities || entities;

    // Clean and format text while preserving entities
    const formattedText = cleanAndFormatText(captionText, captionEntities);

    if (!formattedText || formattedText.length < 10) {
      console.log(`⚠️ Text too short after cleaning: ${formattedText.length} chars`);
      return;
    }

    // Generate hash from all file IDs
    const allFileIds = items.map(item => item.fileId).join(':');
    const contentHash = generateContentHash(formattedText, allFileIds);

    // Check if already processed
    if (await postService.isPostProcessed(contentHash)) {
      console.log(`⏭️ Duplicate media group, skipping`);
      return;
    }

    const requiredProxies = config.proxy_count;
    const proxies = await proxyService.dequeueProxies(requiredProxies);

    if (proxies.length < requiredProxies) {
      console.log(`⏳ Not enough proxies, queueing media group`);
      // Store as JSON for media group
      await postService.queuePost({
        source_channel: sourceChannel,
        message_id: 0, // Media group doesn't have single message_id
        media_type: 'photo', // Will be determined from items
        media_file_id: JSON.stringify(items), // Store all items as JSON
        cleaned_text: formattedText,
        content_hash: contentHash,
        required_proxies: requiredProxies
      });
      return;
    }

    // Send media group
    await this.sendMediaGroupPost(items, formattedText, proxies, config);
    await postService.markPostProcessed(contentHash, sourceChannel, 0);
  }

  /**
   * Handles single content post from Channel B
   */
  private async handleContentFeederChannel(
    message: Message.TextMessage | Message.PhotoMessage | Message.VideoMessage,
    text: string,
    entities: any[],
    sourceChannel: string,
    config: any
  ): Promise<void> {
    // Clean and format text while preserving entities
    const formattedText = cleanAndFormatText(text, entities);

    if (!formattedText || formattedText.length < 10) {
      console.log(`⚠️ Text too short: ${formattedText.length} chars`);
      return;
    }

    // Handle media posts
    if ('photo' in message || 'video' in message) {
      await this.handleMediaPost(message, formattedText, sourceChannel, config);
    }
    // Handle text-only posts
    else if ('text' in message) {
      await this.handleTextPost(formattedText, sourceChannel, config, message.message_id);
    }
  }

  /**
   * Handles single media post
   */
  private async handleMediaPost(
    message: Message.PhotoMessage | Message.VideoMessage,
    formattedText: string,
    sourceChannel: string,
    config: any
  ): Promise<void> {
    let mediaFileId = '';
    let mediaType: 'photo' | 'video' = 'photo';

    if ('photo' in message) {
      const photos = message.photo;
      mediaFileId = photos[photos.length - 1].file_id;
      mediaType = 'photo';
    } else if ('video' in message) {
      mediaFileId = message.video.file_id;
      mediaType = 'video';
    }

    const contentHash = generateContentHash(formattedText, mediaFileId);

    if (await postService.isPostProcessed(contentHash)) {
      console.log(`⏭️ Duplicate post, skipping`);
      return;
    }

    const requiredProxies = config.proxy_count;
    const proxies = await proxyService.dequeueProxies(requiredProxies);

    if (proxies.length < requiredProxies) {
      console.log(`⏳ Queueing post (need ${requiredProxies}, have ${proxies.length})`);
      await postService.queuePost({
        source_channel: sourceChannel,
        message_id: message.message_id,
        media_type: mediaType,
        media_file_id: mediaFileId,
        cleaned_text: formattedText,
        content_hash: contentHash,
        required_proxies: requiredProxies
      });
      return;
    }

    await this.sendSingleMediaPost(mediaType, mediaFileId, formattedText, proxies, config);
    await postService.markPostProcessed(contentHash, sourceChannel, message.message_id);
  }

  /**
   * Handles text-only post
   */
  private async handleTextPost(
    formattedText: string,
    sourceChannel: string,
    config: any,
    messageId: number
  ): Promise<void> {
    const contentHash = generateContentHash(formattedText);

    if (await postService.isPostProcessed(contentHash)) {
      console.log(`⏭️ Duplicate text post, skipping`);
      return;
    }

    const requiredProxies = config.proxy_count;
    const proxies = await proxyService.dequeueProxies(requiredProxies);

    if (proxies.length < requiredProxies) {
      console.log(`⏳ Queueing text post`);
      await postService.queuePost({
        source_channel: sourceChannel,
        message_id: messageId,
        media_type: 'text',
        cleaned_text: formattedText,
        content_hash: contentHash,
        required_proxies: requiredProxies
      });
      return;
    }

    await this.sendTextPost(formattedText, proxies, config);
    await postService.markPostProcessed(contentHash, sourceChannel, messageId);
  }

  /**
   * Sends media group (album) to target channel
   */
  private async sendMediaGroupPost(
    items: any[],
    formattedText: string,
    proxies: string[],
    config: any
  ): Promise<void> {
    const finalMessage = buildFormattedMessage(
      formattedText,
      proxies,
      config.hyperlink_text || 'پروکسی',
      config.signature_text || '',
      config.signature_link || ''
    );

    // Build media group array
    const mediaGroup = items.map((item, index) => {
      const media: any = {
        type: item.mediaType,
        media: item.fileId,
      };

      // Add caption to first item only
      if (index === 0) {
        media.caption = finalMessage;
        media.parse_mode = 'HTML';
      }

      return media;
    });

    try {
      await this.bot.telegram.sendMediaGroup(
        config.target_channel_id,
        mediaGroup
      );

      console.log(`✅ Sent media group with ${items.length} items`);
    } catch (error) {
      console.error(`❌ Error sending media group:`, error);
      throw error;
    }
  }

  /**
   * Sends single media post to target channel
   */
  private async sendSingleMediaPost(
    mediaType: 'photo' | 'video',
    fileId: string,
    formattedText: string,
    proxies: string[],
    config: any
  ): Promise<void> {
    const finalMessage = buildFormattedMessage(
      formattedText,
      proxies,
      config.hyperlink_text || 'پروکسی',
      config.signature_text || '',
      config.signature_link || ''
    );

    const sendOptions = {
      caption: finalMessage,
      parse_mode: 'HTML' as const,
      link_preview_options: { is_disabled: true }
    };

    try {
      if (mediaType === 'photo') {
        await this.bot.telegram.sendPhoto(
          config.target_channel_id,
          fileId,
          sendOptions
        );
      } else {
        await this.bot.telegram.sendVideo(
          config.target_channel_id,
          fileId,
          sendOptions
        );
      }

      console.log(`✅ Sent ${mediaType} post`);
    } catch (error) {
      console.error(`❌ Error sending ${mediaType}:`, error);
      throw error;
    }
  }

  /**
   * Sends text post to target channel
   */
  private async sendTextPost(
    formattedText: string,
    proxies: string[],
    config: any
  ): Promise<void> {
    const finalMessage = buildFormattedMessage(
      formattedText,
      proxies,
      config.hyperlink_text || 'پروکسی',
      config.signature_text || '',
      config.signature_link || ''
    );

    try {
      await this.bot.telegram.sendMessage(
        config.target_channel_id,
        finalMessage,
        {
          parse_mode: 'HTML' as const,
          link_preview_options: { is_disabled: true }
        }
      );

      console.log(`✅ Sent text post`);
    } catch (error) {
      console.error(`❌ Error sending text:`, error);
      throw error;
    }
  }
}
