"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractProxyUrls = extractProxyUrls;
exports.getProxyType = getProxyType;
exports.normalizeProxyUrl = normalizeProxyUrl;
exports.cleanSourceText = cleanSourceText;
exports.generateContentHash = generateContentHash;
exports.formatProxiesAsHyperlinks = formatProxiesAsHyperlinks;
exports.buildFinalMessage = buildFinalMessage;
exports.buildFinalMessageProfessional = buildFinalMessageProfessional;
const crypto = __importStar(require("crypto"));
/**
 * Escapes HTML special characters to prevent Telegram parsing errors
 * Converts: & → &amp;, < → &lt;, > → &gt;
 */
function escapeHtml(text) {
    if (!text)
        return '';
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
/**
 * Extracts all proxy URLs from text using comprehensive regex patterns
 * Supports standard protocols and Telegram proxy links
 */
function extractProxyUrls(text) {
    if (!text)
        return [];
    const proxyPatterns = [
        // Standard proxy protocols
        /vless:\/\/[^\s]+/gi,
        /vmess:\/\/[^\s]+/gi,
        /ss:\/\/[^\s]+/gi,
        /trojan:\/\/[^\s]+/gi,
        /mtproto:\/\/[^\s]+/gi,
        // Telegram proxy links
        /https:\/\/t\.me\/proxy\?[^\s]+/gi,
        /tg:\/\/proxy\?[^\s]+/gi,
    ];
    const proxies = [];
    for (const pattern of proxyPatterns) {
        const matches = text.match(pattern);
        if (matches) {
            proxies.push(...matches);
        }
    }
    console.log(`🔍 Extracted ${proxies.length} proxy URLs using all patterns`);
    return proxies;
}
/**
 * Determines proxy type from URL
 */
function getProxyType(url) {
    const lower = url.toLowerCase();
    if (lower.startsWith('vless://'))
        return 'vless';
    if (lower.startsWith('vmess://'))
        return 'vmess';
    if (lower.startsWith('ss://'))
        return 'ss';
    if (lower.startsWith('mtproto://'))
        return 'mtproto';
    if (lower.startsWith('trojan://'))
        return 'trojan';
    if (lower.includes('t.me/proxy') || lower.startsWith('tg://proxy'))
        return 'telegram';
    return 'other';
}
/**
 * Extracts key components from a VLESS URL for fingerprinting
 * Returns: protocol + server + port + uuid (secret)
 */
function extractVlessComponents(url) {
    try {
        // Format: vless://uuid@server:port?params#remark
        const parts = url.replace(/^vless:\/\//i, '').split('#')[0]; // Remove protocol and remarks
        const [credentials, paramsStr] = parts.split('?');
        const [uuid, serverPort] = credentials.split('@');
        const [server, port] = serverPort.split(':');
        // Create fingerprint: protocol + server + port + uuid
        return `vless://${server.toLowerCase()}:${port}:${uuid}`;
    }
    catch (error) {
        console.warn('Error extracting VLESS components, using full URL');
        return url.split('#')[0].toLowerCase();
    }
}
/**
 * Extracts key components from a Trojan URL for fingerprinting
 * Returns: protocol + server + port + password (secret)
 */
function extractTrojanComponents(url) {
    try {
        // Format: trojan://password@server:port?params#remark
        const parts = url.replace(/^trojan:\/\//i, '').split('#')[0];
        const [credentials, paramsStr] = parts.split('?');
        const [password, serverPort] = credentials.split('@');
        const [server, port] = serverPort.split(':');
        return `trojan://${server.toLowerCase()}:${port}:${password}`;
    }
    catch (error) {
        console.warn('Error extracting Trojan components, using full URL');
        return url.split('#')[0].toLowerCase();
    }
}
/**
 * Extracts key components from a Shadowsocks URL for fingerprinting
 * Returns: protocol + server + port + method + password
 */
function extractShadowsocksComponents(url) {
    try {
        // Format: ss://base64(method:password)@server:port#remark
        const parts = url.replace(/^ss:\/\//i, '').split('#')[0];
        const [base64Part, serverPort] = parts.split('@');
        const [server, port] = serverPort.split(':');
        // Decode base64 to get method:password
        const decoded = Buffer.from(base64Part, 'base64').toString('utf-8');
        return `ss://${server.toLowerCase()}:${port}:${decoded}`;
    }
    catch (error) {
        console.warn('Error extracting SS components, using full URL');
        return url.split('#')[0].toLowerCase();
    }
}
/**
 * Normalizes VMESS URL by decoding, extracting key components, sorting keys, and re-encoding
 * Uses: protocol + server + port + uuid (id)
 */
function normalizeVmessUrl(url) {
    try {
        // Extract base64 part after vmess://
        const base64Part = url.replace(/^vmess:\/\//i, '');
        // Decode base64
        const decoded = Buffer.from(base64Part, 'base64').toString('utf-8');
        const config = JSON.parse(decoded);
        // Extract key components: server + port + id (uuid)
        const server = (config.add || '').toLowerCase();
        const port = config.port || '';
        const uuid = config.id || '';
        // Create fingerprint using key components only
        const fingerprint = `vmess://${server}:${port}:${uuid}`;
        console.log(`   VMESS fingerprint components: server=${server}, port=${port}, uuid=${uuid.substring(0, 8)}...`);
        return fingerprint;
    }
    catch (error) {
        console.error('Error normalizing VMESS URL:', error);
        // Fallback to simple normalization
        return url.split('#')[0].toLowerCase();
    }
}
/**
 * Normalizes standard proxy URLs using key components for fingerprinting
 * Handles Telegram proxy links and standard protocols (VLESS, Trojan, SS, etc.)
 * Uses: protocol + host/IP + port + secret for unique identification
 */
function normalizeStandardUrl(url) {
    const lowerUrl = url.toLowerCase();
    const type = getProxyType(url);
    // Check if this is a Telegram proxy link
    const isTelegramProxy = lowerUrl.includes('t.me/proxy') || lowerUrl.startsWith('tg://proxy');
    if (isTelegramProxy) {
        try {
            console.log(`🔄 Normalizing Telegram proxy: ${url.substring(0, 60)}...`);
            // Convert tg:// to https:// for proper URL parsing
            let parseableUrl = url;
            if (lowerUrl.startsWith('tg://proxy')) {
                parseableUrl = url.replace(/^tg:\/\/proxy/i, 'https://t.me/proxy');
                console.log(`   Converted tg:// to https:// format`);
            }
            // Parse URL to extract query parameters
            const urlObj = new URL(parseableUrl);
            // Extract key parameters: server, port, secret
            const server = urlObj.searchParams.get('server') || '';
            const port = urlObj.searchParams.get('port') || '';
            const secret = urlObj.searchParams.get('secret') || '';
            if (!server || !port) {
                console.warn(`   ⚠️ Missing server or port in Telegram proxy URL`);
                return url.split('#')[0].toLowerCase();
            }
            // Create fingerprint: protocol + server + port + secret
            const normalized = `telegram_proxy://${server.toLowerCase()}:${port}:${secret}`;
            console.log(`   ✅ Telegram fingerprint: server=${server}, port=${port}, secret=${secret.substring(0, 8)}...`);
            return normalized;
        }
        catch (error) {
            console.error(`   ❌ Error normalizing Telegram proxy URL:`, error);
            console.error(`   Original URL: ${url}`);
            // Fallback: just lowercase and remove fragment
            const fallback = url.split('#')[0].toLowerCase().trim();
            console.log(`   Using fallback normalization: ${fallback.substring(0, 60)}...`);
            return fallback;
        }
    }
    // For standard proxies, use component extraction based on type
    if (type === 'vless') {
        return extractVlessComponents(url);
    }
    else if (type === 'trojan') {
        return extractTrojanComponents(url);
    }
    else if (type === 'ss') {
        return extractShadowsocksComponents(url);
    }
    // For other types (mtproto, etc.), fallback to simple normalization
    // Remove everything after # (remarks/channel tags)
    const withoutRemarks = url.split('#')[0];
    // Lowercase for consistency and trim whitespace
    return withoutRemarks.toLowerCase().trim();
}
/**
 * Main normalization function that creates a unique fingerprint for each proxy
 */
function normalizeProxyUrl(url) {
    try {
        const type = getProxyType(url);
        console.log(`🔑 Normalizing proxy - Type: ${type}, URL: ${url.substring(0, 60)}...`);
        let normalized;
        if (type === 'vmess') {
            normalized = normalizeVmessUrl(url);
        }
        else {
            normalized = normalizeStandardUrl(url);
        }
        // Validate that we have a non-empty normalized string
        if (!normalized || normalized.trim().length === 0) {
            throw new Error('Normalization resulted in empty string');
        }
        // Create SHA256 hash of normalized URL for consistent fingerprinting
        const fingerprint = crypto
            .createHash('sha256')
            .update(normalized)
            .digest('hex');
        console.log(`   Fingerprint: ${fingerprint.substring(0, 20)}...`);
        return {
            normalized: fingerprint,
            type
        };
    }
    catch (error) {
        console.error('❌ CRITICAL Error in normalizeProxyUrl:', error);
        console.error('   Original URL:', url);
        // Re-throw to allow caller to handle
        throw new Error(`Failed to normalize proxy URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}
/**
 * Cleans text by removing unwanted hyperlinks, promotional content, and source channel tags
 * This function handles both plain text patterns and Telegram entity-based hyperlinks
 */
function cleanSourceText(text, entities) {
    if (!text)
        return '';
    let cleaned = text;
    // STEP 1: Remove entity-based hyperlinks (text_link entities)
    // Process entities in reverse order to maintain correct character positions
    if (entities && entities.length > 0) {
        const entitiesToRemove = entities
            .filter((entity) => {
            // Remove text_link entities (hyperlinked words)
            if (entity.type === 'text_link') {
                const url = entity.url?.toLowerCase() || '';
                // Keep only if it's NOT a proxy or promotional link
                return url.includes('proxy') ||
                    url.includes('t.me/') ||
                    url.includes('telegram.me/') ||
                    url.includes('join') ||
                    url.includes('channel');
            }
            // Also remove url and mention entities
            return entity.type === 'url' || entity.type === 'mention' || entity.type === 'text_mention';
        })
            .sort((a, b) => b.offset - a.offset); // Reverse order for safe removal
        // Remove the text for unwanted entities
        for (const entity of entitiesToRemove) {
            const start = entity.offset;
            const end = entity.offset + entity.length;
            cleaned = cleaned.substring(0, start) + cleaned.substring(end);
        }
    }
    // STEP 2: Remove unwanted Persian/English keywords and phrases
    const unwantedPatterns = [
        // Common proxy/connection keywords
        /پروکسی\s*\d*/gi, // "پروکسی" with optional numbers
        /CONNECT\s*\d*/gi, // "CONNECT" with optional numbers
        /کانکت\s*\d*/gi, // Persian "کانکت"
        /اتصال\s*\d*/gi, // Persian "اتصال" (connection)
        // Channel promotional phrases
        /عضویت در کانال/gi, // "Join channel" in Persian
        /Join our channel/gi,
        /Join Channel/gi,
        /برای عضویت/gi, // "For membership"
        // Source channel mentions and links
        /@[a-zA-Z0-9_آ-ی]+/g, // @username mentions (English & Persian)
        /https?:\/\/(t\.me|telegram\.me)\/[^\s]*/gi, // Telegram links
        // Empty proxy placeholders
        /\[.*?\]\(vless:\/\/[^\)]+\)/gi, // [text](vless://...)
        /\[.*?\]\(vmess:\/\/[^\)]+\)/gi, // [text](vmess://...)
        /\[.*?\]\(ss:\/\/[^\)]+\)/gi, // [text](ss://...)
        /\[.*?\]\(trojan:\/\/[^\)]+\)/gi, // [text](trojan://...)
        /\[.*?\]\(https:\/\/t\.me\/proxy[^\)]+\)/gi, // [text](https://t.me/proxy...)
    ];
    for (const pattern of unwantedPatterns) {
        cleaned = cleaned.replace(pattern, '');
    }
    // STEP 3: Remove separator lines and excessive punctuation
    cleaned = cleaned
        .replace(/[_\-═]{4,}/g, '') // Remove separator lines (_____ or -----)
        .replace(/[|｜]\s*[|｜]+/g, '') // Remove multiple pipe separators
        .replace(/\n{3,}/g, '\n\n') // Remove excessive newlines (keep max 2)
        .replace(/\s+/g, ' ') // Normalize spaces
        .trim();
    // STEP 4: Clean up any remaining empty brackets or parentheses
    cleaned = cleaned
        .replace(/\[\s*\]/g, '') // Empty brackets []
        .replace(/\(\s*\)/g, '') // Empty parentheses ()
        .replace(/\{\s*\}/g, '') // Empty braces {}
        .trim();
    return cleaned;
}
/**
 * Generates content hash for duplicate detection
 */
function generateContentHash(content, mediaFileId) {
    const hashInput = mediaFileId ? `${content}:${mediaFileId}` : content;
    return crypto
        .createHash('sha256')
        .update(hashInput)
        .digest('hex');
}
/**
 * Formats proxies as hyperlinks using HTML tags for Telegram
 * Uses HTML format: <a href="url">text</a>
 */
function formatProxiesAsHyperlinks(proxies, hyperlinkText) {
    if (!proxies || proxies.length === 0)
        return '';
    const formattedLinks = proxies.map((proxy, index) => {
        return `<a href="${proxy}">${hyperlinkText} ${index + 1}</a>`;
    });
    return '\n\n' + formattedLinks.join('\n');
}
/**
 * Builds the complete message with cleaned text, proxies, and signature
 * Uses HTML format for links with proper escaping
 */
function buildFinalMessage(cleanedText, proxies, hyperlinkText, signatureText, signatureLink) {
    let message = cleanedText;
    // Add formatted proxy links
    if (proxies.length > 0) {
        message += formatProxiesAsHyperlinks(proxies, hyperlinkText);
    }
    // Add signature with link (HTML format, proper escaping)
    if (signatureText && signatureLink) {
        const safeSignatureText = escapeHtml(signatureText);
        const safeLinkText = escapeHtml(signatureLink);
        message += `\n\n${safeSignatureText}\n<a href="${signatureLink}">${safeLinkText}</a>`;
    }
    else if (signatureText) {
        const safeSignatureText = escapeHtml(signatureText);
        message += `\n\n${safeSignatureText}`;
    }
    else if (signatureLink) {
        const safeLinkText = escapeHtml(signatureLink);
        message += `\n\n<a href="${signatureLink}">${safeLinkText}</a>`;
    }
    return message;
}
/**
 * Builds professional formatted message with beautiful proxy grid layout
 * Output format matches professional movie channels
 * Includes final cleanup pass to ensure pristine output
 * Uses HTML format for all links to avoid Markdown parsing issues
 */
function buildFinalMessageProfessional(cleanedText, proxies, hyperlinkText, signatureText, signatureLink) {
    // Final cleanup pass on the text before building message
    let finalText = cleanedText
        // Remove any remaining unwanted patterns
        .replace(/پروکسی\s*\d*/gi, '')
        .replace(/CONNECT\s*\d*/gi, '')
        .replace(/کانکت\s*\d*/gi, '')
        .replace(/اتصال\s*\d*/gi, '')
        // Remove separator artifacts
        .replace(/[_\-═]{4,}/g, '')
        .replace(/[|｜]\s*[|｜]+/g, '')
        // Clean up spacing
        .replace(/\n{3,}/g, '\n\n')
        .replace(/\s+/g, ' ')
        .trim();
    let message = finalText;
    // Add beautiful proxy grid (3 per row with separator)
    if (proxies.length > 0) {
        message += '\n\n';
        message += '━━━━━━━━━━━━━━━━━━━━\n\n';
        // Create grid layout using HTML format: <a href="url">text</a>
        const proxyLinks = proxies.map((proxy, index) => {
            return `<a href="${proxy}">${hyperlinkText} ${index + 1}</a>`;
        });
        // Group proxies in rows of 3 with separator
        const rowSize = 3;
        for (let i = 0; i < proxyLinks.length; i += rowSize) {
            const row = proxyLinks.slice(i, i + rowSize);
            message += row.join(' | ') + '\n';
        }
        message += '\n━━━━━━━━━━━━━━━━━━━━';
    }
    // Add signature with link at the bottom (HTML format, proper escaping)
    if (signatureText && signatureLink) {
        const safeSignatureText = escapeHtml(signatureText);
        const safeLinkText = escapeHtml(signatureLink);
        message += `\n\n${safeSignatureText}\n<a href="${signatureLink}">${safeLinkText}</a>`;
    }
    else if (signatureText) {
        const safeSignatureText = escapeHtml(signatureText);
        message += `\n\n${safeSignatureText}`;
    }
    else if (signatureLink) {
        const safeLinkText = escapeHtml(signatureLink);
        message += `\n\n<a href="${signatureLink}">${safeLinkText}</a>`;
    }
    return message;
}
//# sourceMappingURL=proxyProcessor.js.map