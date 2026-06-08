"use strict";
/**
 * Media Group Service
 * Handles Telegram albums (multiple photos/videos sent together)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MediaGroupService = void 0;
class MediaGroupService {
    constructor() {
        this.mediaGroups = new Map();
        this.GROUPING_TIMEOUT = 1000; // 1 second to collect all items
    }
    /**
     * Adds a media item to a group or creates a new group
     * Returns true if this is the last item (timeout completed)
     */
    addToGroup(mediaGroupId, message, callback) {
        // Extract media info
        let fileId = '';
        let mediaType = 'photo';
        if ('photo' in message) {
            const photos = message.photo;
            fileId = photos[photos.length - 1].file_id;
            mediaType = 'photo';
        }
        else if ('video' in message) {
            fileId = message.video.file_id;
            mediaType = 'video';
        }
        const item = {
            fileId,
            mediaType,
            caption: 'caption' in message ? message.caption : undefined,
            captionEntities: 'caption_entities' in message ? message.caption_entities : undefined,
            timestamp: Date.now()
        };
        // Get or create media group
        let group = this.mediaGroups.get(mediaGroupId);
        if (!group) {
            group = {
                items: [],
                mediaGroupId,
            };
            this.mediaGroups.set(mediaGroupId, group);
        }
        // Add item to group
        group.items.push(item);
        // Clear existing timeout
        if (group.timeout) {
            clearTimeout(group.timeout);
        }
        // Set new timeout to process group
        group.timeout = setTimeout(() => {
            const finalGroup = this.mediaGroups.get(mediaGroupId);
            if (finalGroup) {
                console.log(`📦 Media group ${mediaGroupId} complete with ${finalGroup.items.length} items`);
                callback(finalGroup.items);
                this.mediaGroups.delete(mediaGroupId);
            }
        }, this.GROUPING_TIMEOUT);
        console.log(`📸 Added item to media group ${mediaGroupId} (${group.items.length} items so far)`);
    }
    /**
     * Clears old media groups (cleanup)
     */
    cleanup() {
        const now = Date.now();
        const maxAge = 60000; // 60 seconds
        for (const [id, group] of this.mediaGroups.entries()) {
            const oldestItem = group.items[0];
            if (oldestItem && (now - oldestItem.timestamp > maxAge)) {
                console.log(`🧹 Cleaning up old media group: ${id}`);
                if (group.timeout) {
                    clearTimeout(group.timeout);
                }
                this.mediaGroups.delete(id);
            }
        }
    }
}
exports.MediaGroupService = MediaGroupService;
exports.default = new MediaGroupService();
//# sourceMappingURL=mediaGroupService.js.map