import {PostData, PostSubmitData} from "./IPostData";
import CatalogEntry from "./CatalogEntry.js";
import {IPostFactory} from "./IPostFactory";

export interface Catalog {
    catalog: Record<string,CatalogItem>
}

export interface CatalogItem {
    "defaultContentPrefix": string,
    "id": string,
    "src": string
    "title": string,
    "postdate":string,
    "categories": string[],
    "author": string,
    "template": string,
    "srcVersion": string,
    "teaserMedia": any[],
    "albumImage": string,
    "content": any[]
}

export interface ICMSDelegate {
    getPost(postKey: string): Promise<PostSubmitData>;
    getPublishedObject(postKey: string): Promise<PostData>;
    getPrefix(): string;
    getMediaPrefix(): string;
    getMediaConfig(): any;
    getCatalogPrefix(): string;
    versionMedia(postFactory: IPostFactory): Promise<void>;
    publishPost(key: string, post: any): Promise<any>;
    generateAISummary(prompt: string): Promise<string>;
    catalogContent(post: PostData, catalogEntry: CatalogEntry): Promise<string>;
    catalogMedia(pubSrc: string, src: string): Promise<void>;
    getSiteMenu(): any;
    getCatalog(category: string): Promise<{ catalog: Record<string, any> }>;
    addSiteCategory(category: string): Promise<void>;
    removeCatalogedContent(postSrc: string): Promise<void>;
    removeCatalogItem(postSrc: string): Promise<void>;
    removeCatalogedMedia(src: string): Promise<void>;
    addCatalogItem(catalogEntry: CatalogEntry, category: string): Promise<void>;
}