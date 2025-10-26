import {EventObject} from "/opt/nodejs/EventBuilder.js";
import {ICMSDelegate} from "/opt/nodejs/ICMSDelegate.js";
import {CMSPublisher} from "/opt/nodejs/CMSPublisher.js";
import {AWSDAO} from "/opt/nodejs/AWSDAO.js";
import Configs from "./config";
import {PostData, PostSubmitData} from "/opt/nodejs/IPostData.js";
import {CatalogEntry} from "/opt/nodejs/CatalogEntry.js";
import {SiteMenu} from "/opt/nodejs/SiteMenu.js";
import {MediaItem, MediaType} from "/opt/nodejs/IDataAccessObject.js";
import logger from "/opt/nodejs/Logger.js";

export class JSONMedia implements MediaItem {
    contentType: string;
    type: MediaType;
    constructor(public key: string, public data: any) {
        this.key = key;
        this.type = MediaType.post;
        this.contentType = "application/json";
        this.data = JSON.stringify(data, null, 0);
    }
}


export class CatalogService implements ICMSDelegate {

    private configs: any;
    private siteConfigs: any;
    private processor:CMSPublisher;
    public dataUpdates: any[];
    public catalogUpdates: {[key: string]: any}
    private event: any;
    private dao: AWSDAO;

    constructor(event: EventObject, awsdao = null) {
        this.configs = Configs;
        this.siteConfigs = this.configs.site_config;
        this.dataUpdates = [];
        this.catalogUpdates = {};
        this.event = event;
        if (this.event.bucket === null || this.event.bucket === "") {
            this.event.bucket = this.configs.publish_config.bucket
        }
        this.processor = new CMSPublisher(this);
        this.dao = awsdao || new AWSDAO();

    }


    async index(ai_generated: boolean): Promise<any> {
        try {
            let message = {};
            // if (!this.event.hasMetaData() || (this.event.hasMetaData() && Object.keys(this.event.metadata).length === 0)) {
            //     const meta = await this.getMetaData(this.event.key, this.event.bucket);
            //     this.event.addS3MetaData(meta);
            // }
            if (this.event.delete) {
                await this.processor.removeContent(this.event.key);
            }else
            {
                const result = await this.processor.publishContent(this.event.key, this.configs.AI_enabled);
                logger.debug(`Result: ${JSON.stringify(result)}`);
                message = {
                    post_id: result.post.pageHeader.id,
                    post_key: result.post.key,
                    post_srcVersion: result.post.pageHeader.published_data.id,
                    post_srcKey: result.post.pageHeader.published_data.key,
                    post_src: result.post.pageHeader.src,
                    post_uri: `/#/post/${result.post.pageHeader.categories[0]}/${result.post.pageHeader.id}`,
                    post_state: this.configs.index_type,
                    source: this.configs.index_complete_notification_source,
                    generated_images: ai_generated &&  result.post.images ? [result.post.images[0]] : []
                }
            }
            return await this.dao.postEvent(message, this.configs.index_complete_notification_eventbus);

        } catch (e: any) {
            logger.error(`Failed Index of ${this.event}`, e);
            throw new Error(e);
        }
    };

    // DataProxy Methods

    async getPost(key: string): Promise<PostSubmitData>{
        const result = await this.dao.get({key: key, bucket: this.configs.publish_config.bucket});
        return await this.dao.responseDataToJSON(result);
    }

    async getPublishedObject(key: string): Promise<PostData>{
        const result = await this.dao.get({key: key, bucket: this.configs.publish_config.bucket});
        return await this.dao.responseDataToJSON(result);
    }


    async removeCatalogedContent(postSrc: string): Promise<void> {
        await this.dao.delete({key:postSrc, bucket:this.siteConfigs.bucket});
    }

    async removeCatalogedMedia(src: string): Promise<void> {
        await this.dao.delete({key:src, bucket:this.siteConfigs.bucket});
    }

    async addSiteCategory(category: string): Promise<void>{
        const site = await this.getSiteMenu();
        site.addcategory(category, `${this.configs.site_config.catalog_prefix}/${category}`, category);
        await this.dao.save({key:this.siteConfigs.site_menu, bucket:this.siteConfigs.bucket, media: new JSONMedia(this.siteConfigs.site_menu, site.getSite())});
        const newCatalog = {catalog: {}};
        logger.debug(`New Catalog: ${JSON.stringify(site.getSite())}`);
        await this.dao.save({key:site.getSite().library.catalogData[category].src, bucket:this.siteConfigs.bucket, media:new JSONMedia(site.getSite().library.catalogData[category].src, newCatalog)});
    }

    async addCatalogItem(catalogEntry: CatalogEntry,category: string): Promise<void> {
        const site = await this.getSiteMenu();
        const currentCatalog = await this.getCatalog(category);
        logger.debug(`Current Catalog: ${JSON.stringify(currentCatalog)}`);
        currentCatalog.catalog[catalogEntry.id] = catalogEntry;
        await this.dao.save({key:site.getSite().library.catalogData[category].src,bucket:this.siteConfigs.bucket,media:new JSONMedia(site.getSite().library.catalogData[category].src, currentCatalog)})

    }

    async removeCatalogItem(catalogKey: string): Promise<void> {
        const site = await this.getSiteMenu();
        const currentCatalog = await this.getCatalog(catalogKey);
        if (delete currentCatalog.catalog[catalogKey]) {
            await this.dao.save({key:site.getSite().library.catalogData[catalogKey].src, media: new JSONMedia(site.getSite().library.catalogData[catalogKey].src, currentCatalog), bucket:this.siteConfigs.bucket})
        }
    }

    async getCatalog(category: string): Promise<any>{
        const site = await this.getSiteMenu();
        if (category in site.getSite().library.catalogData) {
            const res = await this.dao.get({key:site.getSite().library.catalogData[category].src, bucket:this.siteConfigs.bucket});
            return await this.dao.responseDataToJSON(res);
        }else {
            logger.debug("No Category Found " + JSON.stringify(site.getSite()));
        }
        return null;

    }

    getCatalogPrefix(): string {
        return this.configs.site_config.catalog_prefix;
    }

    async catalogContent(src: string): Promise<void>  {
        await this.dao.copy(this.event.key, src, this.event.bucket, this.siteConfigs.bucket);
    }

    async catalogMedia(src: string,targ: string): Promise<void>{
        await this.dao.copy(src, targ, this.configs.publish_config.bucket, this.siteConfigs.bucket);
    }

    async getSiteMenu():Promise<any> {
        let site = null;
        try {
            const res  = await this.dao.get({key:this.siteConfigs.site_menu, bucket:this.siteConfigs.bucket});
            site = await this.dao.responseDataToJSON(res);
            return new SiteMenu(site);
        } catch (e: any) {
            if (JSON.stringify(e.stack).indexOf("NoSuchKey")<0) {
                throw e;
            }
            site = new SiteMenu();
            site.setTitle(this.siteConfigs.title);
            site.setVersion(this.siteConfigs.version);
            return new SiteMenu(site.getSite());
        }

    }


    async getMetaData(item: string, bucket: string): Promise<any>  {
        try {
            return await this.dao.describe(item, bucket);
        } catch (err) {
            logger.error("Exception: ", err);
            throw new Error("General Error on Get Object Data Item: " + err);
        }
    };

    async generateAISummary(prompt: string): Promise<any> {
        return await this.dao.invokeModel(prompt,Configs.summary_model);
    }

    /**
     * Update a catalog with new information
     * This method updates or creates a catalog in the site menu and creates/updates the catalog file
     *
     * @param {string} catalogId - The ID of the catalog
     * @param {string} catalogTitle - The title of the catalog
     * @param {string} catalogDescription - The description of the catalog
     * @param {string} catalogImageKey - The S3 key of the catalog image
     * @returns {Promise<Object>} - The results of the operation
     */
    async updateCatalog(catalogId: string, catalogTitle: string, catalogDescription: string, catalogImageKey: string):Promise<any> {
        try {
            logger.debug(`Updating catalog ${catalogId} with title ${catalogTitle}`);

            // Get the site menu
            const site = await this.getSiteMenu();

            // Check if the catalog already exists in the site menu
            const catalogExists = catalogId in site.getSite().library.catalogData;

            if (!catalogExists) {
                // Add the catalog to the site menu
                site.addcategory(
                    catalogTitle,
                    `data/catalog/${catalogId}`,
                    "post",
                    catalogId

                );

                // Save the updated site menu
                await this.dao.save({media:new JSONMedia(this.siteConfigs.site_menu, site.getSite()),key:this.siteConfigs.site_menu,bucket: this.siteConfigs.bucket});
                logger.debug(`Added new catalog ${catalogId} to site menu`);
            } else {
                // Update the catalog title in the site menu
                site.getSite().library.catalogData[catalogId].title = catalogTitle;

                // Save the updated site menu
                await this.dao.save({media:new JSONMedia(this.siteConfigs.site_menu, site.getSite()), key:this.siteConfigs.site_menu, bucket:this.siteConfigs.bucket});
                logger.debug(`Updated catalog ${catalogId} in site menu`);
            }

            // Copy Catalog Image to the Site Config Bucket and get the catalog image key

            // Get the catalog image key without path
            const catalogImageName = catalogImageKey ? catalogImageKey.split('/').pop() : null;
            const catalogImageDest = `${this.siteConfigs.catalog_image_prefix}/${catalogId}/${catalogImageName}`;
            if (catalogImageKey) {
                // Copy the catalog image to the site bucket
                //const catalogImageSrcPath = `${this.siteConfigs.catalog_image_prefix}/${catalogId}`;
                await this.dao.copy(
                    catalogImageKey,
                    catalogImageDest,
                    this.configs.publish_config.bucket,
                    this.siteConfigs.bucket
                );

            } else {
                logger.debug(`No catalog image provided for ${catalogId}`);
            }


            // Get the current catalog or create a new one
            let currentCatalog;
            try {
                currentCatalog = await this.getCatalog(catalogId);
                if (!currentCatalog) {
                    currentCatalog = {
                        header: {},
                        catalog: {}
                    };
                }
            } catch (error) {
                logger.debug(`Catalog ${catalogId} not found, creating new catalog.  Error: ${error}`);
                currentCatalog = {
                    header: {},
                    catalog: {}
                };
            }

            // Update the catalog header
            currentCatalog.header = {
                title: catalogTitle,
                image: catalogImageDest,
                description: catalogDescription,
                id: catalogId
            };

            // Save the updated catalog
            const catalogPath = site.getSite().library.catalogData[catalogId].src;
            await this.dao.save({media:new JSONMedia(catalogPath, currentCatalog), key:catalogPath, bucket:this.siteConfigs.bucket});
            logger.debug(`Saved catalog ${catalogId} to ${catalogPath}`);

            return {
                catalogId: catalogId,
                catalogTitle: catalogTitle,
                catalogPath: catalogPath,
                status: "Catalog updated successfully"
            };
        } catch (error) {
            logger.error(`Error updating catalog ${catalogId}: ${error}`);
            throw error;
        }
    }

    getMediaConfig(): any {
    }

    getMediaPrefix(): string {
        return "";
    }

    getPrefix(): string {
        return "";
    }


}