/**
 * Media Group Service
 * Handles Telegram albums (multiple photos/videos sent together)
 */
import { Message } from 'telegraf/types';
interface MediaGroupItem {
    fileId: string;
    mediaType: 'photo' | 'video';
    caption?: string;
    captionEntities?: any[];
    timestamp: number;
}
export declare class MediaGroupService {
    private mediaGroups;
    private readonly GROUPING_TIMEOUT;
    /**
     * Adds a media item to a group or creates a new group
     * Returns true if this is the last item (timeout completed)
     */
    addToGroup(mediaGroupId: string, message: Message.PhotoMessage | Message.VideoMessage, callback: (items: MediaGroupItem[]) => void): void;
    /**
     * Clears old media groups (cleanup)
     */
    cleanup(): void;
}
declare const _default: MediaGroupService;
export default _default;
//# sourceMappingURL=mediaGroupService.d.ts.map