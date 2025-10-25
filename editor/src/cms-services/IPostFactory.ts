import {PostData, PostSubmitData,PostMedia} from "./IPostData";


export interface IPostFactory {
    getPost(): PostData;
    transform(data: PostSubmitData): PostData;
    getStageMedia(): any[];
    isAIImageGenerated(): boolean;
    setAIImageGenerated(): void;
    hasMedia(): boolean;
    addPublishedMedia(data: PostMedia, versionId: string): PostMedia;
    addToMediaStage(mediaData: PostMedia | null): void;

}