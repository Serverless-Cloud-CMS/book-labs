import { S3Event} from "aws-lambda";


/**
 *
 * Content Transform Handler
 *
 * @param event
 * @returns {Promise<{status: string}>}
 */
export const contentTransform = async (event: S3Event): Promise<string> => {

    try {
        // Set up Event Object
        return "Success";

    } catch (err: any) {
        console.error("Error in Transform Event - " + err);
        throw new Error("Transform Failed with, err");
    }
};
