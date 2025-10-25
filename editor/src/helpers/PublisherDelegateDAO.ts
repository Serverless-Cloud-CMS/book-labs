import { SiteMenu } from './../cms-services/SiteMenu';
import type { ICMSDelegate } from './../cms-services/ICMSDelegate';
import {Media, PostData, PostMedia} from "../cms-services/IPostData";
import CatalogEntry from "../cms-services/CatalogEntry";
import {EndPoint, endpoints} from "../editor_endpoints";
import {IPostFactory} from "../cms-services/IPostFactory";
import {ICMSCrudService} from "./ICMSCrudService";

/**
 * PublisherDelegateDAO handles publishing and cataloging posts and media.
 * It provides methods to get, publish, and manage posts and media in a data source,
 * and includes helpers for AI summaries and catalog operations.
 * This class is designed to work with a data access object (DAO) that interacts with a data source.
 */
class PublisherDelegateDAO implements ICMSDelegate {
    private dao: ICMSCrudService;
    private config: any;
    private endpoint_config: any;
    private svc?: any;

    /**
     * Construct a PublisherDelegateDAO.
     * @param dao - Data access object for storage operations.
     * @param config - Global configuration.
     * @param endpoint_config - Endpoint-specific configuration.
     */
    constructor(dao: ICMSCrudService , config: any = null, endpoint_config: any = null) {
        this.dao = dao;
        this.config = config || {};
        this.endpoint_config = endpoint_config || {};
    }

    /**
     * Get a post from the data source and parse it as JSON.
     */
    async getPost(key: string): Promise<any> {
        console.log('Hold 6');
        const result = await this.dao.read(this.endpoint_config.Bucket, key);
        console.log('Hold 7');
        return result;
    }

    /**
     * Remove a catalog item from the data source.
     * Not implemented.
     */
    async removeCatalogItem(_key: string): Promise<void> {
        console.log('Not Implemented');

    }

    /**
     * Get the media configuration for the publisher.
     */
    getMediaConfig(): Record<string, any> {
        return this.config.MediaConfig;
    }

    // Implement missing methods from ICMSDelegate
    async addCatalogItem(catalogEntry: CatalogEntry, category: string): Promise<void> {

    }

    getSiteMenu(): any {
        return this.dao.getSiteMenu(this.endpoint_config);
    }

    async getCatalog(category: string): Promise<{ catalog: Record<string, any> }> {

        return { catalog: {} };
    }

    async addSiteCategory(category: string): Promise<void>{

    }

    async removeCatalogedContent(postSrc: string): Promise<void> {

    }
    async removeCatalogedMedia(src: string): Promise<void>{

    }
    /**
     * Get the media prefix for the publisher.
     */
    getMediaPrefix(): string {
        return this.config.MediaPrefix;
    }

    /**
     * Get the prefix for the endpoint configuration.
     */
    getPrefix(): string {
        return this.endpoint_config.Prefix;
    }

    /**
     * Get the catalog prefix for the endpoint configuration.
     */
    getCatalogPrefix(): string {
        return this.endpoint_config.CatalogEndPoints.CatalogPrefix;
    }

    /**
     * Publish a post to the data source.
     */
    async publishPost(key: string, post: any): Promise<any> {
        return await this.dao.create(this.endpoint_config.Bucket, key, post );
    }

    /**
     * Get a published object from the data source as JSON.
     */
    async getPublishedObject(object: string): Promise<PostData> {
        try {
            return await this.getJSONObject(object, this.endpoint_config.Bucket) as PostData;
        } catch (e) {
            console.error(`Error Getting Publish Object ${object}`, e);
            throw e;
        }
    }

    /**
     * Remove a post from the data source.
     * Not implemented.
     */
    removePost(_key: string): void {
        console.log('Not Implemented');
    }

    /**
     * Generate an AI summary for a given prompt.
     */
    async generateAISummary(prompt: string): Promise<string> {
        //const summary = await this.dao.invokeModel(prompt, 'amazon.nova-micro-v1:0');
        return "Dummy Summary";
    }

    /**
     * Copy media from the Editor to the Catalog bucket.
     */
    async catalogMedia(src: string, targ: string): Promise<void> {
        await this.dao.copyObject(
            this.endpoint_config.Bucket,
            src,
            this.endpoint_config.CatalogEndPoints.Bucket,
            targ
        );
    }

    async versionMedia(postFactory: IPostFactory): Promise<void> {
        const versionLookup = postFactory.getStageMedia().map(async (rec) => {
            const meta = await this.dao.versions(rec.pubSrc, this.endpoint_config.Bucket);
            for (const x of meta.data.Versions) {
                if (x.IsLatest) {
                    rec.version = x.VersionId;
                    return rec;
                }
            }
        });
        const versionList = await Promise.all(versionLookup);
        const copyOps = versionList.map((mediaVersioned) => {
            const data = postFactory.addPublishedMedia(mediaVersioned, mediaVersioned!.version);
            console.log(`Copying ${mediaVersioned} to ${data.src} to ${this.endpoint_config.Bucket}`);
            //This is set up this way since Editor in the Static to static does not really have a Publish bucket
            return this.dao.copyObject(this.endpoint_config.Bucket,data.pubSrc, this.endpoint_config.Bucket,data.src);
        });

        await Promise.all(copyOps);

    }

    /**
     * Copy post content to the catalog and update catalog entries for each category.
     * @returns Catalog entry URL.
     */
    async catalogContent(post: PostData, catalogEntry: any): Promise<string> {
        let srcBucket = this.endpoint_config.Bucket;
        console.log('Catalog Content for Post: ', post.key);
        console.log('Catalog Content for Entry: ', catalogEntry);
        if (this.endpoint_config.Type === 'release') {
            // Iterate over EndPoints and find the PublishFrom
            for (const ep of this.config.EndPoints as any[]) {
                if (ep.Name === this.endpoint_config.PublishFrom) {
                    console.log(`Using Source: ${ep.Bucket} for Cataloging`);
                    srcBucket = ep.Bucket;
                    break;
                }
            }
        }
        console.log('Catalog Content for Source: ', srcBucket);
        await this.dao.copyObject(
            srcBucket,
            post.key,
            this.endpoint_config.CatalogEndPoints.Bucket,
            catalogEntry.src
        );
        for (const catx of post.pageHeader.categories as string[]) {
            console.log(`Saving ${catalogEntry}`);
            await this.updatePostToCatalog(catalogEntry, catx);
        }

        return `/#/post/${catalogEntry.src.replace('.json', '').replace(/\//g, '%2F')}`;
    }

    /**
     * Update the post catalog entry for a given category.
     */
    async updatePostToCatalog(catalog: any, category: string): Promise<void> {
        let type = 'page';
        if (category === 'home' || category === 'general') {
            category = 'general';
            type = 'home';
        }

        const catalogSrc = await this.getSrcOrAddToSite(
            category,
            type,
            this.endpoint_config.CatalogEndPoints.Bucket,
            this.endpoint_config.CatalogEndPoints.Bucket
        );
        const data = await this.getJSONObject(
            catalogSrc.src,
            this.endpoint_config.CatalogEndPoints.Bucket
        );

        console.log('Catalog Data: ', data);

        if (!("catalog" in data)) {
            data.catalog = {};
        }

        data.catalog[catalog.id] = catalog;
        await this.saveJsonObject(
            data,
            this.endpoint_config.CatalogEndPoints.Bucket,
            catalogSrc.src
        );
    }

    /**
     * Get and parse a JSON object from the specified bucket.
     */
    async getJSONObject(object: string, bucket: string): Promise<Record<string, any>> {
        try {
            // await this.dao.describe(object, bucket);
            const res = await this.dao.read( bucket, object);
            //const resp = await res.data.Body.transformToString();
            return res; //JSON.parse(resp);
        } catch (e: any) {
            if (e?.name === 'NotFound') {
                return {};
            }
            throw e;
        }
    }

    /**
     * Save a JSON object to the specified bucket and key.
     */
    async saveJsonObject(jsonObj: any, bucket: string, key: string): Promise<void> {
        await this.dao.create(bucket, key, jsonObj);
    }

    /**
     * Get the catalog source for a category, or add it to the site if it does not exist.
     */
    async getSrcOrAddToSite(
        category: string,
        type: string,
        catalogBucket: string,
        siteBucket: string
    ): Promise<any> {
        let sitemenu: any = null;
        let initSite = false;
        sitemenu = await this.getJSONObject(
            this.endpoint_config.CatalogEndPoints.SiteLayoutKey,
            siteBucket
        );
        if (sitemenu == null || sitemenu.length === 0) {
            initSite = true;
        }

        sitemenu = new SiteMenu(sitemenu);
        console.log(`Checking Site ${JSON.stringify(sitemenu.getSite())}`);

        if (sitemenu.categoryExists(category)) {
            return sitemenu.getSite().library.catalogData[category];
        } else {
            console.log('starting site');
            const site = sitemenu.getSite();
            site.library.catalogData[category] = {
                type: initSite ? 'home' : type,
                src:
                    this.endpoint_config.CatalogEndPoints.CatalogPrefix +
                    '/' +
                    category.replace(' ', '-') +
                    '.json',
                title: category.toUpperCase(),
            };

            const def_site = { catalog: {} } as any;
            const siteKey = this.endpoint_config.CatalogEndPoints.SiteLayoutKey;

            const catalogKey = site.library.catalogData[category].src;

            await this.saveJsonObject(def_site, catalogBucket, catalogKey);
            await this.saveJsonObject(site, siteBucket, siteKey);
            return site.library.catalogData[category];
        }
    }

    /**
     * Copy media referenced in a post from the Editor to the Publish bucket.
     */
    async publishMedia(post: any): Promise<void> {
        const key_str_check = post.content.body.replace(this.config.MediaProxy || '', '');
        const keysToCheck: string[] = [];
        if (Object.prototype.hasOwnProperty.call(post, 'media')) {
            post.media = post.media.filter((copySrc: any) => {
                if (key_str_check.indexOf(copySrc.key) >= 0 && keysToCheck.indexOf(copySrc.key) < 0) {
                    keysToCheck.push(copySrc.key);
                    return true;
                }
                return false;
            });

            // Add publish_key for each media item
            post.media.forEach((copySrc: any) => {
                copySrc.publish_key = this.config.Prefix + copySrc.key.split('/').reverse()[0];
            });

            // Prefer svc if present for backward-compat, otherwise use dao
            const svc: any = (this as any).svc || this.dao;

            const mediaCopyCmd = post.media.map((copySrc: any) => {
                console.log(`Copying ${copySrc.key} to ${copySrc.publish_key}`);
                return svc.copy(
                    copySrc.key,
                    copySrc.publish_key,
                    this.config.StageBucket,
                    this.endpoint_config.Bucket
                );
            });
            await Promise.all(mediaCopyCmd);
        } else {
            console.warn('No Media to Process for Publishing!');
        }
    }
}

export default PublisherDelegateDAO;
