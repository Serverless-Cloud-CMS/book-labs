import { S3Client, GetObjectCommand, PutObjectCommand, ListObjectsCommand, 
    CopyObjectCommand, DeleteObjectCommand, HeadObjectCommand, 
    ListObjectVersionsCommand, S3ServiceException } from '@aws-sdk/client-s3';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { SQSClient, GetQueueUrlCommand } from '@aws-sdk/client-sqs';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import {IDataAccessObject, AWSCredentials, ImageGenerationParams, MediaItem} from './IDataAccessObject.js';

export  class AWSDAO implements IDataAccessObject {
    s3: S3Client;
    eb: EventBridgeClient;
    sns: SNSClient;
    sqs: SQSClient;
    ai: BedrockRuntimeClient;

    constructor(aws?: AWSCredentials) {
        if (aws != null) {
            this.s3 = new S3Client({ region: aws.region, credentials: aws.credentials });
            this.eb = new EventBridgeClient({ region: aws.region, credentials: aws.credentials });
            this.sns = new SNSClient({ region: aws.region, credentials: aws.credentials });
            this.sqs = new SQSClient({ region: aws.region, credentials: aws.credentials });
            this.ai = new BedrockRuntimeClient({ region: 'us-east-1', credentials: aws.credentials });
        } else {
            this.s3 = new S3Client();
            this.eb = new EventBridgeClient();
            this.sns = new SNSClient();
            this.sqs = new SQSClient();
            this.ai = new BedrockRuntimeClient({ region: 'us-east-1' });
        }
    }

    async get(item: string, bucket: string): Promise<{ item: string; data: any }> {
        if (item.indexOf('/') === 0) item = item.substring(1);
        const params = { Bucket: bucket, Key: item };
        try {
            const data = await this.s3.send(new GetObjectCommand(params));
            return { item, data };
        } catch (err) {
            console.log(err, (err as Error).stack);
            throw err;
        }
    }

    async list(bucket: string, prefix: string, allowedExtensionsList: string[]): Promise<string[]> {
        const params = { Bucket: bucket, Prefix: prefix };
        console.log('Getting List of Objects from Bucket ' + bucket + ' with Prefix ' + prefix);
        try {
            const data = await this.s3.send(new ListObjectsCommand(params));
            if (!data.Contents) {
                console.log('No Contents Found in Bucket ' + bucket + ' with Prefix ' + prefix);
                return [];
            }
            const results = data.Contents.filter(y => y.Key && allowedExtensionsList.includes(y.Key.split('.').pop() || ""))
                .map(x => x.Key as string);
            return results;
        } catch (err) {
            console.log(err, (err as Error).stack);
            throw err;
        }
    }

    async save(item: MediaItem, bucket: string): Promise<any> {
        const params = { Bucket: bucket, Key: item.key, Body: item.data, ContentType: item.contentType };

        const command = new PutObjectCommand(params);
        try {
            const response = await this.s3.send(command);
            return response;
        } catch (caught) {
            if (
                caught instanceof S3ServiceException &&
                caught.name === "EntityTooLarge"
            ) {
                console.error(
                    `Error from S3 while uploading object to ${bucket}. \
The object was too large. To upload objects larger than 5GB, use the S3 console (160GB max) \
or the multipart upload API (5TB max).`,
                );
            } else if (caught instanceof S3ServiceException) {
                console.error(
                    `Error from S3 while uploading object to ${bucket}.  ${caught.name}: ${caught.message}`,
                );
            } else {
                console.error(caught);
                throw caught;
            }
        }
    }



    async copy(src_item: string, target_item: string, src_bucket: string, target_bucket: string): Promise<any> {
        if (target_item.indexOf('/') === 0) target_item = target_item.substring(1);
        const params = { Bucket: target_bucket, CopySource: `/${src_bucket}/${src_item}`, Key: target_item };
        console.log(params);
        try {
            const result = await this.s3.send(new CopyObjectCommand(params));
            return result;
        } catch (err) {
            console.log(err, (err as Error).stack);
            throw err;
        }
    }

    async delete(item: string, bucket: string): Promise<any> {
        const params = { Bucket: bucket, Key: item };
        try {
            const result = await this.s3.send(new DeleteObjectCommand(params));
            return result;
        } catch (err) {
            console.log(err, (err as Error).stack);
            throw err;
        }
    }

    async describe(item: string, bucket: string): Promise<{ item: string; data: any }> {
        const params = { Bucket: bucket, Key: item };
        try {
            const data = await this.s3.send(new HeadObjectCommand(params));
            return { item, data };
        } catch (err) {
            console.log(err, (err as Error).stack);
            throw err;
        }
    }

    async versions(item: string, versionStart: string, bucket: string): Promise<{ item: string; data: any }> {

        const  params = { Bucket: bucket, Prefix: item, MaxKeys: 2 };

        console.log(`My Params - ${JSON.stringify(params)}`);
        try {
            const data = await this.s3.send(new ListObjectVersionsCommand(params));
            return { item, data };
        } catch (err) {
            console.log(err, (err as Error).stack);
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
        } catch (err) {
            console.error('Error in Posting  Event - ' + err);
            throw new Error('Post  Message Failed. ' + err);
        }
    }


    async postSNSMessage(topicArn: string, message: any): Promise<any> {
        let messageBody = message instanceof Object ? JSON.stringify(message) : message;
        const params = { Message: messageBody, TopicArn: topicArn };
        try {
            const result = await this.sns.send(new PublishCommand(params));
            return result;
        } catch (err) {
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

        } catch (err) {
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
        } catch (err) {
            console.error(err);
            throw err;
        }
    }

    async invokeImageModel(params: ImageGenerationParams, modelId: string): Promise<{ data: Buffer }> {
        console.log(`Invoking image model ${modelId} with params:`, params);
        
        // Format the request payload for the Titan Image Generator
        const payload = {
            taskType: "TEXT_IMAGE",
            textToImageParams: {
                text: params.prompt,
                negativeText: params.negativePrompt || "",
            },
            imageGenerationConfig: {
                numberOfImages: 1,
                height: parseInt(params.size.split('x')[1]) || 512,
                width: parseInt(params.size.split('x')[0]) || 512,
                cfgScale: params.cfgScale || 9.0,
                seed: Math.floor(Math.random() * 1000000),
                quality: "standard"
            }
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
            
            // Extract the base64 image data from the response
            const base64Image = responseBody.images[0];
            
            // Convert base64 to buffer
            const imageBuffer = Buffer.from(base64Image, 'base64');
            
            return { data: imageBuffer };
        } catch (err) {
            console.error("Error invoking image model:", err);
            throw err;
        }
    }
    
    async saveImage(item: string, imageData: Buffer, bucket: string): Promise<any> {
        if (item.indexOf('/') === 0) item = item.substring(1);
        console.log(`Saving image to Bucket ${bucket} with Key ${item}`);
        
        const params = { 
            Bucket: bucket, 
            Key: item, 
            Body: imageData, 
            ContentType: 'image/png' 
        };
        
        try {
            const command = new PutObjectCommand(params);
            const result = await this.s3.send(command);
            console.log("Image saved successfully:", result);
            return result;
        } catch (err) {
            console.error("Error saving image:", err);
            throw err;
        }
    }
}

export default AWSDAO;