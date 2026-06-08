/**
 * Entity Processor - Handles Telegram message entities
 * Preserves formatting (bold, italic, spoilers, quotes) while removing unwanted links
 */
import { MessageEntity } from 'telegraf/types';
/**
 * Reconstructs HTML-formatted text from Telegram entities
 * Preserves: bold, italic, underline, strikethrough, spoilers, blockquotes, code
 * Removes: text_link (hyperlinks), url, mention, text_mention
 */
export declare function reconstructFormattedText(text: string, entities: MessageEntity[] | undefined): string;
/**
 * Cleans and formats text preserving Telegram entities
 * This is the new primary text cleaning function
 */
export declare function cleanAndFormatText(text: string, entities: MessageEntity[] | undefined): string;
/**
 * Formats proxies without numbers - just the hyperlink text repeated
 * Example: "پروکسی | پروکسی | پروکسی"
 */
export declare function formatProxiesSimple(proxies: string[], hyperlinkText: string): string;
/**
 * Builds final message with proper formatting
 * - Preserves original text formatting (bold, spoilers, quotes)
 * - Adds proxy links in clean format
 * - Adds signature with proper HTML escaping
 */
export declare function buildFormattedMessage(formattedText: string, proxies: string[], hyperlinkText: string, signatureText: string, signatureLink: string): string;
//# sourceMappingURL=entityProcessor.d.ts.map