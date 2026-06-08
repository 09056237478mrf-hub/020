import { ProxyFingerprint } from '../types';
/**
 * Extracts all proxy URLs from text using comprehensive regex patterns
 * Supports standard protocols and Telegram proxy links
 */
export declare function extractProxyUrls(text: string): string[];
/**
 * Determines proxy type from URL
 */
export declare function getProxyType(url: string): 'vless' | 'vmess' | 'ss' | 'mtproto' | 'trojan' | 'telegram' | 'other';
/**
 * Main normalization function that creates a unique fingerprint for each proxy
 */
export declare function normalizeProxyUrl(url: string): ProxyFingerprint;
/**
 * Cleans text by removing unwanted hyperlinks, promotional content, and source channel tags
 * This function handles both plain text patterns and Telegram entity-based hyperlinks
 */
export declare function cleanSourceText(text: string, entities?: any[]): string;
/**
 * Generates content hash for duplicate detection
 */
export declare function generateContentHash(content: string, mediaFileId?: string): string;
/**
 * Formats proxies as hyperlinks using HTML tags for Telegram
 * Uses HTML format: <a href="url">text</a>
 */
export declare function formatProxiesAsHyperlinks(proxies: string[], hyperlinkText: string): string;
/**
 * Builds the complete message with cleaned text, proxies, and signature
 * Uses HTML format for links with proper escaping
 */
export declare function buildFinalMessage(cleanedText: string, proxies: string[], hyperlinkText: string, signatureText: string, signatureLink: string): string;
/**
 * Builds professional formatted message with beautiful proxy grid layout
 * Output format matches professional movie channels
 * Includes final cleanup pass to ensure pristine output
 * Uses HTML format for all links to avoid Markdown parsing issues
 */
export declare function buildFinalMessageProfessional(cleanedText: string, proxies: string[], hyperlinkText: string, signatureText: string, signatureLink: string): string;
//# sourceMappingURL=proxyProcessor.d.ts.map