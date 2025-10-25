import fs from 'fs';
import { S3Event } from 'aws-lambda';
import { EventBuilder, GenericEventObject, PublishEvent } from '../EventBuilder';

describe('EventBuilder', () => {
    const TESTKEY = "mytestkey";
    const TESTBUCKET = "mybucket";

    test('S3 Event Put Object', () => {
        // Load S3 event sample
        let event_sample = JSON.parse(fs.readFileSync('src/__tests__/events/s3_event.json', {encoding: 'utf8'}));
        event_sample.Records[0].s3.object.key = TESTKEY;
        event_sample.Records[0].s3.bucket.name = TESTBUCKET;
        event_sample.Records[0].eventName = "ObjectCreated:Put";

        // Initialize event object
        const eventObj = EventBuilder.init(event_sample);

        // Verify properties
        expect(eventObj.key).toBe(TESTKEY);
        expect(eventObj.bucket).toBe(TESTBUCKET);
        expect(eventObj.delete).toBe(false);
        expect(eventObj.name).toBe("S3Event");
        expect(eventObj.event).toEqual(event_sample);
    });

    test('S3 Event Delete Object', () => {
        // Load S3 event sample
        let event_sample = JSON.parse(fs.readFileSync('src/__tests__/events/s3_event.json', {encoding: 'utf8'}));
        event_sample.Records[0].s3.object.key = TESTKEY;
        event_sample.Records[0].s3.bucket.name = TESTBUCKET;
        event_sample.Records[0].eventName = "ObjectRemoved:Delete";

        // Initialize event object
        const eventObj = EventBuilder.init(event_sample);

        // Verify properties
        expect(eventObj.key).toBe(TESTKEY);
        expect(eventObj.bucket).toBe(TESTBUCKET);
        expect(eventObj.delete).toBe(true);
        expect(eventObj.name).toBe("S3Event");
        expect(eventObj.event).toEqual(event_sample);
    });

    test('Step Event Put Object', () => {
        // Load Step Function event sample
        let step_function_event = JSON.parse(fs.readFileSync('src/__tests__/events/indexing_event.json', {encoding: 'utf8'}));

        step_function_event.transform.post.key = TESTKEY;
        step_function_event.transform.post.bucket = TESTBUCKET;
        step_function_event.transform.post.name = "PutObject";

        // Initialize event object
        const eventObj = EventBuilder.init(step_function_event);

        // Verify properties
        expect(eventObj.key).toBe(TESTKEY);
        expect(eventObj.bucket).toBe(TESTBUCKET);
        expect(eventObj.delete).toBe(false);
        expect(eventObj.name).toBe(step_function_event.transform.event);
    });

    test('EventBridge Event', () => {
        // Create EventBridge event sample
        const eventbridge_event = {
            "detail-type": "Content Transform",
            "detail": {
                "transform": {
                    "post": {
                        "key": TESTKEY,
                        "bucket": TESTBUCKET
                    },
                    "event": "delete" // Using "delete" keyword to trigger deletionEvent flag
                }
            }
        };

        // Initialize event object
        const eventObj = EventBuilder.init(eventbridge_event);

        // Verify properties
        expect(eventObj.key).toBe(TESTKEY);
        expect(eventObj.bucket).toBe(TESTBUCKET);
        expect(eventObj.delete).toBe(true); // Should be true when name has "delete"
        expect(eventObj.name).toBe(eventbridge_event.detail.transform.event);
    });

    test('Alternate Indexing Event Format', () => {
        // Load alternate indexing event sample
        let event_sample = JSON.parse(fs.readFileSync('src/__tests__/events/indexing_event2.json', {encoding: 'utf8'}));
        
        // Add transform structure to match the format expected by EventBuilder.init
        event_sample.transform = {
            event: "PutObject",
            post: {
                key: TESTKEY,
                bucket: TESTBUCKET
            }
        };

        // Initialize event object
        const eventObj = EventBuilder.init(event_sample);

        // Verify properties
        expect(eventObj.key).toBe(TESTKEY);
        expect(eventObj.bucket).toBe(TESTBUCKET);
        expect(eventObj.delete).toBe(false);
        expect(eventObj.name).toBe(event_sample.transform.event);
    });

    test('Unknown Event Type', () => {
        // Create an unknown event type
        const unknown_event = {
            some: "random",
            data: "structure"
        };

        // Initialize event object
        const eventObj = EventBuilder.init(unknown_event);

        // Verify properties of the default event object
        expect(eventObj.key).toBe("");
        expect(eventObj.bucket).toBe("");
        expect(eventObj.delete).toBe(false);
        expect(eventObj.name).toBe("unknown");
    });
});

describe('GenericEventObject', () => {
    const TEST_NAME = "TestEvent";
    const TEST_KEY = "test/key.json";
    const TEST_BUCKET = "test-bucket";
    
    test('Constructor sets proper values', () => {
        // Create GenericEventObject
        const genericEvent = new GenericEventObject(TEST_NAME, TEST_KEY, TEST_BUCKET, false);
        
        // Verify properties
        expect(genericEvent.name).toBe(TEST_NAME);
        expect(genericEvent.key).toBe(TEST_KEY);
        expect(genericEvent.bucket).toBe(TEST_BUCKET);
        expect(genericEvent.delete).toBe(false);
        expect(genericEvent.ai_generated).toBe(false);
    });
    
    test('Constructor with ai_generated flag', () => {
        // Create GenericEventObject with ai_generated flag
        const genericEvent = new GenericEventObject(TEST_NAME, TEST_KEY, TEST_BUCKET, true, true);
        
        // Verify properties
        expect(genericEvent.delete).toBe(true);
        expect(genericEvent.ai_generated).toBe(true);
    });
    
    test('Data and event properties initialized as empty objects', () => {
        // Create GenericEventObject
        const genericEvent = new GenericEventObject(TEST_NAME, TEST_KEY, TEST_BUCKET, false);
        
        // Verify data and event are initialized as empty objects
        expect(genericEvent.data).toEqual({});
        expect(genericEvent.event).toEqual({});
    });
});

describe('PublishEvent', () => {
    const TEST_KEY = "test/key.json";
    const TEST_BUCKET = "test-bucket";
    
    test('Correctly parses S3 event from JSON file', () => {
        // Load S3 event from file (already verified in other tests)
        let s3Event = JSON.parse(fs.readFileSync('src/__tests__/events/s3_event.json', {encoding: 'utf8'})) as S3Event;
        s3Event.Records[0].s3.object.key = TEST_KEY;
        s3Event.Records[0].s3.bucket.name = TEST_BUCKET;
        s3Event.Records[0].eventName = "ObjectCreated:Put";
        
        // Create PublishEvent
        const publishEvent = new PublishEvent(s3Event);
        
        // Verify properties
        expect(publishEvent.key).toBe(TEST_KEY);
        expect(publishEvent.bucket).toBe(TEST_BUCKET);
        expect(publishEvent.delete).toBe(false);
        expect(publishEvent.name).toBe("S3Event");
        expect(publishEvent.ai_generated).toBe(false);
        expect(publishEvent.event).toEqual(s3Event);
    });
    
    test('Correctly identifies deletion event', () => {
        // Load S3 event from file and modify it
        let s3DeleteEvent = JSON.parse(fs.readFileSync('src/__tests__/events/s3_event.json', {encoding: 'utf8'})) as S3Event;
        s3DeleteEvent.Records[0].s3.object.key = TEST_KEY;
        s3DeleteEvent.Records[0].s3.bucket.name = TEST_BUCKET;
        s3DeleteEvent.Records[0].eventName = "ObjectRemoved:Delete";
        
        // Create PublishEvent
        const publishEvent = new PublishEvent(s3DeleteEvent);
        
        // Verify delete property is true for deletion event
        expect(publishEvent.delete).toBe(true);
    });
});