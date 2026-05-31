import axios from "axios";
import logger from './Logger.js';

export default class CMSClient {
    private apiUrl: string;
    private contentApi: string;

    constructor(catalog_url: string, content_url: string | null = null) {
        this.apiUrl = catalog_url;
        this.contentApi = content_url || catalog_url;
    }

    getSiteMenu(): Promise<any> {
        const uri = `${this.apiUrl}data/catalog/site-data`;
        return new Promise((res, rej) => {
            this.fetch(uri).then((x) => {
                res(x);
            }).catch((r) => {
                rej(r);
            });
        });
    }

    getCatalog(category_key: string): Promise<any> {
        const uri = this.cleanURL(this.apiUrl, category_key);

        return new Promise((res, rej) => {
            this.fetch(uri).then((x) => {
                res(x);
            }).catch((r) => {
                rej(r);
            });
        });
    }

    getContentPost(post_key: string): Promise<any> {
        const uri = this.cleanURL(this.contentApi, post_key);
        return new Promise((res, rej) => {
            this.fetch(uri).then((x) => {
                res(x);
            }).catch((r) => {
                rej(r);
            });
        });
    }

    private fetch(uri: string): Promise<any> {
        return new Promise((resolve, reject) => {
            axios.get(uri)
                .then(res => res.data)
                .then(
                    (result) => {
                        resolve(result);
                    },
                    (error) => {
                        logger.debug("Error" + error);
                        reject(error);
                    }
                );
        });
    }

    private cleanURL(host: string, url: string): string {
        let cleanURL = url;
        if (url.startsWith("http")) {
            return url;
        }
        if (url.startsWith("/") && host.endsWith("/")) {
            cleanURL = host + url.substring(1);
        } else if (url.startsWith("/") && !host.endsWith("/")) {
            cleanURL = host + url;
        } else if (!url.startsWith("/") && host.endsWith("/")) {
            cleanURL = host + url;
        } else {
            cleanURL = host + "/" + url;
        }
        return cleanURL;
    }
}