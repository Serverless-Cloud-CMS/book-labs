import {EventBuilder, GenericEventObject} from "/opt/nodejs/EventBuilder.js";
import {CatalogService} from "./CatalogService";
import Config  from "./config";
import logger from '/opt/nodejs/Logger.js';


export const contentS3Index = async  (event: any): Promise<any> => {

    logger.debug("Catalog Index Event" + JSON.stringify(event));
    const eventObj = EventBuilder.init(event);
    logger.debug("Event Object: " + JSON.stringify(eventObj));
    let ai_generated: boolean = false;
    if (event.detail && event.detail.transform && event.detail.transform.post ) {
        ai_generated= event.detail.transform.post.ai_image_generated;
    }
    const catalogService = new CatalogService(eventObj);
    const results = await catalogService.index(ai_generated);
    logger.debug("Catalog Index Success - " + JSON.stringify(results));
    return Object.assign(event, {ContentIndexStatus: "Catalog Index Success", "eventObjKey": eventObj.key, "notification_result": results});

}

export const catalogUpdate =  async  (event: any): Promise<any> => {
    try {
        logger.debug("Catalog Update Event: " + JSON.stringify(event));
        let eventObj = null;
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
        const genevent  = new GenericEventObject("CatalogUpdate",`data/catalog/${catalogId}`,Config.publish_config.bucket, false)

        // Initialize catalog service
        const catalogService = new CatalogService(genevent);

        // Update the catalog in the site menu and create/update the catalog file
        const results = await catalogService.updateCatalog(
            catalogId,
            catalogTitle,
            catalogDescription,
            catalogImageKey
        );

        logger.debug("Catalog Update Success: " + JSON.stringify(results));

        return {
            status: "Catalog update processed successfully",
            catalogId: catalogId,
            results: results
        };
    } catch (err) {
        logger.error("Error in Catalog Update Event - " + err);
        throw new Error("Catalog Update Failed with: " + err);
    }
};