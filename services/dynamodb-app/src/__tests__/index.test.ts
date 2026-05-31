import { contentIndex, viewCatalog, catalogUpdate } from '../index';
import { S3Event, APIGatewayProxyEventV2 } from 'aws-lambda';
import DynamoCatalogSvc from '../DynamoCatalogSvc';
import { EventBuilder } from '/opt/nodejs/EventBuilder.js';
import { AWSDAO } from '/opt/nodejs/AWSDAO.js';
import logger from '/opt/nodejs/Logger.js';
import config from '../config';
import fs from 'fs';

jest.mock('../DynamoCatalogSvc');
jest.mock('/opt/nodejs/EventBuilder.js');
jest.mock('/opt/nodejs/AWSDAO.js');
jest.mock('../DynamoAWSDAO');
jest.mock('/opt/nodejs/Logger.js');
jest.mock('../config', () => ({
    __esModule: true,
    default: {
        publish_config: { bucket: 'test-bucket', prefix: 'ready-to-publish/' },
        site_config: { bucket: 'site-bucket', content_prefix: 'data/', media_prefix: 'data/images/', album_prefix: 'data/songs/' },
        catalog_table: 'test-catalog-table',
        index_complete_notification_source: 'test-source',
        index_complete_notification_eventbus: 'test-bus',
        index_type: 'test',
        media_config: { song: 'songs', image: 'images' },
        AIEnabled: false,
        local_db_host: '',
        use_local_db: false
    }
}));

describe('contentIndex Handler', () => {
    let mockCatalogService: any;
    let mockEventObj: any;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockEventObj = {
            key: 'test-key',
            bucket: 'test-bucket',
            delete: false
        };

        mockCatalogService = {
            index: jest.fn().mockResolvedValue({ status: 'success' })
        };

        (EventBuilder.init as jest.Mock) = jest.fn().mockReturnValue(mockEventObj);
        (DynamoCatalogSvc as jest.MockedClass<typeof DynamoCatalogSvc>).mockImplementation(() => mockCatalogService);
    });

    test('should successfully index content from S3 event', async () => {
        const s3Event: S3Event = JSON.parse(
            fs.readFileSync('../shared/events/s3_event.json', { encoding: 'utf8' })
        );
        s3Event.Records[0].s3.object.key = 'ready-to-publish/test_post.json';

        const result = await contentIndex(s3Event);

        expect(EventBuilder.init).toHaveBeenCalledWith(s3Event);
        expect(DynamoCatalogSvc).toHaveBeenCalledWith(mockEventObj);
        expect(mockCatalogService.index).toHaveBeenCalledTimes(1);
        expect(result).toHaveProperty('ContentIndexStatus', 'Catalog Index Success');
        expect(result).toHaveProperty('eventObjKey', 'test-key');
    });

    test('should handle errors during indexing', async () => {
        const s3Event: S3Event = JSON.parse(
            fs.readFileSync('../shared/events/s3_event.json', { encoding: 'utf8' })
        );
        
        mockCatalogService.index.mockRejectedValue(new Error('Index failed'));

        await expect(contentIndex(s3Event)).rejects.toThrow('Catalog Index Failed with, err');
        expect(logger.error).toHaveBeenCalled();
    });

    test('should return event with success status', async () => {
        const s3Event: S3Event = JSON.parse(
            fs.readFileSync('../shared/events/s3_event.json', { encoding: 'utf8' })
        );

        const result = await contentIndex(s3Event);

        expect(result).toMatchObject({
            ...s3Event,
            ContentIndexStatus: 'Catalog Index Success',
            eventObjKey: 'test-key'
        });
    });
});

describe('viewCatalog Handler', () => {
    let mockCatalogService: any;

    beforeEach(() => {
        jest.clearAllMocks();

        mockCatalogService = {
            getSiteData: jest.fn().mockResolvedValue({
                site: { title: 'Serverless CMS', version: '0.4.0' },
                library: { catalogData: {} }
            }),
            getCatalogData: jest.fn().mockResolvedValue({
                header: { title: 'Blog', description: 'My Blog', id: 'blog', image: 'data/images/blog/blog.jpg' },
                catalogList: { catalog: {} }
            })
        };

        (DynamoCatalogSvc as jest.MockedClass<typeof DynamoCatalogSvc>).mockImplementation(() => mockCatalogService);
    });

    test('should return site data when type is "site"', async () => {
        const event: APIGatewayProxyEventV2 = {
            queryStringParameters: { type: 'site' }
        } as any;

        const result = await viewCatalog(event) as Record<string, any>;

        expect(DynamoCatalogSvc).toHaveBeenCalled();
        expect(mockCatalogService.getSiteData).toHaveBeenCalled();
        expect(mockCatalogService.getCatalogData).not.toHaveBeenCalled();
        expect(result.statusCode).toBe(200);
        expect(result.body).toContain('Serverless CMS');
    });

    test('should return catalog data with header when type is not "site"', async () => {
        const event: APIGatewayProxyEventV2 = {
            queryStringParameters: { type: 'blog' }
        } as any;

        const result = await viewCatalog(event) as Record<string, any>;

        expect(DynamoCatalogSvc).toHaveBeenCalled();
        expect(mockCatalogService.getCatalogData).toHaveBeenCalledWith('blog');
        expect(mockCatalogService.getSiteData).not.toHaveBeenCalled();
        expect(result.statusCode).toBe(200);
        expect(result.body).toContain('Blog');
        expect(result.body).toContain('My Blog');
    });

    test('should default to "site" type when no query parameters', async () => {
        const event: APIGatewayProxyEventV2 = {} as any;

        const result = await viewCatalog(event) as Record<string, any>;

        expect(mockCatalogService.getSiteData).toHaveBeenCalled();
        expect(mockCatalogService.getCatalogData).not.toHaveBeenCalled();
        expect(result.statusCode).toBe(200);
    });

    test('should handle errors and return 500 status', async () => {
        const event: APIGatewayProxyEventV2 = {
            queryStringParameters: { type: 'site' }
        } as any;

        mockCatalogService.getSiteData.mockRejectedValue(new Error('Database error'));

        const result = await viewCatalog(event) as Record<string, any>;

        expect(logger.error).toHaveBeenCalled();
        expect(result.statusCode).toBe(500);
        expect(result.body).toBe('An Error has occurred');
    });

    test('should include CORS headers in response', async () => {
        const event: APIGatewayProxyEventV2 = {
            queryStringParameters: { type: 'site' }
        } as any;

        const result = await viewCatalog(event) as Record<string, any>;

        expect(result.headers).toBeDefined();
        expect(result.headers!['Access-Control-Allow-Origin']).toBe('*');
        expect(result.headers!['Access-Control-Allow-Methods']).toBe('OPTIONS,GET');
        expect(result.headers!['x-custom-header']).toBe('Example Blog Header');
    });
});

describe('catalogUpdate Handler', () => {
    let mockCatalogService: any;
    let mockGenericEventObject: any;

    beforeEach(() => {
        jest.clearAllMocks();

        mockCatalogService = {
            updateCatalog: jest.fn().mockResolvedValue({
                catalogId: 'test-catalog',
                catalogTitle: 'Test Catalog',
                catalogPath: 'data/catalog/site-data?type=test-catalog',
                status: 'Catalog updated successfully'
            })
        };

        (DynamoCatalogSvc as jest.MockedClass<typeof DynamoCatalogSvc>).mockImplementation(() => mockCatalogService);
    });

    test('should successfully update catalog from event object', async () => {
        const event = {
            detail: {
                catalog_id: 'blog',
                catalog_title: 'My Blog',
                catalog_description: 'A test blog',
                catalog_image_key: 'images/blog.jpg'
            }
        };

        const result = await catalogUpdate(event);

        expect(DynamoCatalogSvc).toHaveBeenCalled();
        expect(mockCatalogService.updateCatalog).toHaveBeenCalledWith(
            'blog',
            'My Blog',
            'A test blog',
            'images/blog.jpg'
        );
        expect(result).toHaveProperty('status', 'Catalog update processed successfully');
        expect(result).toHaveProperty('catalogId', 'blog');
        expect(result).toHaveProperty('results');
    });

    test('should handle event as string and parse it', async () => {
        const eventString = JSON.stringify({
            detail: {
                catalog_id: 'news',
                catalog_title: 'News',
                catalog_description: 'Latest news',
                catalog_image_key: 'images/news.jpg'
            }
        });

        const result = await catalogUpdate(eventString);

        expect(mockCatalogService.updateCatalog).toHaveBeenCalledWith(
            'news',
            'News',
            'Latest news',
            'images/news.jpg'
        );
        expect(result).toHaveProperty('status', 'Catalog update processed successfully');
    });

    test('should handle errors during catalog update', async () => {
        const event = {
            detail: {
                catalog_id: 'blog',
                catalog_title: 'My Blog',
                catalog_description: 'A test blog',
                catalog_image_key: 'images/blog.jpg'
            }
        };

        mockCatalogService.updateCatalog.mockRejectedValue(new Error('Update failed'));

        await expect(catalogUpdate(event)).rejects.toThrow('Catalog Update Failed with: Error: Update failed');
        expect(logger.error).toHaveBeenCalled();
    });

    test('should extract all catalog details from event', async () => {
        const event = {
            detail: {
                catalog_id: 'tutorials',
                catalog_title: 'Tutorials',
                catalog_description: 'Step by step guides',
                catalog_image_key: 'images/tutorials.jpg'
            }
        };

        await catalogUpdate(event);

        expect(mockCatalogService.updateCatalog).toHaveBeenCalledWith(
            'tutorials',
            'Tutorials',
            'Step by step guides',
            'images/tutorials.jpg'
        );
    });

    test('should return complete result with catalogId and results', async () => {
        const event = {
            detail: {
                catalog_id: 'projects',
                catalog_title: 'Projects',
                catalog_description: 'Portfolio projects',
                catalog_image_key: 'images/projects.jpg'
            }
        };

        const mockResults = {
            catalogId: 'projects',
            catalogTitle: 'Projects',
            catalogPath: 'data/catalog/site-data?type=projects',
            status: 'Catalog updated successfully'
        };

        mockCatalogService.updateCatalog.mockResolvedValue(mockResults);

        const result = await catalogUpdate(event);

        expect(result.catalogId).toBe('projects');
        expect(result.results).toEqual(mockResults);
        expect(result.status).toBe('Catalog update processed successfully');
    });
});
