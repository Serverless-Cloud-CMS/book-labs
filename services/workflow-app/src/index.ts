/* eslint-disable @typescript-eslint/no-unused-vars */
// Global declarations for ESLint
/* eslint-disable no-undef */

import { config } from './config';
import logger from '/opt/nodejs/Logger.js';
import AWSDAO, {S3QueryResult} from "/opt/nodejs/AWSDAO.js";
import {MediaItem, MediaType} from "/opt/nodejs/IDataAccessObject.js";

// Type definitions
export interface CatalogUpdateEvent {
    detail: {
        catalog_id: string;
        catalog_title: string;
        catalog_image_key?: string;
        catalog_description?: string;
    };
}

export interface ContentPublishedEvent {
    detail: {
        post_id: string;
        post_key: string;
        post_uri: string;
        post_state: 'preview' | 'published';
        generated_images: any[];
        [key: string]: any;
    };
}

export interface ContentReleaseEvent {
    detail: {
        transform: {
            post: {
                key: string;
                [key: string]: any;
            };
        };
    };
}

export interface Metadata {
    published?: boolean;
    released?: boolean;
    ai_image_generated?: boolean;
    ai_image_generated_details?: any;
    previous_release?: { key: string };
    release?: { source?: string };
    [key: string]: any;
}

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



export async function processCatalogUpdates(event: CatalogUpdateEvent | string): Promise<{ status: string; catalogId: string; eventResult: any }> {
    try {
        logger.debug("Catalog Update Event: " + JSON.stringify(event));
        const dataProxy = new AWSDAO();
        logger.debug("After Init")
        // Parse event
        let eventObj: CatalogUpdateEvent;
        if (typeof event !== 'object') {
            eventObj = JSON.parse(event);
        } else {
            eventObj = event;
        }

        const detail = eventObj.detail;
        const catalogId = detail.catalog_id;
        const catalogTitle = detail.catalog_title;
        const catalogImageKey = detail.catalog_image_key;
        const catalogDescription = detail.catalog_description;

        // 1. Copy catalog data from Transform bucket to preview index API bucket
        const transformBucket = config.workflow.transform_bucket || '';
        const previewBucket = config.workflow.publish_bucket || '';
        const releaseBucket = config.workflow.release_bucket || '';
        const workflowBucket = config.metadata.bucket || '';

        // Construct the catalog source key in the transform bucket
        const catalogSourceKey = `data/catalog/${catalogId}`;
        const catalogDestKey = `workflow/catalog/${catalogId}`;
        // Copy to preview bucket
        logger.debug(`Copying catalog from ${transformBucket}/${catalogSourceKey} to ${previewBucket}/${catalogDestKey}`);
        await dataProxy.copy(catalogSourceKey, catalogDestKey, transformBucket, previewBucket);

        // 2. Copy catalog data from Transform bucket to production index API bucket
        logger.debug(`Copying catalog from ${transformBucket}/${catalogSourceKey} to ${releaseBucket}/${catalogDestKey}`);
        await dataProxy.copy(catalogSourceKey, catalogDestKey, transformBucket, releaseBucket);
        let catalogImageTargetKey = catalogImageKey;
        // 3. Copy catalog image if it exists
        if (catalogImageKey) {
            catalogImageTargetKey = `workflow/${catalogImageKey}`;
            logger.debug(`Copying catalog image from ${transformBucket}/${catalogImageKey} to ${previewBucket}/${catalogImageTargetKey}`);
            await dataProxy.copy(catalogImageKey, catalogImageTargetKey, transformBucket, previewBucket);

            logger.debug(`Copying catalog image from ${transformBucket}/${catalogImageKey} to ${releaseBucket}/${catalogImageTargetKey}`);
            await dataProxy.copy(catalogImageKey, catalogImageTargetKey, transformBucket, releaseBucket);
        }

        // 4. Update metadata file in workflow bucket
        const metadataKey = (config.metadata.prefix || '') + catalogId;

        // Check if metadata exists
        const metadata = await checkAndReturnKey(workflowBucket, metadataKey, dataProxy);
        let parsedMetadata: Metadata;
        if (metadata && Object.prototype.hasOwnProperty.call(metadata, 'data') && metadata.data?.Body) {
            parsedMetadata = JSON.parse(await metadata.data.Body.transformToString());
        } else {
            parsedMetadata = {
                published: false,
                released: false
            };
        }

        // Update metadata with catalog information
        const catalogMetadata = {
            catalog_id: catalogId,
            catalog_title: catalogTitle,
            catalog_description: catalogDescription,
            catalog_image_key: catalogImageKey,
            published_date: new Date().toISOString(),
            version: parsedMetadata.version ? parsedMetadata.version + 1 : 1
        };

        const updatedMetadata = {
            ...parsedMetadata,
            ...catalogMetadata
        };

        // Save updated metadata
        logger.debug(`Saving catalog metadata to ${workflowBucket}/${metadataKey}`);
        await dataProxy.save({key:metadataKey, media:new JSONMedia(metadataKey,updatedMetadata), bucket:workflowBucket});

        // 5. Send event to Workflow Event Bus to notify Indexers of the new catalog
        const eventBusArn = config.workflow.event_bus || '';
        const message = {
            catalog_id: catalogId,
            catalog_title: catalogTitle,
            catalog_image_key: catalogImageTargetKey,
            catalog_description: catalogDescription,
            source: config.workflow.event_source
        };

        logger.debug(`Sending event to ${eventBusArn} with message: ${JSON.stringify(message)}`);

        const eventResult = await dataProxy.postEBMessage(eventBusArn,message);

        return {
            status: "Catalog update processed successfully",
            catalogId: catalogId,
            eventResult: eventResult
        };
    } catch (err) {
        logger.error("Error in Catalog Update Event - " + err);
        throw new Error(`Catalog Update Failed with: ${err}`);
    }
}

export async function processContentPublished(event: ContentPublishedEvent | string): Promise<void> {
    try {
        logger.debug("Content Was Published due to Event Msg: " + JSON.stringify(event));
        // Set up Event Object
        let eventObj: ContentPublishedEvent;
        if (typeof event !== 'object'){
            eventObj = JSON.parse(event);
        } else {
            eventObj = event;
        }
        const dataProxy = new AWSDAO();
        logger.debug(`Processing event data: ${JSON.stringify(eventObj)}`);
        const detail = eventObj.detail;

        const key = (config.metadata.prefix || '') + detail.post_id;
        const bucket = config.metadata.bucket || '';

        const metadata = await checkAndReturnKey(bucket, key,dataProxy);
        let parsedMetadata: Metadata;
        if (metadata && Object.prototype.hasOwnProperty.call(metadata, 'data') && metadata.data?.Body) {
            parsedMetadata = JSON.parse(await metadata.data.Body.transformToString());
        }
        else {
            parsedMetadata = {
                released: false,
                published: false,
            };
        }
        logger.debug("Parsed Metadata: " + JSON.stringify(detail));
        if (detail.generated_images && detail.generated_images.length > 0) {
            parsedMetadata.ai_image_generated = true;
            parsedMetadata.ai_image_generated_details = detail.generated_images[0];
        }

        let data: Record<string, any> = {};
        if (detail.post_state === 'preview') {
            data = {
                source: {
                    key: detail.post_key,
                },
                preview: {
                    catalogEntryUri: detail.post_uri
                },
                published: true,
                preview_event: eventObj
            };

            if (Object.prototype.hasOwnProperty.call(parsedMetadata, 'released') && parsedMetadata.released) {
                parsedMetadata.previous_release = {
                    key: parsedMetadata.release?.source || ''
                };
                parsedMetadata.released = false;
                parsedMetadata.release = {};
            }
        } else if (detail.post_state === 'published') {
            if (Object.prototype.hasOwnProperty.call(parsedMetadata, 'released') && parsedMetadata.released) {
                parsedMetadata.previous_release = {
                    key: parsedMetadata.release?.source || ''
                };
            }

            data = {
                release: {
                    catalogEntryUri: detail.post_uri,
                    source: detail.post_key
                },
                released: true,
                published_event: eventObj
            };
        }
        const updatedData = {
            ...parsedMetadata,
            ...data
        };

        logger.debug("Updated Data: " + JSON.stringify(updatedData));

        // Save the updated Editor Data Store
        await dataProxy.save({key, media:new JSONMedia(key,updatedData), bucket});
    } catch (err) {
        logger.error("Error in Content Update Event - " + err);
        throw new Error(`Content Update Failed with: ${err}`);
    }
}

export async function processContentRelease(event: ContentReleaseEvent | string): Promise<any> {
    try {
        logger.debug("Content Was Released due to Event Msg: " + JSON.stringify(event));
        // Set up Event Object
        let eventObj: any;
        if (typeof event !== 'object') {
            eventObj = JSON.parse(event).detail;
        } else {
            eventObj = event.detail;
        }
        const dataProxy = new AWSDAO();
        // using message format above to get the post key and use config publish bucket to save into the release bucket
        const postKey = eventObj.transform.post.key;
        const pubBucket = config.workflow.publish_bucket || '';
        const releaseBucket = config.workflow.release_bucket || '';
        // Copy Images to Release Bucket
        const result = await dataProxy.get({key:postKey, bucket:pubBucket});
        if (!result.data.Body) {
            // Not throwing here to avoid the 'throw of exception caught locally' warning
            logger.error(`No data found for post key: ${postKey}`);
            return Object.assign(event, {ContentIndexStatus: "Release Move Failed", "error": `No data found for post key: ${postKey}`});
        }
        const post = JSON.parse(await result.data.Body.transformToString());
        logger.debug("Data: " + JSON.stringify(post));
        if (Object.prototype.hasOwnProperty.call(post, 'images')) {
            for (const image of post.images) {
                const src = image.pubSrc;
                const target = image.pubSrc;
                await dataProxy.copy(src, target, pubBucket, releaseBucket);
            }
        }

        const copyResult = await dataProxy.copy(postKey, postKey, pubBucket, releaseBucket);
        logger.debug("Copy Result: " + JSON.stringify(copyResult));
        return Object.assign(event, {ContentIndexStatus: "Release Move Success", "eventObjKey": postKey, "copy_result": copyResult});
    } catch (err) {
        logger.error("Error in Release Event - " + err);
        throw new Error(`Release Failed with: ${err}`);
    }
}


async function checkAndReturnKey(bucket: string, key: string, dao: AWSDAO): Promise<S3QueryResult|undefined> {


    try {
        await dao.describe(key,bucket);
        return dao.get({key:key,bucket:bucket});
    } catch (err) {
        if (err instanceof Error && err.name === 'NotFound') {
            // Key does not exist, create it
            return undefined;
        } else {
            // Handle other errors
            logger.error(err);
            throw err;
        }
    }
}

