// Site data types
export interface SiteData {
    site: {
        title: string;
        version: string;
    };
    library: {
        catalogData: {
            [key: string]: CatalogItem;
        };
    };
    footer: {
        text: string;
        links: {
            href: string;
            text: string;
            target?: string;
        }[];
    };
}

export interface CatalogItem {
    type: string;
    src: string;
    title: string;
    id: string;

}

// Catalog data types
export interface CatalogData {
    header: CatalogHeader;
    catalog: {
        [key: string]: CatalogEntry;
    };
}

export interface CatalogHeader {
    title: string;
    image?: string;
    description: string;
    id: string;
}

export interface CatalogEntry {
    defaultContentPrefix: string;
    id: string;
    src: string;
    title: string;
    postdate: string;
    categories: string[];
    author: string;
    stream: string;
    template: string;
    srcVersion: string;
    teaserMedia?: TeaserMedia[];
    albumImage?: string;
    content: ContentItem[];
}

export interface TeaserMedia {
    src: string;
    title: string;
    type: string;
    order: number;
    tags: string[];
    origSrc: string;
    pubSrc: string;
    name?: string;
}

// Common content types
export interface ContentItem {
    [tagName: string]: ContentElement[];
}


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

export interface preType {
    class: string;
    content: Array<ContentElement>;
    "data_highlight-language": string;
    "data-language": string;
    spellcheck: boolean;
};

export interface ContentElement {
    text?: string;
    href?: string;
    class?: string;
    style?: string;
    spans?: SpanElement[];
    br?: boolean;
    li?: ContentElement[];
    td?: ContentElement[];
    tbody?: TableBodyElement[];
    width?: string;
    height?: string;
    src?: string;
    a?: ContentElement[];
    img?: ContentElement[];
    p?: ContentElement[];
    b?: ContentElement[];
    i?: ContentElement[];
    pre?: preType;
    ul?: ContentElement[];
}

export interface SpanElement {
    text: string;
    class?: string;
    style: string;
}

export interface TableBodyElement {
    tr: TableRowElement[];
}

export interface TableRowElement {
    th?: ContentElement[];
    td: ContentElement[];
}