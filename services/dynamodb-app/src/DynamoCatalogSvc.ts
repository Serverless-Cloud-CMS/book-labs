import config from './config';
import {AWSDAO, S3Item, S3Query, S3QueryResult} from "/opt/nodejs/AWSDAO.js";
import { SiteMenu, CatalogItem } from "/opt/nodejs/SiteMenu.js";
import { CMSPublisher } from "/opt/nodejs/CMSPublisher.js";
import { EventObject } from "/opt/nodejs/EventBuilder.js";
import { IDataAccessObject } from "/opt/nodejs/IDataAccessObject.js";
import { PostData } from "/opt/nodejs/IPostData.js";
import { PostSubmitData, } from "/opt/nodejs/IPostData.js";
import { CatalogEntry } from "/opt/nodejs/CatalogEntry.js";
import { ICMSDelegate } from "/opt/nodejs/ICMSDelegate.js";
import logger from "/opt/nodejs/Logger.js";
import {DBItem, DBQuery, DBResult, DynamoAWSDAO} from "./DynamoAWSDAO";


const siteConfigs = config.site_config;

export default class DynamoCatalogSvc implements ICMSDelegate {
    private configs = config;
    private event: EventObject;
    private dao: AWSDAO | IDataAccessObject<S3Query,S3Item,S3QueryResult>;
    private dynamodao: DynamoAWSDAO | IDataAccessObject<DBQuery,DBItem,DBResult>;
    private processor: CMSPublisher;


    constructor(eventObj: EventObject, awsdao: IDataAccessObject<S3Query,S3Item,S3QueryResult> | AWSDAO | null = null, dynadao: IDataAccessObject<DBQuery,DBItem,DBResult> | DynamoAWSDAO | null = null) {
        this.configs = config;
        this.event = eventObj;
        this.dao = awsdao || new AWSDAO();
        this.dynamodao = dynadao || new DynamoAWSDAO();
        this.processor = new CMSPublisher(this);
        if (process.env.hasOwnProperty("DYNAMODBHOST") && process.env.DYNAMODBHOST && process.env.DYNAMODBHOST.trim().length > 1) {
            // @ts-ignore - available on AWSDAO implementation
            this.dynamodao.setDBToLocal(process.env.DYNAMODBHOST);
        }
    }

    async index(): Promise<any> {
        try {
            let message = {};
            // if (!this.event.hasMetaData() || (this.event.hasMetaData() && Object.keys(this.event.metadata).length === 0)) {
            //     const meta = await this.getMetaData(this.event.key, this.event.bucket);
            //     this.event.addS3MetaData(meta);
            // }
            if (this.event.delete) {
                await this.processor.removeContent(this.event.key);
            } else {
                const result = await this.processor.publishContent(this.event.key, this.configs.AIEnabled);
                logger.debug(`Result: ${JSON.stringify(result)}`);
                message = {
                    post_id: result.post.pageHeader.id,
                    post_key: result.post.key,
                    post_srcVersion: result.post.pageHeader.published_data.id,
                    post_srcKey: result.post.pageHeader.published_data.key,
                    post_src: result.post.pageHeader.src,
                    post_uri: `/#/post/${result.catalogEntry.src.replace(".json","").replace(/\//g,"%2F")}`,
                    post_state: this.configs.index_type,
                    source: this.configs.index_complete_notification_source
                }
                return await this.dao.postEvent(message, this.configs.index_complete_notification_eventbus!);
            }
        } catch (e) {
            logger.error(`Failed Index of ${this.event}`, e);
            throw e;
        }
    };

    async getCatalogData(catalogId: string): Promise<any> {
        let result = await this.dynamodao.get({value:catalogId, table: config.catalog_table, key:"Category"});
        const catalogList = DynamoCatalogSvc.catalogFromTable(result.data);
        const catalogHdr = await this.dynamodao.get({value:catalogId+"_header", table: config.catalog_table, key:"Id"});
        logger.debug("Catalog Hdr: " + JSON.stringify(catalogHdr));
        const resp = {
            header: DynamoCatalogSvc.headerFromTable(catalogHdr.data),
            catalog: catalogList.catalog
        }
        logger.debug("Catalog Response: " + JSON.stringify(resp));
        return resp;
    }

    async getSiteData(): Promise<any> {
        try {
            let site = await this.dynamodao.get({value:"site", table: config.catalog_table, key:"Category"});
            return DynamoCatalogSvc.siteFromTable(site.data);
        } catch (e) {
            logger.error("Get Site Menu Issue: ", e);
            throw e;
        }
    }

    async updateCatalog(catalogId: string, catalogTitle: string, catalogDescription: string, catalogImageKey: string):Promise<any> {
        try {
            logger.debug(`Updating catalog ${catalogId} with title ${catalogTitle}`);


            // Copy Catalog Image to the Site Config Bucket and get the catalog image key

            // Get the catalog image key without path
            const catalogImageName = catalogImageKey ? catalogImageKey.split('/').pop() : null;
            const catalogImageDest = `${siteConfigs.catalog_image_prefix}/${catalogId}/${catalogImageName}`;
            if (catalogImageKey) {
                // Copy the catalog image to the site bucket
                //const catalogImageSrcPath = `${this.siteConfigs.catalog_image_prefix}/${catalogId}`;
                await this.dao.copy(
                    catalogImageKey,
                    catalogImageDest,
                    config.publish_config.bucket!,
                    siteConfigs.bucket!
                );

            } else {
                logger.debug(`No catalog image provided for ${catalogId}`);
            }

            await this.dynamodao.save({item: DynamoCatalogSvc.headerToTable(catalogId+"_header", catalogTitle, catalogDescription, catalogImageDest), table: this.configs.catalog_table});

            // Get the site menu
            const site = await this.getSiteMenu();
            if (site.categoryExists(catalogId)) {
                // Only update Title and Leave all other values the same.
                const cat = site.getSite().library.catalogData[catalogId];
                site.addcategory(catalogTitle,cat.src, cat.type,catalogId);
            }else {
                site.addcategory(catalogTitle,config.API_prefix+catalogId, "catalog",catalogId);
            }

            const siteData = site.getSite();
            await this.dynamodao.save({item: DynamoCatalogSvc.mapSiteToTable(siteData.library.catalogData[catalogId], catalogId), table:this.configs.catalog_table});
            return {
                catalogId: catalogId,
                catalogTitle: catalogTitle,
                catalogPath: `data/catalog/site-data?type=${catalogId}`,
                status: "Catalog updated successfully"
            };
        } catch (error) {
            logger.error(`Error updating catalog ${catalogId}: ${error}`);
            throw error;
        }
    }

    async getPost(key: string): Promise<PostSubmitData> {
        const result = await this.dao.get({key: key, bucket:this.configs.publish_config.bucket!});
        return await this.dao.responseDataToJSON(result) as PostSubmitData;
    }

    async getPublishedObject(key: string): Promise<PostData> {
        const result = await this.dao.get({key, bucket:this.configs.publish_config.bucket!});
        return await this.dao.responseDataToJSON(result) as PostData;
    }

    getPrefix(): string {
        return this.configs.site_config.content_prefix;
    }

    getMediaPrefix(): string {
        return this.configs.site_config.media_prefix;
    }

    getMediaConfig(): any {
        return this.configs.media_config;
    }

    async removeCatalogedContent(postSrc: string) {
        await this.dynamodao.delete({value:postSrc, key:"Id",table:this.configs.catalog_table});
    }

    async removeCatalogedMedia(src: string) {
        await this.dao.delete({key:src,bucket: this.configs.site_config.bucket!});
    }

    async addSiteCategory(category: string) {
        // Not Used at this time
        // await this.dao.saveDbItem(DynamoCatalogSvc.mapSiteToTable(category, category), this.configs.catalog_table);
    }

    async addCatalogItem(catalogEntry: CatalogEntry, category: string) {
        await this.dynamodao.save({item:DynamoCatalogSvc.tableJson(catalogEntry), table:this.configs.catalog_table});
    }

    async removeCatalogItem(catalogKey: string) {
        await this.dynamodao.delete({key: "Id", value: catalogKey, table:this.configs.catalog_table});
    }

    async getCatalogHeader(category: string) {
        let results = await this.dynamodao.get({value:category+"_header", key:"Category", table:this.configs.catalog_table});
        return DynamoCatalogSvc.catalogFromTable(results.data);
    }

    async getCatalog(category: string) {
        let results = await this.dynamodao.get({value: category, key: "Category", table: this.configs.catalog_table});
        return DynamoCatalogSvc.catalogFromTable(results.data);
    }

    async catalogContent(src: string) {
        await this.dao.copy(this.event.key, src, this.event.bucket, this.configs.site_config.bucket!);
    }

    async catalogMedia(src: string, targ: string) {
        await this.dao.copy(src, targ, this.configs.publish_config.bucket!, this.configs.site_config.bucket!);
    }

    getCatalogPrefix(): string {
        return this.configs.site_config.content_prefix;
    }

    async getSiteMenu() {
        try {
            let site = await this.dynamodao.get({value:'site', key: "Category", table: this.configs.catalog_table});
             return new SiteMenu(DynamoCatalogSvc.siteFromTable(site.data));
        } catch (e) {
            logger.error("Get Site Menu Issue: ", e);
            throw e;
        }

    }

    async getMetaData(item: string, bucket: string) {
        try {
            return await this.dao.describe(item, bucket);
        } catch (err) {
            logger.error("Exception: ", err);
            throw new Error("General Error on Get Object Data Item: " + err);
        }
    };

    static tableJson(entry: CatalogEntry) {

        let media = entry.teaserMedia.map(x => {
            const tags = x.tags.map((x: any) => {
                return {"S": x};
            });
            return {
                "M": {
                    "Source": {"S": x.src},
                    "Title": {"S": x.title},
                    "Type": {"S": x.type},
                    "Tags": {"L": tags}
                }
            }
        });

        logger.debug(`Category: ${JSON.stringify(entry.categories)}`);

        let item = {
            "Id": {S: entry.id},
            "Title": {S: entry.title},
            "Source": {S: entry.src},
            "PostDate": {N: new Date(entry.postdate).getTime() + ""},
            "Category": {S: entry.categories[0]},
            "Author": {S: entry.author},
            "PostTemplate": {S: entry.template},
            "Version": {S: entry.srcVersion},
            "Content": {S: JSON.stringify(entry.content)},
            "MediaTeaser": {L: media.length > 0 ? media : []},
        };

        return item;

    }

    static catalogFromTable(list: any) {
        let result = {catalog: {}};
        result.catalog = list.Items.reduce((v: any, item:any) => {

            let media = [];

            if (item.hasOwnProperty("MediaTeaser")) {
                media = item.MediaTeaser.L.map((md: { M: { Source: { S: any; }; Title: { S: any; }; Type: { S: any; }; }; }) => {
                    return {
                        src: md.M.Source.S,
                        name: md.M.Title.S,
                        type: md.M.Type.S
                    }
                });
            }
            logger.debug(`Item: ${JSON.stringify(item)}`);

            return Object.assign(v, {
                [item.Id.S]: {
                    "title": item.Title.S,
                    "id": item.Id.S,
                    "template": item.PostTemplate.S,
                    "author": item.Author.S,
                    "category": item.Category.S,
                    "postdate": item.PostDate.N,
                    "content": JSON.parse(item.Content.S),
                    "src": item.Source.S,
                    "teaserMedia": media
                }
            });
        }, {});
        return result;
    }

    static mapSiteToTable(category: CatalogItem, categoryId: string) {

        return {
            "Key": {S: categoryId},
            "Id": {S: categoryId},
            "Title": {S: category.title},
            "Category":  {S: "site"},
            "Type": {S: category.type},
            "PostDate": {N: new Date().getTime() + ""},
            "Src": {S: category.src}
        };


    }

    static siteFromTable(list: any) {
        let result = {
            site: {
                title: "Serverless CMS",
                version: "0.4.0"
            },
            library: {
                catalogData: {}
            }
        };
        result.library.catalogData = list.Items.reduce((v: any, item: { Id: { S: any; }; Title: { S: any; }; Type: { S: any; }; Src: { S: any; }; }) => {
            return Object.assign(v, {
                [item.Id.S]: {
                    "id": item.Id.S,
                    "title": item.Title.S,
                    "type": item.Type.S,
                    "src": item.Src.S
                }
            });
        }, {});
        console.log(`Site Data: ${JSON.stringify(result)}`);
        return result;
    }

    static headerToTable(catalogId: string, catalogTitle: string, catalogDescription: string, catalogImageKey: string) {

        return {
            "Id": {S: catalogId},
            "Title": {S: catalogTitle},
            "Desc": {S: catalogDescription},
            "Image": {S: catalogImageKey}
        };

    }

    static headerFromTable(data: any) {
        const item = data.Item;
        return {
                "title": item.Title.S,
                "description": item.Desc.S,
                "id": item.Id.S,
                "image": item.Image.S
            };
    }

    async generateAISummary(prompt: string) {
        let summary = await this.dao.invokeModel(prompt,"amazon.nova-micro-v1:0")
        return summary;
    }


}
