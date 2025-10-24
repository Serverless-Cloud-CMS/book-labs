import ContentHelper from './ContentHelper';
import Blog, {ContentResult, PostEntry as PostEntryInterface} from './ContentHelper';
import {CatalogData, CatalogEntry, ContentItem} from '../types';
import React from 'react';

const MAX_TEASER = 1000;
const h = 3;

/**
 * Catalog Index Class
 */
class CatalogHelper {
    private _index: CatalogData;
    catalogList: { [key: string]: CatalogEntry };
    catalogImage: string;
    catalogTitle: string;
    catalogDescription: string;
    iteratorByNewest: () => Generator<PostEntry, void, unknown>;

    constructor(index: CatalogData) {
        this._index = index;

        this.catalogList = this._index.catalog||[];
        if (this._index.header) {
            this.catalogImage = Blog.cleanURL(import.meta.env.VITE_CONTENT_URL as string, (this._index.header.image || "/assets/west-thin.jpg"));
            this.catalogTitle = this._index.header.title;
            this.catalogDescription = this._index.header.description;
        } else {
            this.catalogImage = "/assets/west-thin.jpg";
            this.catalogTitle = "";
            this.catalogDescription = "";
        }

        this.iteratorByNewest = function* () {
            let n = 0;
            let valuesSorted = Object.values(this.catalogList).sort((a, b) => {
                // Sort by postdate descending: newer posts first
                return new Date(b.postdate).getTime() - new Date(a.postdate).getTime();
            });

            const catalog = Object.keys(this.catalogList);
            while (catalog.length > n) {
                yield EntryFactory(valuesSorted[n++]);
            }
        };
    }

    getCatalogImage(): string {
        return this.catalogImage;
    }

    getCatalogTitle(): string {
        return this.catalogTitle;
    }

    getCatalogID(): string {
        return this._index.header.id;
    }

    getCatalogDescription(): string {
        return this.catalogDescription;
    }
}

/**
 * Internal Factory
 *
 * @param item
 * @returns {PostEntry}
 * @constructor
 */
const EntryFactory = function (item: CatalogEntry): PostEntry {
    return new PostEntry(item);
}

/**
 * Internal Post Entry
 *
 */
class PostEntry implements PostEntryInterface {
    hasMedia: boolean;
    media: {
        src: string;
        name: string;
        tags: string[];
        type: string;
    };
    title: string;
    src: string;
    id: string;
    content: ContentItem[];
    txtCount: number;
    postDate: Date;
    categories: string[];
    postFormattedDate: string;
    contentIterator!: () => Generator<ContentResult, void, unknown>;

    /**
     * Build Post from JSON item
     *
     * @param item
     */
    constructor(item: CatalogEntry) {
        this.hasMedia = false;
        this.media = {
            src: '',
            name: '',
            tags: [],
            type: ''
        };

        if ("teaserMedia" in item && item.teaserMedia && item.teaserMedia.length > 0) {
            this.hasMedia = true;
            this.media.src = Blog.cleanURL((import.meta.env.VITE_APIURL || ""), item.teaserMedia[0].src);
            this.media.name = item.teaserMedia[0].title;
            this.media.tags = item.teaserMedia[0].tags;
            this.media.type = "image";
        }

        this.title = item.title;
        this.src = item.src;
        this.id = item.id;
        this.content = item.content;
        if (!(item.content instanceof Array)) {
            this.content = [{"p": [{"text": "No content available"}]}];
        }
        this.txtCount = 0;
        this.postDate = new Date(Number.parseInt(item.postdate));
        this.categories = item.categories;
        this.postFormattedDate = `${this.postDate.getMonth() + 1}-${this.postDate.getDate()}-${this.postDate.getFullYear()}`;
    }

    getContentAsText(): string[][] {
        return PostEntry.buildTextOnly(this.content);
    }

    getContentAsComponents(classes: any): React.ReactNode[] {
        const cont = this.content;
        const self = this;
        this.contentIterator = function* () {
            let h = 0;
            while (cont.length > h && self.txtCount < MAX_TEASER) {
                let treeContent = cont[h];
                h += 1;
                yield self.buildContentComponents(treeContent, classes);
            }
        };

        let content_out: React.ReactNode[] = [];

        const iterator = this.contentIterator();
        for (let contentBlock of iterator) {
            content_out.push(contentBlock.content);
        }
        if (this.txtCount >= MAX_TEASER) {
            let html_converter = ContentHelper.contentConverter();
            const continueContent: ContentItem = {"continue": [{text: "Continue Reading..."}]};
            if (html_converter["continue"]) {
                content_out.push(html_converter["continue"](continueContent, classes, this));
            }
        }

        return content_out;
    }

    countText(text: string): string {
        this.txtCount = this.txtCount + text.length;
        return text;
    }

    static buildTextOnly(treeContent: ContentItem[]): string[][] {
        return treeContent.map((x) => {
            const keys = Object.keys(x);
            return keys.map((y) => {
                return ContentHelper.findText(x[y as keyof ContentItem] as any, y);
            });
        });
    }

    buildContentComponents(treeContent: ContentItem, classes: any): ContentResult {
        let tag = Object.keys(treeContent).pop() || '';
        let result: ContentResult = {
            isHeading: 'h1' === tag,
            isSubHeading: 'h2' === tag || 'h3' === tag,
            isParagraph: 'p' === tag,
            isPre: 'pre' === tag,
            isLink: 'a' === tag,
            isImage: 'img' === tag,
            isTable: 'table' === tag,
            hasBullets: 'ul' === tag,
            content: []
        };
        let orig_tag = tag;
        if (tag.indexOf("h") >= 0) {
            let n = Number(tag.substr(1, 1)) + h;
            tag = "h" + (n < 7 ? n : 6);
        }

        let html_converter = ContentHelper.contentConverter();
        if (html_converter[tag]) {
            result.content.push(html_converter[tag](treeContent, classes, this, orig_tag));
        }

        return result;
    }
}

export default CatalogHelper;