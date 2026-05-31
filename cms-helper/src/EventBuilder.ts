import {S3Event} from "aws-lambda";
import logger from './Logger.js';

export interface EventObject {
    key: string;
    bucket: string;
    delete: boolean;
    name: string;
    event: any | undefined;
    ai_generated: boolean | false
}

export class EventBuilder {
    static init(event: any): EventObject {
        if ("detail-type" in event) {
            //Event Bridge
            const obj = event.detail.transform.post;
            const key = obj.key;
            const bucket = obj.bucket;
            let deletionEvent = false;
            const name = event.detail.transform.event;
            if (name.indexOf("delete") >= 0) {
                deletionEvent = true;
            }

            return new GenericEventObject(name, key, bucket, deletionEvent);
        }
        else if ("source" in event||"transform" in event) {
            //Event Bridge
            const obj = event.transform.post;
            const key = obj.key;
            const bucket = obj.bucket;
            let deletionEvent = false;
            const name = event.transform.event;
            if (name.indexOf("ObjectRemoved") >= 0) {
                deletionEvent = true;
            }

            return new GenericEventObject(name, key, bucket, deletionEvent);
        }else if ("Records" in event) {

            return new PublishEvent(event);
        }

        return new GenericEventObject("unknown", "", "", false);
    }
}


export class GenericEventObject implements EventObject{
    data: any;
    event: any;
    ai_generated: boolean;
    key: string;
    bucket: string;
    delete: boolean;
    name: string;

    constructor(name: string, key: string, bucket: string, deleteEvent : boolean,ai_generated: boolean = false) {
        this.name = name;
        this.key = key;
        this.bucket = bucket;
        this.delete = deleteEvent;
        this.data = {};
        this.event = {};
        this.ai_generated = ai_generated;
    }

}

export class PublishEvent implements EventObject{

    private data: S3Event;

    constructor(event: S3Event) {
        this.data = event;
    }

    get key(): string {
        return this.data.Records[0].s3.object.key;
    }

    get bucket(): string {
        return this.data.Records[0].s3.bucket.name;
    }

    get delete(): boolean {
        return this.data.Records[0].eventName === "ObjectRemoved:Delete";
    }

    get event(): any {
        return this.data;
    }

    get ai_generated(): boolean {
        return false;
    }

    get name() {
        return "S3Event"
    }

}