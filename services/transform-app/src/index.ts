import { EventBuilder } from "/opt/nodejs/EventBuilder.js";
import AWSDAO from "/opt/nodejs/AWSDAO.js";
import PostFactory from "/opt/nodejs/PostFactory.js";
import { Service } from "./Service.js";
import { S3Event} from "aws-lambda";
import configs from './config';
import logger from '/opt/nodejs/Logger.js';


/**
 *
 * Content Transform Handler
 *
 * @param event
 * @returns {Promise<{status: string}>}
 */
export const contentTransform = async (event: S3Event): Promise<any> => {

    try {
        // Set up Event Object
        const eventObj = EventBuilder.init(event);
        const dataProxy = new AWSDAO();
        const factory = new PostFactory(configs.publish_config.prefix, configs.site_config.media_prefix, configs.media_config, configs.stage_config.media_prefix);
        const transformService = new Service({event: eventObj, dataProxy: dataProxy, factory: factory});
        const {post, hasAIGeneration} = await transformService.transform();
        return await transformService.postTransformEvent(eventObj,post,hasAIGeneration);

    } catch (err: any) {
        logger.error("Error in Transform Event - " + err);
        throw new Error("Transform Failed with, err");
    }
};
