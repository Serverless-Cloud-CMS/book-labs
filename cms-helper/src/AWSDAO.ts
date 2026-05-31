import { S3Client, GetObjectCommand, PutObjectCommand, ListObjectsCommand, 
    CopyObjectCommand, DeleteObjectCommand, HeadObjectCommand, 
    ListObjectVersionsCommand, S3ServiceException } from '@aws-sdk/client-s3';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { SQSClient, GetQueueUrlCommand } from '@aws-sdk/client-sqs';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import {IDataAccessObject, AWSCredentials, ImageGenerationParams, MediaItem} from './IDataAccessObject.js';
import logger from './Logger.js';
import {
    DeleteItemCommand,
    DynamoDBClient,
    GetItemCommand,
    PutItemCommand,
    QueryCommand
} from "@aws-sdk/client-dynamodb";


export interface S3Query {
    key: string;
    bucket: string;
    media?: MediaItem;
    allowed_extensions?: string[];
}

export interface S3Item extends S3Query{
    media: MediaItem;
}

export interface S3QueryResult {
    key: string;
    bucket: string;
    data: any;
}


export  class AWSDAO implements IDataAccessObject<S3Query, S3Item, S3QueryResult> {
    s3: S3Client;
    eb: EventBridgeClient;
    sns: SNSClient;
    sqs: SQSClient;
    ai: BedrockRuntimeClient;
    db: DynamoDBClient;

    constructor(aws?: AWSCredentials) {
        if (aws != null) {
            this.s3 = new S3Client({ region: aws.region, credentials: aws.credentials });
            this.db = new DynamoDBClient({ region: aws.region, credentials: aws.credentials });
            this.eb = new EventBridgeClient({ region: aws.region, credentials: aws.credentials });
            this.sns = new SNSClient({ region: aws.region, credentials: aws.credentials });
            this.sqs = new SQSClient({ region: aws.region, credentials: aws.credentials });
            this.ai = new BedrockRuntimeClient({ region: 'us-west-2', credentials: aws.credentials });
        } else {
            this.s3 = new S3Client();
            this.db = new DynamoDBClient();
            this.eb = new EventBridgeClient();
            this.sns = new SNSClient();
            this.sqs = new SQSClient();
            this.ai = new BedrockRuntimeClient({ region: 'us-west-2' });
        }
    }

    async get(query: S3Query): Promise<S3QueryResult> {
        if (query.key.indexOf('/') === 0) query.key = query.key.substring(1);
        const params = { Bucket: query.bucket, Key:  query.key };
        try {
            const data = await this.s3.send(new GetObjectCommand(params));
            return { key: query.key, bucket: query.bucket, data };
        } catch (err: any) {
            logger.debug((err as Error).stack);
            throw err;
        }
    }

    async list(query: S3Query): Promise<string[]> {
        const params = { Bucket: query.bucket, Prefix: query.key };
        logger.debug('Getting List of Objects from Bucket ' + JSON.stringify(query));
        try {
            const data = await this.s3.send(new ListObjectsCommand(params));
            if (!data.Contents) {
                logger.debug('No Contents Found in Query ' + JSON.stringify(query));
                return [];
            }
            const results = data.Contents.filter(y => y.Key && query.allowed_extensions!.includes(y.Key.split('.').pop() || ""))
                .map(x => x.Key as string);
            return results;
        } catch (err: any) {
            logger.debug((err as Error).stack);
            throw err;
        }
    }

    async save(target: S3Item): Promise<any> {
        const params = { Bucket: target.bucket, Key: target.media!.key, Body: target.media!.data, ContentType: target.media!.contentType };

        const command = new PutObjectCommand(params);
        try {
            const response = await this.s3.send(command);
            return response;
        } catch (caught) {
            if (
                caught instanceof S3ServiceException &&
                caught.name === "EntityTooLarge"
            ) {
                logger.error(
                    `Error from S3 while uploading object to ${target.bucket}. \
The object was too large. To upload objects larger than 5GB, use the S3 console (160GB max) \
or the multipart upload API (5TB max).`,
                );
            } else if (caught instanceof S3ServiceException) {
                logger.error(
                    `Error from S3 while uploading object to ${target.bucket}.  ${caught.name}: ${caught.message}`,
                );
            } else {
                logger.error(caught);
                throw caught;
            }
        }
    }



    async copy(src_item: string, target_item: string, src_bucket: string, target_bucket: string): Promise<any> {
        if (target_item.indexOf('/') === 0) target_item = target_item.substring(1);

        if (target_bucket === src_bucket && src_item === target_item) {
            logger.warn("Copy Operation to Self is not allowed and will be ignored!");
            return "No Operation to Copy";
        }

        const params = { Bucket: target_bucket, CopySource: `/${src_bucket}/${src_item}`, Key: target_item };
        logger.debug(params);
        try {
            const result = await this.s3.send(new CopyObjectCommand(params));
            return result;
        } catch (err: any) {
            logger.debug(err, (err as Error).stack);
            throw err;
        }
    }

    async delete(query:S3Query): Promise<any> {
        const params = { Bucket: query.bucket, Key: query.key };
        try {
            const result = await this.s3.send(new DeleteObjectCommand(params));
            return result;
        } catch (err:any) {
            logger.debug(err, (err as Error).stack);
            throw err;
        }
    }

    async describe(item: string, bucket: string): Promise<{ item: string; data: any }> {
        const params = { Bucket: bucket, Key: item };
        try {
            const data = await this.s3.send(new HeadObjectCommand(params));
            return { item, data };
        } catch (err:any) {
            logger.debug(err, (err as Error).stack);
            throw err;
        }
    }

    async versions(item: string, versionStart: string, bucket: string): Promise<{ item: string; data: any }> {

        const  params = { Bucket: bucket, Prefix: item, MaxKeys: 2 };

        logger.debug(`My Params - ${JSON.stringify(params)}`);
        try {
            const data = await this.s3.send(new ListObjectVersionsCommand(params));
            return { item, data };
        } catch (err: any) {
            logger.debug(err, (err as Error).stack);
            throw err;
        }
    }

    async responseDataToJSON(data: any): Promise<any> {
        const data_str = await data.data.Body.transformToString();
        return JSON.parse(data_str);
    }


    async postEvent(messageBody: any, eventEndPoint: string): Promise<any> {
        try {
            if (eventEndPoint.indexOf('sns') >= 0) {
                return await this.postSNSMessage(eventEndPoint, messageBody);
            } else if (eventEndPoint.indexOf('event-bus') >= 0) {
                return await this.postEBMessage(eventEndPoint, messageBody);
            }
        } catch (err: any) {
            logger.error('Error in Posting  Event - ' + err);
            throw new Error('Post  Message Failed. ' + err);
        }
    }


    async postSNSMessage(topicArn: string, message: any): Promise<any> {
        let messageBody = message instanceof Object ? JSON.stringify(message) : message;
        const params = { Message: messageBody, TopicArn: topicArn };
        try {
            const result = await this.sns.send(new PublishCommand(params));
            return result;
        } catch (err: any) {
            throw err;
        }
    }

    async postEBMessage(eventBus: string, message: any): Promise<any> {
        let messageBody = message instanceof Object ? JSON.stringify(message) : message;
        const params = {
            Entries: [
                {
                    Detail: messageBody,
                    DetailType: 'content-changes',
                    EventBusName: eventBus,
                    Resources: [],
                    Source: message.source,
                    Time: new Date()
                }
            ]
        };
        try {
            return await this.eb.send(new PutEventsCommand(params));

        } catch (err: any) {
            throw err;
        }
    }

    async invokeModel(prompt: string, modelId: string): Promise<string> {
        const payload = {
            system: [{ text: 'You are a Bot helping Summarize Blog Posts for a Technical and Philosophical Blog' }],
            messages: [{ role: 'user', content: [{ text: prompt }] }],
            inferenceConfig: { max_new_tokens: 1024, temperature: 0.7, top_p: 0.7 }
        };
        const command = new InvokeModelCommand({ 
            contentType: 'application/json', 
            body: JSON.stringify(payload), 
            modelId 
        });
        try {
            const data = await this.ai.send(command);
            const decodedResponseBody = new TextDecoder().decode(data.body);
            const responseBody = JSON.parse(decodedResponseBody);
            return responseBody.output.message.content[0].text;
        } catch (err: any) {
            logger.error(err);
            throw err;
        }
    }

    async invokeImageModel(params: ImageGenerationParams, modelId: string): Promise<{ data: Buffer }> {
        logger.debug(`Invoking image model ${modelId} with params:`, params);
        
        // Format the request payload for Stability AI Stable Image Core
        const payload: any = {
            prompt: params.prompt,
            output_format: params.format,
            seed: Math.floor(Math.random() * 4294967295),
            aspect_ratio: "1:1"
        };

        if (params.negativePrompt) {
            payload.negative_prompt = params.negativePrompt;
        }
        
        const command = new InvokeModelCommand({ 
            contentType: 'application/json', 
            body: JSON.stringify(payload), 
            modelId 
        });
        
        try {
            const data = await this.ai.send(command);
            const decodedResponseBody = new TextDecoder().decode(data.body);
            const responseBody = JSON.parse(decodedResponseBody);
            
            // Extract the base64 image data from the response
            const base64Image = responseBody.images[0];
            
            // Convert base64 to buffer
            const imageBuffer = Buffer.from(base64Image, 'base64');
            
            return { data: imageBuffer };
        } catch (err: any) {
            logger.error("Error invoking image model:", err);
            throw err;
        }
    }
    
    async saveImage(item: string, imageData: Buffer, bucket: string): Promise<any> {
        if (item.indexOf('/') === 0) item = item.substring(1);
        logger.debug(`Saving image to Bucket ${bucket} with Key ${item}`);
        
        const params = { 
            Bucket: bucket, 
            Key: item, 
            Body: imageData, 
            ContentType: 'image/png' 
        };
        
        try {
            const command = new PutObjectCommand(params);
            const result = await this.s3.send(command);
            logger.debug("Image saved successfully:" + JSON.stringify(result));
            return result;
        } catch (err: any) {
            logger.error("Error saving image:", err);
            throw err;
        }
    }

    //DynamoDB Methods


    async saveDbItem(jsondata:any, table: string): Promise<any> {
        const params = { TableName: table, Item: jsondata, ReturnConsumedCapacity: "TOTAL" };
        try {
            // @ts-ignore
            const result = await this.db.send(new PutItemCommand(params));
            return result;
        } catch (err) {
            logger.error(err);
            throw err;
        }
    }

    async deleteDbItem(key:string, table: string): Promise<any>  {
        const params = { TableName: table, Key: { Id: { S: key } } };
        try {
            const result = await this.db.send(new DeleteItemCommand(params));
            return result;
        } catch (err) {
            logger.error(err);
            throw err;
        }
    }

    async getDbItem(id:string, table:string, exist :boolean = false): Promise<any>  {
        const params = { TableName: table, Key: { Id: { S: id } }, ProjectionExpression: exist ? 'Title' : null };
        try {
            // @ts-ignore
            const data = await this.db.send(new GetItemCommand(params));
            logger.debug('Got From Table ' + JSON.stringify(data));
            return data;
        } catch (err) {
            logger.error(err);
            throw err;
        }
    }

    async getByType(type:string, table:string): Promise<any>  {
        const params = {
            ExpressionAttributeValues: { ':v1': { S: type } },
            TableName: table,
            KeyConditionExpression: 'Category = :v1',
            IndexName: 'GSTypeIndex'
        };
        try {
            const data = await this.db.send(new QueryCommand(params));
            return data;
        } catch (err) {
            logger.error(err);
            throw err;
        }
    }

}

export default AWSDAO;