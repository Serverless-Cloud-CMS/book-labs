import DynamoCatalogSvc from '../DynamoCatalogSvc';
import { AWSDAO } from '/opt/nodejs/AWSDAO.js';
import { CMSPublisher } from '/opt/nodejs/CMSPublisher.js';
import {CatalogItem, SiteMenu} from '/opt/nodejs/SiteMenu.js';
import { EventObject } from '/opt/nodejs/EventBuilder.js';
import { CatalogEntry } from '/opt/nodejs/CatalogEntry.js';
import logger from '/opt/nodejs/Logger.js';
import config from '../config';
import fs from 'fs';
import {DynamoAWSDAO} from "../DynamoAWSDAO";

jest.mock('/opt/nodejs/AWSDAO.js');
jest.mock('../DynamoAWSDAO');
jest.mock('/opt/nodejs/CMSPublisher.js');
jest.mock('/opt/nodejs/Logger.js');
jest.mock('../config', () => ({
    __esModule: true,
    default: {
        publish_config: { bucket: 'test-publish-bucket', prefix: 'ready-to-publish/' },
        site_config: { bucket: 'test-site-bucket', content_prefix: 'data/', media_prefix: 'data/images/', album_prefix: 'data/songs/' },
        catalog_table: 'test-catalog-table',
        index_complete_notification_source: 'test-source',
        index_complete_notification_eventbus: 'test-event-bus',
        index_type: 'test',
        media_config: { song: 'songs', image: 'images' },
        AIEnabled: false,
        local_db_host: '',
        use_local_db: false
    }
}));

describe('DynamoCatalogSvc', () => {
    let mockDao: any;
    let mockDBDao: any;
    let mockPublisher: any;
    let mockEventObj: EventObject;
    let catalogService: DynamoCatalogSvc;

    beforeEach(() => {
        jest.clearAllMocks();

        mockDao = {
            get: jest.fn(),
            copy: jest.fn(),
            delete: jest.fn(),
            describe: jest.fn(),
            responseDataToJSON: jest.fn(),
            postEvent: jest.fn(),
            invokeModel: jest.fn()
        };

        mockDBDao = {
            get: jest.fn(),
            copy: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
            setDBToLocal: jest.fn()
        };

        mockPublisher = {
            publishContent: jest.fn(),
            removeContent: jest.fn()
        };

        mockEventObj = {
            key: 'ready-to-publish/test_post.json',
            bucket: 'test-bucket',
            delete: false,
            hasMetaData: jest.fn().mockReturnValue(false),
            addS3MetaData: jest.fn()
        } as any;

        (AWSDAO as jest.MockedClass<typeof AWSDAO>).mockImplementation(() => mockDao);
        (DynamoAWSDAO as jest.MockedClass<typeof DynamoAWSDAO>).mockImplementation(() => mockDBDao);
        (CMSPublisher as jest.MockedClass<typeof CMSPublisher>).mockImplementation(() => mockPublisher);
    });

    describe('Constructor', () => {
        test('should create instance with provided DAO', () => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
            expect(catalogService).toBeInstanceOf(DynamoCatalogSvc);
        });

        test('should create instance with default AWSDAO when not provided', () => {
            catalogService = new DynamoCatalogSvc(mockEventObj);
            expect(AWSDAO).toHaveBeenCalled();
        });

        test('should set DB to local when DYNAMODBHOST env var is set', () => {
            process.env.DYNAMODBHOST = 'http://localhost:8000';
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
            expect(mockDBDao.setDBToLocal).toHaveBeenCalledWith('http://localhost:8000');
            delete process.env.DYNAMODBHOST;
        });
    });

    describe('index', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
        });

        test('should publish content when delete is false', async () => {
            const mockResult = {
                post: {
                    pageHeader: {
                        id: 'post123',
                        published_data: {
                            id: 'version123',
                            key: 'data/posts/post123.json'
                        },
                        src: 'data/posts/post123.json'
                    },
                    key: 'ready-to-publish/test_post.json'
                },
                catalogEntry: {
                    src: 'data/catalog/blog/post123.json'
                }
            };

            mockPublisher.publishContent.mockResolvedValue(mockResult);
            mockDao.postEvent.mockResolvedValue({ status: 'success' });

            const result = await catalogService.index();

            expect(mockPublisher.publishContent).toHaveBeenCalledWith(mockEventObj.key, expect.any(Boolean));
            expect(mockDao.postEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    post_id: 'post123',
                    post_key: 'ready-to-publish/test_post.json',
                    post_srcVersion: 'version123'
                }),
                expect.any(String)
            );
        });

        test('should remove content when delete is true', async () => {
            mockEventObj.delete = true;
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);

            mockPublisher.removeContent.mockResolvedValue({ status: 'removed' });

            await catalogService.index();

            expect(mockPublisher.removeContent).toHaveBeenCalledWith(mockEventObj.key);
            expect(mockPublisher.publishContent).not.toHaveBeenCalled();
        });

        test('should handle errors during indexing', async () => {
            mockPublisher.publishContent.mockRejectedValue(new Error('Publish failed'));

            await expect(catalogService.index()).rejects.toThrow('Publish failed');
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe('updateCatalog', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);

        });

        test('should update catalog with all details', async () => {

            console.log("here");
            const mockSiteData = {data:{ Items: [] }};
            mockDBDao.get.mockResolvedValue(mockSiteData);
            mockDBDao.save.mockResolvedValue({ status: 'success' });
            mockDao.copy.mockResolvedValue({ status: 'copied' });

            const result = await catalogService.updateCatalog(
                'blog',
                'My Blog',
                'A blog about tech',
                'images/catalog/blog.jpg'
            );

            expect(mockDBDao.get).toHaveBeenCalledWith( {"key": "Category", "table": "test-catalog-table", "value": "site"});
            expect(mockDBDao.save).toHaveBeenCalledTimes(2);
            expect(mockDao.copy).toHaveBeenCalledWith(
                'images/catalog/blog.jpg',
                expect.stringContaining('blog'),
                expect.any(String),
                expect.any(String)
            );
            expect(result).toHaveProperty('catalogId', 'blog');
            expect(result).toHaveProperty('status', 'Catalog updated successfully');
        });

        test('should handle catalog without image', async () => {
            mockDBDao.get.mockResolvedValue({data:{ Items: [] }});
            mockDBDao.save.mockResolvedValue({ status: 'success' });

            const result = await catalogService.updateCatalog(
                'news',
                'News',
                'Latest news',
                ''
            );

            expect(mockDBDao.copy).not.toHaveBeenCalled();
            expect(mockDBDao.save).toHaveBeenCalledTimes(2);
            expect(result.catalogId).toBe('news');
        });

        test('should handle errors during catalog update', async () => {
            mockDBDao.get.mockRejectedValue(new Error('Database error'));

            await expect(
                catalogService.updateCatalog('blog', 'Blog', 'Description', 'image.jpg')
            ).rejects.toThrow('Database error');
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe('getPost', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
        });

        test('should retrieve and parse post data', async () => {
            const mockPostData = { title: 'Test Post', content: 'Content' };
            mockDao.get.mockResolvedValue({ Body: Buffer.from(JSON.stringify(mockPostData)) });
            mockDao.responseDataToJSON.mockResolvedValue(mockPostData);

            const result = await catalogService.getPost('data/posts/post123.json');

            expect(mockDao.get).toHaveBeenCalledWith({"bucket": "test-publish-bucket", "key": "data/posts/post123.json"});
            expect(mockDao.responseDataToJSON).toHaveBeenCalled();
            expect(result).toEqual(mockPostData);
        });
    });

    describe('getPublishedObject', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
        });

        test('should retrieve and parse published object data', async () => {
            const mockData = { pageHeader: {}, content: [] };
            mockDao.get.mockResolvedValue({ Body: Buffer.from(JSON.stringify(mockData)) });
            mockDao.responseDataToJSON.mockResolvedValue(mockData);

            const result = await catalogService.getPublishedObject('data/content/page.json');

            expect(mockDao.get).toHaveBeenCalledWith({"bucket": "test-publish-bucket", "key": "data/content/page.json"});
            expect(result).toEqual(mockData);
        });
    });

    describe('Prefix and Config Methods', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
        });

        test('getPrefix should return content prefix', () => {
            const result = catalogService.getPrefix();
            expect(result).toBeDefined();
        });

        test('getMediaPrefix should return media prefix', () => {
            const result = catalogService.getMediaPrefix();
            expect(result).toBeDefined();
        });

        test('getMediaConfig should return media config', () => {
            const result = catalogService.getMediaConfig();
            expect(result).toBeDefined();
        });

        test('getCatalogPrefix should return catalog prefix', () => {
            const result = catalogService.getCatalogPrefix();
            expect(result).toBeDefined();
        });
    });

    describe('Content and Media Operations', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
        });

        test('removeCatalogedContent should delete content', async () => {
            mockDBDao.delete.mockResolvedValue({ status: 'deleted' });

            await catalogService.removeCatalogedContent('data/posts/post123.json');

            expect(mockDBDao.delete).toHaveBeenCalledWith({"table": "test-catalog-table", "value": "data/posts/post123.json", key:"Id"});
        });

        test('removeCatalogedMedia should delete media', async () => {
            mockDao.delete.mockResolvedValue({ status: 'deleted' });

            await catalogService.removeCatalogedMedia('media/images/image.jpg');

            expect(mockDao.delete).toHaveBeenCalledWith({"bucket": "test-site-bucket", "key": "media/images/image.jpg"});
        });

        test('catalogContent should copy content', async () => {
            mockDao.copy.mockResolvedValue({ status: 'copied' });

            await catalogService.catalogContent('data/content/page.json');

            expect(mockDao.copy).toHaveBeenCalledWith(
                mockEventObj.key,
                'data/content/page.json',
                mockEventObj.bucket,
                expect.any(String)
            );
        });

        test('catalogMedia should copy media', async () => {
            mockDao.copy.mockResolvedValue({ status: 'copied' });

            await catalogService.catalogMedia('source/image.jpg', 'target/image.jpg');

            expect(mockDao.copy).toHaveBeenCalledWith(
                'source/image.jpg',
                'target/image.jpg',
                expect.any(String),
                expect.any(String)
            );
        });
    });

    describe('Catalog Item Operations', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao, mockDBDao);
        });

        // test('addSiteCategory should save category to table', async () => {
        //     mockDao.saveDbItem.mockResolvedValue({ status: 'success' });
        //
        //     await catalogService.addSiteCategory('news');
        //
        //     expect(mockDao.saveDbItem).toHaveBeenCalledWith(
        //         expect.objectContaining({
        //             Id: { S: 'news' },
        //             Category: { S: 'site' }
        //         }),
        //         expect.any(String)
        //     );
        // });

        test('addCatalogItem should save catalog entry', async () => {
            mockDBDao.save.mockResolvedValue({ status: 'success' });

            const mockCatalogEntry: CatalogEntry = {
                id: 'post123',
                title: 'Test Post',
                src: 'data/posts/post123.json',
                postdate: '2025-10-30',
                categories: ['blog'],
                author: 'Author',
                template: 'basic',
                srcVersion: 'v1',
                content: { text: 'Content' },
                teaserMedia: []
            } as any;

            await catalogService.addCatalogItem(mockCatalogEntry, 'blog');

            expect(mockDBDao.save).toHaveBeenCalled();
        });

        test('removeCatalogItem should delete item from table', async () => {
            mockDBDao.delete.mockResolvedValue({ status: 'deleted' });

            await catalogService.removeCatalogItem('post123');

            expect(mockDBDao.delete).toHaveBeenCalledWith({value:'post123', table:"test-catalog-table", key:"Id"});
        });
    });

    describe('Catalog Retrieval', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao, mockDBDao);
        });

        test('getCatalogHeader should retrieve and transform header', async () => {
            const mockData = {
                Items: [{
                    Id: { S: 'blog_header' },
                    Title: { S: 'Blog' },
                    Category: { S: 'header' },
                    PostDate: { N: '1234567890' },
                    Content: { S: '{}' },
                    Source: { S: 'data/blog_header' },
                    Author: { S: 'System' },
                    PostTemplate: { S: 'header' },
                    MediaTeaser: { L: [] }
                }]
            };
            mockDBDao.get.mockResolvedValue({data:mockData});

            const result = await catalogService.getCatalogHeader('blog');

            expect(mockDBDao.get).toHaveBeenCalledWith({"key": "Category", "table": "test-catalog-table", "value": "blog_header"});
            expect(result).toBeDefined();
            expect(result).toHaveProperty('catalog');
        });

        test('getCatalog should retrieve catalog items', async () => {
            const mockData = {
                Items: [{
                    Id: { S: 'post123' },
                    Title: { S: 'Test Post' },
                    Category: { S: 'blog' },
                    PostDate: { N: '1234567890' },
                    Content: { S: '{}' },
                    Source: { S: 'data/posts/post123.json' },
                    Author: { S: 'Author' },
                    PostTemplate: { S: 'basic' },
                    MediaTeaser: { L: [] }
                }]
            };
            mockDBDao.get.mockResolvedValue({data:mockData});

            const result = await catalogService.getCatalog('blog');

            expect(mockDBDao.get).toHaveBeenCalledWith({"key": "Category", "table": "test-catalog-table", "value": "blog"});
            expect(result).toBeDefined();
        });
    });

    describe('getSiteMenu', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao,mockDBDao);

        });

        test('should retrieve and transform site menu', async () => {

            const mockSiteData = {
                Items: [{
                    Id: { S: 'blog' },
                    Title: { S: 'Blog' },
                    Category: { S: 'site' },
                    Type: { S: 'home' },
                    Src: { S: 'data/catalog/site-data?type=blog' }
                }]
            };
            mockDBDao.get.mockResolvedValue({data:mockSiteData});

            // const mockSiteMenu = { site: {}, library: {} };
            // (SiteMenu as jest.MockedClass<typeof SiteMenu>).mockImplementation(() => mockSiteMenu as any);
            //
            const result = await catalogService.getSiteMenu();

            expect(mockDBDao.get).toHaveBeenCalledWith({"key": "Category", "table": "test-catalog-table", "value": "site"});
            expect(result.getSite()).toBeDefined();
            expect(result.getSite().library).toBeDefined();

        });

        test('should handle errors when retrieving site menu', async () => {
            mockDBDao.get.mockRejectedValue(new Error('Database error'));

            await expect(catalogService.getSiteMenu()).rejects.toThrow('Database error');
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe('getMetaData', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
        });

        test('should retrieve metadata for an item', async () => {
            const mockMetadata = { ETag: '12345', ContentType: 'application/json' };
            mockDao.describe.mockResolvedValue(mockMetadata);

            const result = await catalogService.getMetaData('data/posts/post.json', 'test-bucket');

            expect(mockDao.describe).toHaveBeenCalledWith('data/posts/post.json', 'test-bucket');
            expect(result).toEqual(mockMetadata);
        });

        test('should handle errors when getting metadata', async () => {
            mockDao.describe.mockRejectedValue(new Error('S3 error'));

            await expect(
                catalogService.getMetaData('invalid-key', 'test-bucket')
            ).rejects.toThrow('General Error on Get Object Data Item');
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe('generateAISummary', () => {
        beforeEach(() => {
            catalogService = new DynamoCatalogSvc(mockEventObj, mockDao);
        });

        test('should generate AI summary using model', async () => {
            const mockSummary = 'This is an AI-generated summary';
            mockDao.invokeModel.mockResolvedValue(mockSummary);

            const result = await catalogService.generateAISummary('Summarize this content');

            expect(mockDao.invokeModel).toHaveBeenCalledWith('Summarize this content', 'amazon.nova-micro-v1:0');
            expect(result).toBe(mockSummary);
        });
    });

    describe('Static Method: tableJson', () => {
        test('should transform CatalogEntry to DynamoDB format', () => {
            const catalogEntry: CatalogEntry = {
                id: 'post123',
                title: 'Test Post',
                src: 'data/posts/post123.json',
                postdate: '2025-10-30T10:00:00Z',
                categories: ['blog'],
                author: 'John Doe',
                template: 'basic',
                srcVersion: 'v1',
                content: { text: 'Sample content' },
                teaserMedia: [
                    {
                        src: 'media/image.jpg',
                        title: 'Image',
                        type: 'image/jpeg',
                        tags: ['test', 'image']
                    }
                ]
            } as any;

            const result = DynamoCatalogSvc.tableJson(catalogEntry);

            expect(result).toHaveProperty('Id', { S: 'post123' });
            expect(result).toHaveProperty('Title', { S: 'Test Post' });
            expect(result).toHaveProperty('Source', { S: 'data/posts/post123.json' });
            expect(result).toHaveProperty('Category', { S: 'blog' });
            expect(result).toHaveProperty('Author', { S: 'John Doe' });
            expect(result.MediaTeaser.L).toHaveLength(1);
        });

        test('should handle empty teaser media', () => {
            const catalogEntry: CatalogEntry = {
                id: 'post456',
                title: 'Simple Post',
                src: 'data/posts/post456.json',
                postdate: '2025-10-30',
                categories: ['news'],
                author: 'Jane Doe',
                template: 'simple',
                srcVersion: 'v1',
                content: {},
                teaserMedia: []
            } as any;

            const result = DynamoCatalogSvc.tableJson(catalogEntry);

            expect(result.MediaTeaser.L).toEqual([]);
        });
    });

    describe('Static Method: catalogFromTable', () => {
        test('should transform DynamoDB items to catalog format', () => {
            const dbData = {
                Items: [
                    {
                        Id: { S: 'post123' },
                        Title: { S: 'Test Post' },
                        Source: { S: 'data/posts/post123.json' },
                        PostDate: { N: '1698668400000' },
                        Category: { S: 'blog' },
                        Author: { S: 'Author' },
                        PostTemplate: { S: 'basic' },
                        Content: { S: '{"text":"content"}' },
                        MediaTeaser: {
                            L: [
                                {
                                    M: {
                                        Source: { S: 'media/image.jpg' },
                                        Title: { S: 'Image' },
                                        Type: { S: 'image/jpeg' }
                                    }
                                }
                            ]
                        }
                    }
                ]
            };

            const result = DynamoCatalogSvc.catalogFromTable(dbData);

            expect(result).toHaveProperty('catalog');
            const catalog = result.catalog as Record<string, any>;
            expect(catalog).toHaveProperty('post123');
            expect(catalog.post123).toMatchObject({
                title: 'Test Post',
                id: 'post123',
                category: 'blog',
                author: 'Author'
            });
            expect(catalog.post123.teaserMedia).toHaveLength(1);
        });

        test('should handle items without MediaTeaser', () => {
            const dbData = {
                Items: [
                    {
                        Id: { S: 'post456' },
                        Title: { S: 'Simple Post' },
                        Source: { S: 'data/posts/post456.json' },
                        PostDate: { N: '1698668400000' },
                        Category: { S: 'news' },
                        Author: { S: 'Author' },
                        PostTemplate: { S: 'basic' },
                        Content: { S: '{}' }
                    }
                ]
            };

            const result = DynamoCatalogSvc.catalogFromTable(dbData) as { catalog: Record<string, any> };

            expect(result.catalog["post456"].teaserMedia).toEqual([]);
        });
    });

    describe('Static Method: mapSiteToTable', () => {
        test('should create site category mapping for DynamoDB', () => {

            const catalogItem: CatalogItem = {
                type: "site",
                title:"My Blog",
                src:"data/catalog/site-data?type=blog"
            }

            const result = DynamoCatalogSvc.mapSiteToTable( catalogItem, 'blog');

            expect(result).toHaveProperty('Key', { S: 'blog' });
            expect(result).toHaveProperty('Id', { S: 'blog' });
            expect(result).toHaveProperty('Title', { S: 'My Blog' });
            expect(result).toHaveProperty('Category',  {S: "site"});
            expect(result).toHaveProperty('Src', { S: 'data/catalog/site-data?type=blog' });
            expect(result).toHaveProperty('PostDate');
        });
    });

    describe('Static Method: siteFromTable', () => {
        test('should transform site data from DynamoDB format', () => {
            const dbData = {
                Items: [
                    {
                        Id: { S: 'blog' },
                        Title: { S: 'Blog' },
                        Category: { S: 'site' },
                        Type: { S: 'home' },
                        Src: { S: 'data/catalog/site-data?type=blog' }
                    },
                    {
                        Id: { S: 'news' },
                        Title: { S: 'News' },
                        Category: { S: 'site' },
                        Type: { S: 'site' },
                        Src: { S: 'data/catalog/site-data?type=news' }
                    }
                ]
            };

            const result = DynamoCatalogSvc.siteFromTable(dbData);

            expect(result).toHaveProperty('site');
            expect(result.site).toMatchObject({
                title: 'Serverless CMS',
                version: '0.4.0'
            });
            expect(result).toHaveProperty('library');
            const catalogData = result.library.catalogData as Record<string, any>;
            expect(catalogData).toHaveProperty('blog');
            expect(catalogData).toHaveProperty('news');
            expect(catalogData.blog).toMatchObject({
                title: 'Blog',
                type: 'home',
                src: 'data/catalog/site-data?type=blog'
            });
        });

        test('should handle empty items array', () => {
            const dbData = { Items: [] };
            const result = DynamoCatalogSvc.siteFromTable(dbData);

            expect(result.library.catalogData).toEqual({});
        });
    });

    describe('Static Method: headerToTable', () => {
        test('should create header mapping for DynamoDB', () => {
            const result = DynamoCatalogSvc.headerToTable(
                'blog_header',
                'Blog Title',
                'Blog description here',
                'media/blog/header.jpg'
            );

            expect(result).toEqual({
                Id: { S: 'blog_header' },
                Title: { S: 'Blog Title' },
                Desc: { S: 'Blog description here' },
                Image: { S: 'media/blog/header.jpg' }
            });
        });
    });

    describe('Static Method: headerFromTable', () => {
        test('should transform header from DynamoDB format', () => {
            const dbData = {
                Item: {
                    Id: { S: 'blog_header' },
                    Title: { S: 'Blog Title' },
                    Desc: { S: 'Blog description' },
                    Image: { S: 'media/blog/header.jpg' }
                }
            };

            const result = DynamoCatalogSvc.headerFromTable(dbData);

            expect(result).toEqual({
                title: 'Blog Title',
                description: 'Blog description',
                id: 'blog_header',
                image: 'media/blog/header.jpg'
            });
        });
    });
});
