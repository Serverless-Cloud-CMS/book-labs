import AWSDAO from "/opt/nodejs/AWSDAO.js";
import {AWSCredentials, IDataAccessObject, ImageGenerationParams} from "/opt/nodejs/IDataAccessObject.js";
import {
    DeleteItemCommand,
    DynamoDBClient,
    GetItemCommand,
    PutItemCommand,
    QueryCommand
} from "@aws-sdk/client-dynamodb";
import logger from "/opt/nodejs/Logger.js";


export interface DBQuery {
    key: "Category"|"Id";
    table: string;
    value: string;
}

export interface DBItem {
    table: string;
    item: any;
}

export interface DBResult extends DBQuery{
    data: any;
}
export class DynamoAWSDAO implements IDataAccessObject<DBQuery, DBItem, DBResult>{

    db: DynamoDBClient;
    s3dao: AWSDAO;

    constructor(aws?: AWSCredentials) {
        this.s3dao = new AWSDAO(aws);
        if (aws != null) {
            this.db = new DynamoDBClient({region: aws.region, credentials: aws.credentials});
        } else {
            this.db = new DynamoDBClient();
        }
    }

    setDBToLocal(host:string){
        this.db = new DynamoDBClient({endpoint: host});
    }

    async get(query: DBQuery): Promise<DBResult> {

        if (query.key === "Id") {
            const params = { TableName: query.table, Key: { Id: { S: query.value } } };
            try {
                // @ts-ignore
                const data = await this.db.send(new GetItemCommand(params));
                logger.debug('Got From Table ' + JSON.stringify(data));
                return {data, key: query.key, table: query.table, value: query.value};
            } catch (err) {
                logger.error(err);
                throw err;
            }
        }else {
            return this.list(query);
        }

    }

    async list(query: DBQuery): Promise<DBResult> {
        const params = {
            ExpressionAttributeValues: { ':v1': { S: query.value } },
            TableName: query.table,
            KeyConditionExpression: query.key + ' = :v1',
            IndexName: 'GSTypeIndex'
        };
        try {
            const data = await this.db.send(new QueryCommand(params));
            return {data, key: query.key, table: query.table, value: query.value};
        } catch (err) {
            logger.error(err);
            throw err;
        }
    }

    async save(target: DBItem): Promise<any> {
        const params = { TableName: target.table, Item: target.item, ReturnConsumedCapacity: "TOTAL" };
        try {
            // @ts-ignore
            const result = await this.db.send(new PutItemCommand(params));
            return result;
        } catch (err) {
            logger.error(err);
            throw err;
        }
    }

    async delete(query: DBQuery): Promise<any> {
        const params = { TableName: query.table, Key: { Id: { S: query.value } } };
        try {
            const result = await this.db.send(new DeleteItemCommand(params));
            return result;
        } catch (err) {
            logger.error(err);
            throw err;
        }
    }

    // Pass Through methods
    async copy(src_item: string, target_item: string, src_bucket: string, target_bucket: string): Promise<any> {
        this.s3dao.copy(src_item, target_item, src_bucket, target_bucket);
    }

    async describe(item: string, bucket: string): Promise<{ item: string; data: any }> {
        return this.s3dao.describe(item, bucket);
    }

    async invokeImageModel(params: ImageGenerationParams, modelId: string): Promise<{ data: Buffer }> {
        return this.s3dao.invokeImageModel(params, modelId);
    }

    async invokeModel(prompt: string, modelId: string): Promise<string> {
        return this.s3dao.invokeModel(prompt, modelId);
    }

    async postEvent(messageBody: any, eventEndPoint: string): Promise<any> {
        return this.s3dao.postEvent(messageBody, eventEndPoint);
    }

    async responseDataToJSON(data: any): Promise<any> {
        return this.s3dao.responseDataToJSON(data);
    }

    async saveImage(item: string, imageData: Buffer, bucket: string): Promise<any> {
        return this.s3dao.saveImage(item,imageData, bucket);
    }

    async versions(item: string, versionStart: string, bucket: string): Promise<{ item: string; data: any }> {
        return this.s3dao.versions(item, versionStart, bucket);
    }

}