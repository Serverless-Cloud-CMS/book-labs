import {CatalogData, PostData, SiteData} from "../types";

class DataService {
    getApiUrl(): string {
        return import.meta.env.VITE_APIURL || '';
    }

    getContentApiUrl(): string {
        return import.meta.env.VITE_CONTENT_URL || '';
    }

    async fetchHeaderLinks(): Promise<SiteData> {
        return new Promise<SiteData>((res, rej) => {
            let uri = this.cleanURL(this.getApiUrl(), '/data/catalog/site-data');
            this.fetch<SiteData>(uri).then((x) => {
                res(x);
            }).catch((r) => {
                rej(r);
            });
        });
    }

    async fetchContent(id: string): Promise<PostData> {
        return new Promise<PostData>((res, rej) => {
            let uri = this.cleanURL(this.getContentApiUrl(), id)
            this.fetch<PostData>(uri).then((x) => {
                res(x);
            }).catch((r) => {
                rej(r);
            });
        });
    }

    async fetchCatalog(key: string): Promise<CatalogData> {
        return new Promise<CatalogData>((res, rej) => {
            let uri = this.cleanURL(this.getApiUrl(), key);
            this.fetch<CatalogData>(uri).then((x) => {
                res(x);
            }).catch((r) => {
                rej(r);
            });
        });
    }

    fetch<T>(uri: string): Promise<T> {
        return fetch(uri)
            .then(res => {
                if (!res.ok) {
                    const error = new Error(`HTTP error: ${res.status}`);
                    console.error("Error" + error);
                    throw error;
                }
                return res.json() as Promise<T>;
            })
            .catch((error) => {
                console.error("Error" + error);
                throw error;
            });
    }

    cleanURL(host: string, url: string): string {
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

export default DataService;