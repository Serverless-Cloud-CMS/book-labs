import {APIGatewayProxyEventV2, APIGatewayProxyResultV2, S3Event} from "aws-lambda";
import {EventBuilder, GenericEventObject} from "/opt/nodejs/EventBuilder.js";
import DynamoCatalogSvc from "./DynamoCatalogSvc";
import logger from '/opt/nodejs/Logger.js';
import config from "./config";
/**
 * Catalog Index Handler
 *
 * @param event
 * @returns {Promise<{status: string}>}
 */
export const contentIndex = async (event: S3Event): Promise<any> => {

    try {
        const eventObj = EventBuilder.init(event);
        const catalogService = new DynamoCatalogSvc(eventObj);
        await catalogService.index();
        return Object.assign(event,
            {ContentIndexStatus: "Catalog Index Success"
                ,"eventObjKey":eventObj.key}
                );
    } catch (err) {
        logger.error("Error in Catalog Event - " + err);
        throw new Error("Catalog Index Failed with, err");
    }
};

/**
 * API call for viewing catalog
 * @param event
 */
export const viewCatalog = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {

    const qryParams = event.queryStringParameters;
    let type = "site";
    if (qryParams && qryParams.type) {
        type = qryParams.type;
    }

    const dynamoSvc = new DynamoCatalogSvc(new GenericEventObject("ViewCatalog", "", "", false));

    try {
        let resp = {};

        if (type === 'site') {
            resp = await dynamoSvc.getSiteData();
        } else {
            resp = await dynamoSvc.getCatalogData(type)
        }
        return {
            statusCode: 200,
            headers: {
                "x-custom-header": "Example Blog Header",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "OPTIONS,GET"
            },
            body: JSON.stringify(resp)
        }
    } catch (err) {
        logger.error("Error in Catalog Event - " + err);
        return {
            statusCode: 500,
            body: "An Error has occurred"
        }
    }
};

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
        const genevent  = new GenericEventObject("CatalogUpdate",`data/catalog/${catalogId}`,config.publish_config.bucket!, false)

        const catalogService = new DynamoCatalogSvc(genevent);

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



