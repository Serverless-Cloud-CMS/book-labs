import {JSONMedia, Service} from '../Service';
import {AWSDAO, EventObject} from "/opt/nodejs/index.js";
import {PostFactory} from "/opt/nodejs/index.js";
import {PostData, PostSubmitData} from "/opt/nodejs/index.js";
import Config from '../config';
import * as fs from 'fs';
import {IPostFactory} from "/opt/nodejs/IPostFactory.js";

jest.mock('/opt/nodejs/AWSDAO.ts');
jest.mock('/opt/nodejs/PostFactory.ts');

// Load test data
const test_post_data = JSON.parse(fs.readFileSync('./src/__tests__/data/pub_new_post.json', {encoding: 'utf8'}));

describe('Service', () => {
    let event: EventObject;
    let mockDataProxy: jest.Mocked<AWSDAO>;
    let mockFactory: jest.Mocked<IPostFactory>;
    let mockConfigs: typeof Config;
    let service: Service;
    let mockPost: PostData;
    let mockData: PostSubmitData;

    beforeEach(() => {
        // Basic event setup
        event = {
            key: 'testKey',
            bucket: 'testBucket',
            delete: false,
            name: 'test-event',
            event: undefined,
            ai_generated: false
        };

        // Mock configs with all required properties
        mockConfigs = {...Config};
        mockConfigs.stage_config = {
            bucket: 'stageBucket',
            prefix: 'stage/',
            media_prefix: 'media/',
            url: 'https://example.com/stage'
        };
        mockConfigs.site_config = {
            bucket: 'siteBucket',
            content_prefix: 'data/',
            media_prefix: 'data/images/',
            catalog_prefix: 'data/catalog/',
            default_catalog: 'default.json',
        };
        mockConfigs.publish_config = {
            prefix: 'testPrefix/',
            bucket: 'publishBucket',
            notification: 'test-notification',
            event_source: 'test-event-source'
        };

        // Override Config with our mockConfigs for testing
        Config.stage_config = mockConfigs.stage_config;
        Config.site_config = mockConfigs.site_config;
        Config.publish_config = mockConfigs.publish_config;
        mockConfigs.media_config = {
            image: 'images'
        };
        mockConfigs.summary_model = 'amazon.nova-micro-v1:0';
        mockConfigs.prompt = 'Extract the content from the JSON p keys in the following JSON and using that text summarize the text into less than 4 sentences.';
        mockConfigs.image_prompt = '<INSERT POST SUMMARY HERE>';
        mockConfigs.image_model = 'test-image-model';

        // Create AWSDAO mock
        mockDataProxy = new AWSDAO() as jest.Mocked<AWSDAO>;


        // Mock AWSDAO methods
        mockDataProxy.describe = jest.fn().mockResolvedValue({item: 'testItem', data: 'objectData'});
        mockDataProxy.get = jest.fn().mockResolvedValue({
            data: {Body: {transformToString: jest.fn().mockResolvedValue(JSON.stringify(test_post_data))}}
        });
        mockDataProxy.versions = jest.fn().mockResolvedValue({
            item: 'item1',
            data: {Versions: [{VersionId: 'v2', IsLatest: true}, {VersionId: 'v1', IsLatest: false}]}
        });
        mockDataProxy.copy = jest.fn().mockResolvedValue('copyResult');
        mockDataProxy.save = jest.fn().mockResolvedValue('saveResult');
        mockDataProxy.invokeModel = jest.fn().mockResolvedValue(
            "```json\n{\n  \"summary\": \"This is a test post summary\",\n  \"estimated_read_time\": \"3 Minutes\",\n  \"accuracy_score\": \"8/10\"\n}\n```"
        );
        mockDataProxy.invokeImageModel = jest.fn().mockResolvedValue({data: Buffer.from('fake-image-data')});
        mockDataProxy.saveImage = jest.fn().mockResolvedValue({ETag: 'test-etag'});


        // Mock data for tests
        mockPost = {
            id: '17262-22-2',
            key: 'post1',
            pageHeader: {
                id: 'post-header-id',
                categories: ['test'],
                author: 'Test Author',
                postTemplate: 'basic',
                srcVersion: '1.0',
                estimatedReadTime: '3 minutes',
                sentiment: 'positive',
                accuracyScore: '8/10',
                title: "",
                published_data: {}
            },
            pageBody: {
                title: 'Test Post',
                postdate: '2025-10-01T00:00:00Z',
                content: '<p>Test content</p>',
                meta: {title: 'Test Post'},
                summary: 'This is a test post summary'
            },
            images: []
        };

        mockData = {
            id: '17262-22-2',
            src: 'test-source',
            title: 'Test Post',
            template: 'basic',
            category: ['test'],
            srcVersion: '1.0',
            postInfo: {
                author: 'Test Author',
                posted: '2025-10-01T00:00:00Z'
            },
            published_data: {},
            content: {
                type: 'html',
                body: '<p>Test content</p>'
            }
        };

        mockFactory = {

            transform: jest.fn().mockReturnValue(mockPost),
            getPost: jest.fn().mockReturnValue(mockPost),
            getStageMedia: jest.fn().mockReturnValue([
                {origSrc: 'source1', title: 'Image 1', description: '', type: 'image', order: 1, tags: []},
                {origSrc: 'source2', title: 'Image 2', description: '', type: 'image', order: 2, tags: []}
            ]),
            addPublishedMedia: jest.fn().mockImplementation(
                (media, versionId) => ({pubSrc: `pub_${media.origSrc}_${versionId}`, ...media})
            ),
            addToMediaStage: jest.fn(),
            setAIImageGenerated: jest.fn(),
            isAIImageGenerated: jest.fn().mockReturnValue(false),
            hasMedia: jest.fn().mockReturnValue(false)
        };


        // Create Service instance
        service = new Service({
            event: event,
            dataProxy: mockDataProxy,
            factory: mockFactory

        });
    });

    // Tests from TransformSvc.test.js
    describe('Basic functionality', () => {
        // Note: ObjectInfo is commented out in Service.ts, so we're not testing it

        test('should transform data successfully', async () => {
            // Override for this test
            mockDataProxy.get = jest.fn().mockResolvedValue({
                data: {Body: {transformToString: jest.fn().mockResolvedValue(JSON.stringify(test_post_data))}}
            });

            // Spy on internal methods
            const savePostSpy = jest.spyOn(service, 'savePost').mockResolvedValue('saveResult');

            const result = await service.transform();

            expect(mockDataProxy.get).toHaveBeenCalledWith({"bucket": "testBucket", "key": "testKey"});
            expect(savePostSpy).toHaveBeenCalled();
            expect(result).toHaveProperty('post');
            expect(result).toHaveProperty('hasAIGeneration');
        });
    });

    // Tests from Transformer.test.js
    describe('Media processing', () => {
        test('processMedia should process media correctly', async () => {
            // Create a fresh mock implementation
            const mockFactoryWithMedia = {
                post: mockPost,
                stagedMedia: [
                    {origSrc: 'source1', title: 'Image 1', description: '', type: 'image', order: 1, tags: []},
                    {origSrc: 'source2', title: 'Image 2', description: '', type: 'image', order: 2, tags: []}
                ],
                publishPrefix: 'prefix/',
                mediaPrefix: 'media/',
                mediaConfig: {image: 'images'},
                mediaStagePrefix: 'stage/',
                source: mockData,
                ai_image_generated: false,
                getStageMedia: jest.fn().mockReturnValue([
                    {origSrc: 'source1', title: 'Image 1', description: '', type: 'image', order: 1, tags: []},
                    {origSrc: 'source2', title: 'Image 2', description: '', type: 'image', order: 2, tags: []}
                ]),
                addPublishedMedia: jest.fn().mockImplementation(
                    (media, versionId) => ({pubSrc: `pub_${media.origSrc}_${versionId}`, ...media})
                ),
                transform: jest.fn().mockReturnValue(mockPost),
                getPost: jest.fn().mockReturnValue(mockPost),
                addToMediaStage: jest.fn(),
                setAIImageGenerated: jest.fn(),
                isAIImageGenerated: jest.fn().mockReturnValue(false),
                addPostHeader: jest.fn(),
                addPostBody: jest.fn(),
                addPostMedia: jest.fn(),
                hasMedia: jest.fn().mockReturnValue(true)
            };

            // Mock PostFactory to return our implementation
            jest.mocked(PostFactory).mockImplementation(() => mockFactoryWithMedia as unknown as PostFactory);

            // Reset copy and versions mocks for this test
            mockDataProxy.versions = jest.fn().mockResolvedValue({
                item: 'item1',
                data: {Versions: [{VersionId: 'v2', IsLatest: true}, {VersionId: 'v1', IsLatest: false}]}
            });

            mockDataProxy.copy = jest.fn().mockResolvedValue('copyResult');

            // Create service with our mocks
            const mediaService = new Service({
                event,
                dataProxy: mockDataProxy,
                factory: mockFactoryWithMedia
            });

            await mediaService.processMedia();

            expect(mockDataProxy.copy).toHaveBeenCalledTimes(2);
            expect(mockDataProxy.copy).toHaveBeenCalledWith(
                'source1',
                'pub_source1_v2',
                'stageBucket',
                'publishBucket'
            );
            expect(mockDataProxy.copy).toHaveBeenCalledWith(
                'source2',
                'pub_source2_v2',
                'stageBucket',
                'publishBucket'
            );
        });

        test('should process post data', async () => {
            // Create custom mocks for this test
            const mockFactoryForPost = {
                post: mockPost,
                stagedMedia: [
                    {origSrc: 'source1', title: 'Image 1', description: '', type: 'image', order: 1, tags: []}
                ],
                publishPrefix: 'prefix/',
                mediaPrefix: 'media/',
                mediaConfig: {image: 'images'},
                mediaStagePrefix: 'stage/',
                source: mockData,
                ai_image_generated: true,
                getStageMedia: jest.fn().mockReturnValue([
                    {origSrc: 'source1', title: 'Image 1', description: '', type: 'image', order: 1, tags: []}
                ]),
                transform: jest.fn().mockReturnValue(mockPost),
                getPost: jest.fn().mockReturnValue(mockPost),
                addPublishedMedia: jest.fn(),
                addToMediaStage: jest.fn(),
                setAIImageGenerated: jest.fn(),
                isAIImageGenerated: jest.fn().mockReturnValue(true),
                addPostHeader: jest.fn(),
                addPostBody: jest.fn(),
                addPostMedia: jest.fn(),
                hasMedia: jest.fn().mockReturnValue(true)
            };

            // Mock PostFactory to return our implementation
            jest.mocked(PostFactory).mockImplementation(() => mockFactoryForPost as unknown as PostFactory);

            // Create a new service instance
            const processPostService = new Service({
                event,
                dataProxy: mockDataProxy,
                factory: mockFactory
            });

            // Create spies on the new service instance
            const summarizePostSpy = jest.spyOn(processPostService, 'summarizePost').mockResolvedValue(mockPost);
            const hasImagesSpy = jest.spyOn(processPostService, 'hasImages').mockReturnValue(true);
            const processMediaSpy = jest.spyOn(processPostService, 'processMedia').mockResolvedValue();

            await processPostService.processPost(mockData);

            expect(summarizePostSpy).toHaveBeenCalled();
            expect(processMediaSpy).toHaveBeenCalled();
            expect(mockFactory.transform).toHaveBeenCalled();
            expect(hasImagesSpy).toHaveBeenCalled();
        });

        test('should save post data', async () => {
            // Create a fresh mock data proxy for this test
            const saveDataProxy = new AWSDAO() as jest.Mocked<AWSDAO>;
            saveDataProxy.save = jest.fn().mockResolvedValue('saveResult');

            // Create a new service instance with this data proxy
            const saveService = new Service({
                event,
                dataProxy: saveDataProxy,
                factory: mockFactory
            });

            await saveService.savePost(mockPost);

            expect(saveDataProxy.save).toHaveBeenCalledWith(
                {"bucket": "publishBucket", "key": "testPrefix/post1", media: new JSONMedia("testPrefix/post1", mockPost)}

            );
        });
    });

    // AI image generation tests
    describe('AI image generation', () => {
        test('hasImages should detect images correctly', () => {
            // Create a fresh Service instance for each test case
            const mockPostFactoryWithImages = {
                post: mockPost,
                stagedMedia: [
                    {
                        origSrc: 'media/test-image.jpg',
                        title: 'Image 1',
                        description: '',
                        type: 'image',
                        order: 1,
                        tags: []
                    },
                    {
                        origSrc: 'media/test-file.pdf',
                        title: 'Document 1',
                        description: '',
                        type: 'document',
                        order: 2,
                        tags: []
                    }
                ],
                publishPrefix: 'prefix/',
                mediaPrefix: 'media/',
                mediaConfig: {image: 'images'},
                mediaStagePrefix: 'stage/',
                source: mockData,
                ai_image_generated: false,
                getStageMedia: jest.fn().mockReturnValue([
                    {
                        origSrc: 'media/test-image.jpg',
                        title: 'Image 1',
                        description: '',
                        type: 'image',
                        order: 1,
                        tags: []
                    },
                    {
                        origSrc: 'media/test-file.pdf',
                        title: 'Document 1',
                        description: '',
                        type: 'document',
                        order: 2,
                        tags: []
                    }
                ]),
                transform: jest.fn().mockReturnValue(mockPost),
                getPost: jest.fn().mockReturnValue(mockPost),
                addPublishedMedia: jest.fn(),
                addToMediaStage: jest.fn(),
                setAIImageGenerated: jest.fn(),
                isAIImageGenerated: jest.fn().mockReturnValue(false),
                addPostHeader: jest.fn(),
                addPostBody: jest.fn(),
                addPostMedia: jest.fn(),
                hasMedia: jest.fn().mockReturnValue(true)
            };

            // Mock PostFactory to return our implementation with images
            jest.mocked(PostFactory).mockImplementation(() => mockPostFactoryWithImages as unknown as PostFactory);

            // Create service instance with the new mock
            const serviceWithImages = new Service({
                event,
                dataProxy: mockDataProxy,
                factory: mockPostFactoryWithImages
            });

            expect(serviceWithImages.hasImages()).toBe(true);

            // Now test without images
            const mockPostFactoryWithoutImages = {
                post: mockPost,
                stagedMedia: [
                    {
                        origSrc: 'media/test-file.pdf',
                        title: 'Document 1',
                        description: '',
                        type: 'document',
                        order: 2,
                        tags: []
                    }
                ],
                publishPrefix: 'prefix/',
                mediaPrefix: 'media/',
                mediaConfig: {image: 'images'},
                mediaStagePrefix: 'stage/',
                source: mockData,
                ai_image_generated: false,
                getStageMedia: jest.fn().mockReturnValue([
                    {
                        origSrc: 'media/test-file.pdf',
                        title: 'Document 1',
                        description: '',
                        type: 'document',
                        order: 2,
                        tags: []
                    }
                ]),
                transform: jest.fn().mockReturnValue(mockPost),
                getPost: jest.fn().mockReturnValue(mockPost),
                addPublishedMedia: jest.fn(),
                addToMediaStage: jest.fn(),
                setAIImageGenerated: jest.fn(),
                isAIImageGenerated: jest.fn().mockReturnValue(false),
                addPostHeader: jest.fn(),
                addPostBody: jest.fn(),
                addPostMedia: jest.fn(),
                hasMedia: jest.fn().mockReturnValue(true)
            };

            // Mock PostFactory to return our implementation without images
            jest.mocked(PostFactory).mockImplementation(() => mockPostFactoryWithoutImages as unknown as PostFactory);

            // Create another service instance with the updated mock
            const serviceWithoutImages = new Service({
                event,
                dataProxy: mockDataProxy,
                factory: mockFactory
            });

            expect(serviceWithoutImages.hasImages()).toBe(false);
        });

        test('should generate an image prompt from the post summary', async () => {
            const summary = 'This is a test post summary';

            // Override the mock for this specific test
            mockDataProxy.invokeModel = jest.fn().mockResolvedValue('A vibrant, dynamic visualization of cloud architecture');

            const result = await service.generateImagePrompt(summary);

            expect(mockDataProxy.invokeModel).toHaveBeenCalledWith(
                expect.stringContaining(summary),
                expect.any(String)
            );
            expect(result).toBe('A vibrant, dynamic visualization of cloud architecture');
        });

        test('should generate an image using the prompt', async () => {
            const prompt = 'A vibrant, dynamic visualization of cloud architecture';
            const result = await service.generateImage(prompt);

            expect(mockDataProxy.invokeImageModel).toHaveBeenCalledWith(
                expect.objectContaining({
                    prompt: prompt,
                    negativePrompt: expect.any(String),
                    size: expect.any(String),
                    format: expect.any(String),
                    cfgScale: expect.any(Number)
                }),
                expect.any(String)
            );
            expect(result).toEqual(Buffer.from('fake-image-data'));
        });

        test('should save the generated image and add it to the post', async () => {
            const imageData = Buffer.from('fake-image-data');


            // Create a new service instance with the updated mock
            const saveImageService = new Service({
                event,
                dataProxy: mockDataProxy,
                factory: mockFactory
            });

            await saveImageService.saveGeneratedImage(imageData, mockPost);

            expect(mockDataProxy.saveImage).toHaveBeenCalledWith(
                expect.stringMatching(/media\/ai-generated-.*\.png/),
                imageData,
                'stageBucket'
            );

            expect(mockFactory.addToMediaStage).toHaveBeenCalledWith(
                expect.objectContaining({
                    origSrc: expect.stringMatching(/media\/ai-generated-.*\.png/),
                    pubSrc: expect.stringMatching(/media\/ai-generated-.*\.png/),
                    src: expect.stringMatching(/media\/ai-generated-.*\.png/),
                    type: 'thumbnail',
                    alt: expect.any(String),
                    title: expect.any(String),
                    order: 0,
                    tags: ["ai"]
                })
            );
        });
    });
});

