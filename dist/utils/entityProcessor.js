"use strict";
/**
 * Entity Processor - Handles Telegram message entities
 * Preserves formatting (bold, italic, spoilers, quotes) while removing unwanted links
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconstructFormattedText = reconstructFormattedText;
exports.cleanAndFormatText = cleanAndFormatText;
exports.formatProxiesSimple = formatProxiesSimple;
exports.buildFormattedMessage = buildFormattedMessage;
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
 * Reconstructs HTML-formatted text from Telegram entities
 * Preserves: bold, italic, underline, strikethrough, spoilers, blockquotes, code
 * Removes: text_link (hyperlinks), url, mention, text_mention
 */
function reconstructFormattedText(text, entities) {
    if (!text)
        return '';
    if (!entities || entities.length === 0)
        return text;
    // Sort entities by offset (in reverse for proper reconstruction)
    const sortedEntities = [...entities].sort((a, b) => b.offset - a.offset);
    let result = text;
    for (const entity of sortedEntities) {
        const start = entity.offset;
        const end = entity.offset + entity.length;
        const entityText = text.substring(start, end);
        let replacement = '';
        switch (entity.type) {
            // Preserve formatting entities
            case 'bold':
                replacement = `<b>${entityText}</b>`;
                break;
            case 'italic':
                replacement = `<i>${entityText}</i>`;
                break;
            case 'underline':
                replacement = `<u>${entityText}</u>`;
                break;
            case 'strikethrough':
                replacement = `<s>${entityText}</s>`;
                break;
            case 'spoiler':
                replacement = `<tg-spoiler>${entityText}</tg-spoiler>`;
                break;
            case 'blockquote':
                replacement = `<blockquote>${entityText}</blockquote>`;
                break;
            case 'code':
                replacement = `<code>${entityText}</code>`;
                break;
            case 'pre':
                const language = 'language' in entity ? entity.language : '';
                replacement = language
                    ? `<pre><code class="language-${language}">${entityText}</code></pre>`
                    : `<pre>${entityText}</pre>`;
                break;
            // Remove link entities (text_link, url, mention)
            case 'text_link':
            case 'url':
                // Check if it's a proxy link, if so remove it entirely
                if ('url' in entity && entity.url) {
                    const url = entity.url;
                    if (url.match(/^(vless|vmess|ss|trojan|mtproto):\/\//i) ||
                        url.includes('t.me/proxy') ||
                        url.includes('telegram.me/') ||
                        url.startsWith('tg://proxy')) {
                        replacement = ''; // Remove proxy links
                        break;
                    }
                }
                // For non-proxy URLs, also remove them
                replacement = '';
                break;
            case 'mention':
            case 'text_mention':
                replacement = ''; // Remove mentions
                break;
            // For other entity types, keep the text as-is
            default:
                replacement = entityText;
                break;
        }
        // Replace the entity text with formatted version
        result = result.substring(0, start) + replacement + result.substring(end);
    }
    return result;
}
/**
 * Cleans and formats text preserving Telegram entities
 * This is the new primary text cleaning function
 */
function cleanAndFormatText(text, entities) {
    if (!text)
        return '';
    // First, reconstruct formatted text with entities
    let cleaned = reconstructFormattedText(text, entities);
    // Remove unwanted Persian/English keywords
    cleaned = cleaned
        .replace(/پروکسی\s*\d*/gi, '')
        .replace(/CONNECT\s*\d*/gi, '')
        .replace(/کانکت\s*\d*/gi, '')
        .replace(/اتصال\s*\d*/gi, '')
        .replace(/عضویت در کانال/gi, '')
        .replace(/برای عضویت/gi, '')
        .replace(/Join our channel/gi, '')
        .replace(/Join Channel/gi, '');
    // Remove @username mentions (that aren't already removed by entities)
    cleaned = cleaned.replace(/@[a-zA-Z0-9_آ-ی]+/g, '');
    // Remove t.me links (that aren't already removed by entities)
    cleaned = cleaned.replace(/https?:\/\/(t\.me|telegram\.me)\/[^\s]*/gi, '');
    // Remove separator lines
    cleaned = cleaned.replace(/[_\-═—]{4,}/g, '');
    // Remove multiple pipe separators
    cleaned = cleaned.replace(/[|｜]\s*[|｜]+/g, '');
    // Normalize excessive newlines (keep max 2)
    cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
    // Normalize spaces
    cleaned = cleaned.replace(/\s+/g, ' ');
    // Remove empty HTML tags that might have been created
    cleaned = cleaned
        .replace(/<b>\s*<\/b>/g, '')
        .replace(/<i>\s*<\/i>/g, '')
        .replace(/<u>\s*<\/u>/g, '')
        .replace(/<s>\s*<\/s>/g, '')
        .replace(/<tg-spoiler>\s*<\/tg-spoiler>/g, '')
        .replace(/<blockquote>\s*<\/blockquote>/g, '')
        .replace(/<code>\s*<\/code>/g, '');
    return cleaned.trim();
}
/**
 * Formats proxies without numbers - just the hyperlink text repeated
 * Example: "پروکسی | پروکسی | پروکسی"
 */
function formatProxiesSimple(proxies, hyperlinkText) {
    if (!proxies || proxies.length === 0)
        return '';
    const proxyLinks = proxies.map((proxy) => {
        return `<a href="${proxy}">${hyperlinkText}</a>`;
    });
    return proxyLinks.join(' | ');
}
/**
 * Builds final message with proper formatting
 * - Preserves original text formatting (bold, spoilers, quotes)
 * - Adds proxy links in clean format
 * - Adds signature with proper HTML escaping
 */
function buildFormattedMessage(formattedText, proxies, hyperlinkText, signatureText, signatureLink) {
    let message = formattedText;
    // Add proxy links (no separators, clean format)
    if (proxies.length > 0) {
        message += '\n\n';
        message += formatProxiesSimple(proxies, hyperlinkText);
    }
    // Add signature with proper HTML escaping to prevent parsing errors
    if (signatureText && signatureLink) {
        // Escape signature text to handle special characters like & safely
        const safeSignatureText = escapeHtml(signatureText);
        // Escape link text but not the href URL itself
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
//# sourceMappingURL=entityProcessor.js.map