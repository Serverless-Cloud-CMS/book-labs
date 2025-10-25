

export type PostMedia = {
    title: string;
    description: string;
    type: string;
    order: number;
    tags: string[];
    origSrc?: string;
    pubSrc: string;
    src: string;
    alt: string;
    version?: string;
}


// Define image generation parameters interface
export interface ImageGenerationParams {
    prompt: string;
    negativePrompt?: string;
    size: string;
    format?: string;
    cfgScale?: number;
}

export interface MediaItem {
    type: MediaType;
    key: string;
    data: any;
    contentType: string;
}

export enum MediaType {
    images,
    songs,
    post
}

// Media of submitted post
export type Media = {
    key: string;
    description: string;
    type:string;
    order: number;
    tags: string[];
    alt: string;
    name: string;
};

export interface PostSubmitData {
    id: string;
    src: string;
    title: string;
    template?: string;
    category: string | string[];
    srcVersion: string;
    postInfo: {
        author: string;
        posted?: string;
    };
    published_data: any;
    content: {
        type?: string;
        body: string;
    };
    media?: Array<Media>;
    thumbnail?: {
        name: string;
        description: string;
        type: string;
        key: string;
    };
}

export interface PostData {
    key: string;
    id: string;
    pageHeader: {
        id: string;
        title: string;
        categories: string[];
        author: string;
        postTemplate: string;
        srcVersion: string;
        estimatedReadTime?: string;
        sentiment?: string;
        accuracyScore?: string;
        published_data?: any;
        src?: string;
    };
    pageBody: {
        title: string;
        postdate: string;
        content: any;
        summary?: string;
        meta?: any;
    };
    images: Array<PostMedia>;
}