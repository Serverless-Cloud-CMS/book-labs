import React from "react";
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import {Link} from "react-router-dom";
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import {ContentElement, ContentItem, PostData, preType} from "../types";

/**
 * Main Blog Post
 */

interface FilterItem {
    match: RegExp;
    replace: string;
}

const filter: FilterItem[] = [
    {
        match: /&nbsp;/g,
        replace: " "
    },
    {
        match: /&#39;|&rsquo;/g,
        replace: "'"
    },
    {
        match: /&quot;|&rdquo;|&ldquo;/g,
        replace: "\""
    },
    {
        match: /&ndash;/g,
        replace: "-"
    },
    {
        match: /&gt;/g,
        replace: ">"
    },
    {
        match: /&lt;/g,
        replace: "<"
    },
    {
        match: /&amp;/g,
        replace: "&"
    },
    {
        match: /&copy;/g,
        replace: "©"
    },
    {
        match: /&reg;/g,
        replace: "®"
    },
    {
        match: /&trade;/g,
        replace: "™"
    }
];

let n = 0;

export interface ContentResult {
    isHeading: boolean;
    isSubHeading: boolean;
    isParagraph: boolean;
    isPre: boolean;
    isLink: boolean;
    isImage: boolean;
    isTable: boolean;
    hasBullets: boolean;
    content: React.ReactNode[];
}

interface ContentConverterFunctions {
    [key: string]: (
        treeContent: ContentItem,
        classes: any,
        blog: Blog | PostEntry,
        overrideTag?: string
    ) => React.ReactNode;
}

class Blog {
    private _data: PostData;
    title: string;
    author: string;
    time_read: string;
    accuracyScore: string;
    postDate: Date;
    formattedDate: string;
    media: any[];
    contentTree: ContentItem[];
    txtCount: number;
    contentIterator: () => Generator<ContentResult, void, unknown>;

    /**
     *
     * @param blog_data
     * @param classes
     */
    constructor(blog_data: PostData, classes: any) {
        this._data = blog_data;
        this.title = this._data.pageBody.title;
        this.author = this._data.pageHeader.author;
        this.time_read = this._data.pageHeader.estimatedReadTime || "";
        this.accuracyScore = this._data.pageHeader.accuracyScore || "";
        this.postDate = new Date(this._data.pageBody.postdate);
        this.formattedDate = `${this.postDate.getMonth() + 1}-${this.postDate.getDate()}-${this.postDate.getFullYear()}`;
        this.media = this._data.images || [];
        this.contentTree = this._data.pageBody.content;
        this.txtCount = 0;
        const cont = this.contentTree;
        const self = this;

        this.contentIterator = function* () {
            let h = 0;
            while (cont.length > h) {
                let treeContent = cont[h];
                h += 1;
                yield self.buildContentComponents(treeContent, classes);
            }
        }
    }

    /**
     * Check for media
     *
     * @returns {boolean}
     */
    hasMedia(): boolean {
        return this.media !== undefined && this.media !== null && this.media.length >= 1;
    }

    getPostDefaultImage(): React.ReactNode {
        if (this.hasMedia()) {
            const url = Blog.cleanURL(import.meta.env.VITE_APIURL || "", this.media[0].src);
            return <img alt={this.media[0].title} width={"100px"} src={url}/>;
        }
        return "";
    }

    getContentAsComponents(): React.ReactNode[] {
        let content_out: React.ReactNode[] = [];

        const iterator = this.contentIterator();
        for (let contentBlock of iterator) {
            content_out.push(contentBlock.content);
        }
        return content_out;
    }

    /**
     *
     * @param treeContent
     * @param classes
     * @returns {{isHeading: boolean, isSubHeading: boolean, isParagraph: boolean, isPre: boolean, isLink: boolean, isImage: boolean, isTable: boolean, hasBullets: boolean, content: Array}}
     */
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

        let html_converter = content_converter[tag];
        if (html_converter) {
            result.content.push(html_converter(treeContent, classes, this, tag));
        }

        return result;
    }

    /**
     * Helper method: Find text in content tree
     *
     * @param node
     * @param tag
     * @returns {string}
     */
    static findText(node: ContentElement[] | undefined, tag: string): string {
        let result = "";
        if (!(node instanceof Array)) return "";
        node.some(function (x: ContentElement) {
            if (Object.hasOwn(x, 'text') && tag === 'text') {
                result = x['text'] || '';
                return true;
            }
            if (Object.hasOwn(x, tag)) {
                result = Blog.findText(x[tag as keyof ContentElement] as ContentElement[], "text");
                return true;
            } else if (!Object.hasOwn(x, "text")) {
                const keys = Object.keys(x);
                if (keys.length > 0) {
                    let res_test = Blog.findText(x[keys[0] as keyof ContentElement] as ContentElement[], tag);
                    if (res_test !== "") {
                        result = res_test;
                        return true;
                    }
                }
            }
            return false;
        });

        return result;
    }

    static findAttr(node: ContentElement[], nodeAttr: string): string {
        let result = "";
        if (node instanceof Array) {
            node.some(function (x: ContentElement) {
                // Expected all Arrays have Objects in them, not other raw arrays
                if (Object.hasOwn(x, nodeAttr)) {
                    result = x[nodeAttr as keyof ContentElement] as string;
                    return true;
                }
                return false;
            });
        }

        return result;
    }

    static findKeyAttr(node: ContentElement[], nodeKey: string, nodeAttr: string): string {
        let result = "";
        if (node instanceof Array) {
            node.some(function (x: ContentElement) {
                // Expected all Arrays have Objects in them, not other raw arrays
                if (Object.hasOwn(x, nodeKey)) {
                    const keyElements = x[nodeKey as keyof ContentElement] as ContentElement[];
                    keyElements.some(g => {
                        if (Object.hasOwn(g, nodeAttr)) {
                            result = g[nodeAttr as keyof ContentElement] as string;
                            return true;
                        }
                        return false;
                    });
                    return result !== "";
                } else {
                    for (let c in x) {
                        let r = Blog.findKeyAndAttr(x[c as keyof ContentElement] as ContentElement[], nodeKey, nodeAttr);
                        if (r.trim() !== "") {
                            result = r;
                            return true;
                        }
                    }
                }
                return false;
            });
        }

        return result;
    }

    static findKeyAndAttr(node: ContentElement[] | undefined, nodeKey: string, nodeAttr: string): string {
        if (!node || !(node instanceof Array)) return "";
        let result = "";

        node.some(function (x: ContentElement) {
            // Expected all Arrays have Objects in them, not other raw arrays
            if (Object.hasOwn(x, nodeKey)) {
                const keyElements = x[nodeKey as keyof ContentElement] as ContentElement[];
                keyElements.some(g => {
                    if (Object.hasOwn(g, nodeAttr)) {
                        result = g[nodeAttr as keyof ContentElement] as string;
                        return true;
                    }
                    return false;
                });
                return result !== "";
            }
            return false;
        });

        return result;
    }

    static findKey(node: ContentElement[], tag: string): string {
        let result = "";
        if (!(node instanceof Array)) return "";
        node.some(function (x: ContentElement) {
            const keys = Object.keys(x);
            let tag_check = keys.length > 0 ? keys[0] : "";

            if (tag_check === "text" && Object.hasOwn(x, 'text') && tag === 'text') {
                result = x['text'] || '';
                return true;
            }
            if (tag_check === tag) {
                result = Blog.findText(x[tag as keyof ContentElement] as ContentElement[], "text");
                return true;
            } else if (tag_check !== "text") {
                let res_test = Blog.findText(x[tag_check as keyof ContentElement] as ContentElement[], tag);
                if (res_test !== "") {
                    result = res_test;
                    return true;
                }
            }
            return false;
        });

        return result;
    }

    countText(text: string): string {
        return text;
    }

    static replaceEscapedChars(text: string): string {
        return filter.reduce((r, x) => {
            return r.replace(x.match, x.replace);
        }, text);
    }

    static findAndCleanText(tagRoot: ContentElement[]): string {
        return Blog.replaceEscapedChars(Blog.findText(tagRoot, "text"));
    }

    static contentConverter(): ContentConverterFunctions {
        return content_converter;
    }

    static cleanURL(host: string, url: string): string {
        let cleanURL = url;
        if (url.startsWith("http")) {
            return url;
        }
        if (url.startsWith("/") && host.endsWith("/")) {
            cleanURL = host + url.substring(1);
        } else if (url.startsWith("/") || host.endsWith("/")) {
            cleanURL = host + url;
        } else {
            cleanURL = host + "/" + url;
        }
        return cleanURL;
    }
}

const content_converter: ContentConverterFunctions = {
    "ul": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry): React.ReactNode {
        const ulElements = treeContent['ul'];
        if (!ulElements) return null;

        const result = ulElements.filter((nd) => {
            return 'li' in nd;
        }).map((v) => {
            let y = v['li'];
            if (!y) return null;

            const out = y.map((x) => {
                if (Object.hasOwn(x, "text")) {
                    return blog.countText(Blog.replaceEscapedChars(x['text'] || ''));
                } else if (!Object.hasOwn(x, "p") && (
                    Object.hasOwn(x, "img") ||
                    Object.hasOwn(x, "a") ||
                    Object.hasOwn(x, "b") ||
                    Object.hasOwn(x, "i"))
                ) {
                    const contentItem: ContentItem = {
                        [Object.keys(x)[0]]: x[Object.keys(x)[0] as keyof ContentElement] as ContentElement[]
                    };
                    return blog.buildContentComponents(contentItem, classes).content;
                }
                return null;
            });

            return <ListItem sx={{display: 'list-item'}} key={'lim-' + ++n}>
                <ListItemText disableTypography={true} key={'lit-' + ++n} primary={out}/>
            </ListItem>;
        });

        return <List sx={{listStyleType: 'disc', marginLeft: 2, padding: 0, marginBottom: 0, fontSize: 14}}
                     key={'list-' + ++n}>{result}</List>;
    },

    "ol": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry): React.ReactNode {
        const olElements = treeContent['ol'];
        if (!olElements) return null;

        const result = olElements.filter((nd) => {
            return Object.hasOwn(nd, 'li');
        }).map((v, x) => {
            const liElements = v['li'];
            if (!liElements) return null;

            return <ListItem sx={{display: 'list-item'}} key={'lim-' + ++n}>
                <ListItemText key={'lit-' + ++n}
                              primary={++x + ". " + blog.countText(Blog.findAndCleanText(liElements))}/>
            </ListItem>;
        });

        return <List sx={{listStyleType: 'disc', marginLeft: 2}} key={'list-' + ++n}>{result}</List>;
    },

    "table": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry): React.ReactNode {
        const tableElements = treeContent['table'];
        if (!tableElements) return null;

        let table = tableElements.map((y) => {
            const tbodyElements = y['tbody'];
            if (!tbodyElements) return null;

            let body = tbodyElements.map((row) => {
                const trElements = row['tr'];
                if (!trElements) return null;

                let r = trElements.map((col) => {
                    if (Object.hasOwn(col, "th")) {
                        const thElements = col['th'];
                        if (!thElements) return null;

                        let content = Blog.findText(thElements, "text");
                        return <TableCell sx={{padding: .5}} key={'cell-' + ++n}>{content}</TableCell>;
                    }

                    const tdElements = col['td'];
                    if (!tdElements) return null;

                    let html = tdElements.map((nested_col) => {
                        if (Object.hasOwn(nested_col, "text")) {
                            return Blog.replaceEscapedChars(nested_col['text'] || '');
                        } else if (
                            Object.hasOwn(nested_col, "img") ||
                            Object.hasOwn(nested_col, "b") ||
                            Object.hasOwn(nested_col, "i") ||
                            Object.hasOwn(nested_col, "a") ||
                            Object.hasOwn(nested_col, "p") ||
                            Object.hasOwn(nested_col, "ul")
                        ) {
                            const contentItem: ContentItem = {
                                [Object.keys(nested_col)[0]]: nested_col[Object.keys(nested_col)[0] as keyof ContentElement] as ContentElement[]
                            };
                            return blog.buildContentComponents(contentItem, classes).content;
                        }
                        return "";
                    });

                    return <TableCell sx={{padding: .5}} key={'cell-' + ++n}>{html}</TableCell>;
                });
                return <TableRow key={'row-' + ++n}>{r}</TableRow>;
            });
            return body;
        });

        return <Table key={'tbody-' + ++n}><TableBody key={'tbody-' + ++n}>{table}</TableBody></Table>;
    },

    "img": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry): React.ReactNode {
        const imgElements = treeContent['img'];
        if (!imgElements || imgElements.length === 0) return null;

        let img = imgElements[0];
        let src = img["src"] as string || '';

        if (src.indexOf("data/") >= 0) {
            src = Blog.cleanURL(import.meta.env.VITE_CONTENT_URL || "", Blog.findAttr(imgElements, "src"));
        } else if (src.indexOf("id::") >= 0) {
            let imgFind = src.split("::").pop() || '';
            let imageLib = (blog as any).media || [];
            let match = imageLib.filter((c: any) => {
                return c.title === imgFind;
            });
            if (match && match.length > 0) {
                src = Blog.cleanURL(import.meta.env.VITE_CONTENT_URL || "", match[0].src);
            }
        }

        let width = "100%";
        let height = "100%";
        if (Object.hasOwn(img, "width")) width = img["width"] as string;
        if (Object.hasOwn(img, "height")) height = img["height"] as string;

        return <img key={`img-${++n}`} src={src} height={height} width={width} alt={"for blog"}/>;
    },

    "p": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry): React.ReactNode {
        const pElements = treeContent['p'];
        if (!pElements) return null;

        const result = pElements.map((x) => {
            if (Object.hasOwn(x, "text")) {
                return blog.countText(Blog.replaceEscapedChars(x['text'] || ''));
            } else if (!Object.hasOwn(x, "p") && (
                Object.hasOwn(x, "img") ||
                Object.hasOwn(x, "a") ||
                Object.hasOwn(x, "b") ||
                Object.hasOwn(x, "pre") ||
                Object.hasOwn(x, "i"))
            ) {
                const contentItem: ContentItem = {
                    [Object.keys(x)[0]]: x[Object.keys(x)[0] as keyof ContentElement] as ContentElement[]
                };
                return blog.buildContentComponents(contentItem, classes).content;
            }
            return "";
        });

        return <Typography variant={'body2'} sx={{mb: 2}} key={'p-' + ++n}>{result}</Typography>;
    },

    "a": function (treeContent: ContentItem): React.ReactNode {
        const aElements = treeContent['a'];
        if (!aElements) return null;

        return <a key={`a-${++n}`} href={Blog.findAttr(aElements, 'href')}>{Blog.findAndCleanText(aElements)}</a>;
    },

    "h1": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry, override?: string): React.ReactNode {
        if (!override) return null;
        const hElements = treeContent[override];
        if (!hElements) return null;

        let text = Blog.findAndCleanText(hElements);
        if (text.trim() !== (blog as any).title) {
            return <h2 key={'h4-' + ++n}>{blog.countText(text)}</h2>;
        }
        return [];
    },

    "h2": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry, override?: string): React.ReactNode {
        if (!override) return null;
        const hElements = treeContent[override];
        if (!hElements) return null;

        return <h3 key={'h5-' + ++n}>{blog.countText(Blog.findAndCleanText(hElements))}</h3>;
    },

    "h3": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry, override?: string): React.ReactNode {
        if (!override) return null;
        const hElements = treeContent[override];
        if (!hElements) return null;

        return <h4 key={'h6-' + ++n}>{blog.countText(Blog.findAndCleanText(hElements))}</h4>;
    },

    "h4": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry, override?: string): React.ReactNode {
        if (!override) return null;
        const hElements = treeContent[override];
        if (!hElements) return null;

        return <h5 key={'h7-' + ++n}>{blog.countText(Blog.findAndCleanText(hElements))}</h5>;
    },

    "h5": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry, override?: string): React.ReactNode {
        if (!override) return null;
        const hElements = treeContent[override];
        if (!hElements) return null;

        return <h6 key={'sub1-' + ++n}>{blog.countText(Blog.findAndCleanText(hElements))}</h6>;
    },

    "h6": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry, override?: string): React.ReactNode {
        if (!override) return null;
        const hElements = treeContent[override];
        if (!hElements) return null;

        return <h6 key={'sub2-' + ++n}><small>{blog.countText(Blog.findAndCleanText(hElements))}</small></h6>;
    },

    "b": function (treeContent: ContentItem): React.ReactNode {
        const bElements = treeContent['b'];
        if (!bElements) return null;

        return <Typography key={'b-' + ++n}
                           variant={"body1"}><strong>{Blog.findAndCleanText(bElements)}</strong></Typography>;
    },

    "i": function (treeContent: ContentItem): React.ReactNode {
        const iElements = treeContent['i'];
        if (!iElements) return null;

        return <i key={'i-' + ++n}>{Blog.findAndCleanText(iElements)}</i>;
    },

    "pre": function (treeContent: any): React.ReactNode {
        const pre = treeContent['pre'][0] as preType;
        // console.log(preElements);
        // if (!preElements ) return null;
        //
        let content = pre.content;
        if (!content) return null;

        let result: React.ReactNode[] = [];
        for (let i = 0; i < content.length; i++) {
            // Check if content[i] is an object with 'spans' property
            if ("spans" in content[i]) {
                let spans = content[i]['spans'];
                if (!spans) continue;

                for (let j = 0; j < spans.length; j++) {
                    let span = spans[j];
                    let clazz = span.class || "";
                    let style = (span.style || "").replace(";", "");
                    let unescapedText = Blog.replaceEscapedChars(span.text || "");
                    // @ts-ignore
                    result.push(<span key={'b-' + ++n} className={clazz} style={{style}}>{unescapedText}</span>);
                }
            } else if (Object.hasOwn(content[i], 'br')) {
                result.push(<br key={'br-' + ++n}/>);
            } else {
                // Handle other cases if necessary
                console.warn("Unknown content type in pre:", content[i]);
            }
        }

        return <pre className={pre.class || ""} key={'pre-' + ++n}>{result}</pre>;
    },

    "text": function (treeContent: ContentItem, classes: any, blog: Blog | PostEntry): React.ReactNode {
        const textElement = treeContent['text'];
        if (!textElement) return null;

        let text = Blog.replaceEscapedChars(textElement[0]?.text || '');
        return <p key={'txt-' + ++n}>{blog.countText(text)}</p>;
    },

    "continue": function (treeContent: ContentItem, classes: any, post: Blog | PostEntry): React.ReactNode {
        const src = (post as any).src?.replace(".json", "").replace("data/", "");
        if (!src) return null;

        return <Typography key={'b-' + ++n} variant={"subtitle2"}>
            <Link to={`post/${src}`}>Continue Reading...</Link>
        </Typography>;
    }
};

export interface PostEntry {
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
    contentIterator: () => Generator<ContentResult, void, unknown>;
    getContentAsText: () => string[][];
    getContentAsComponents: (classes: any) => React.ReactNode[];
    countText: (text: string) => string;
    buildContentComponents: (treeContent: ContentItem, classes: any) => ContentResult;
}

export default Blog;