import { processCatalogUpdates, processContentPublished, processContentRelease, JSONMedia } from '../index';
import AWSDAO from '/opt/nodejs/AWSDAO.js';
import logger from '/opt/nodejs/Logger.js';
import { config } from '../config';

// Import test data
import catalogUpdateEvent from './catalog_update_event.json';
import cmsWorkflowEvent from './cms_workflow_event.json';
import cmsWorkflowReleaseEvent from './cms_workflow_release_event.json';
import metadata from './metatdata.json';
import metadataRelease from './metatdata_release.json';

// Mock dependencies
jest.mock('/opt/nodejs/AWSDAO.js');
jest.mock('/opt/nodejs/Logger.js');
jest.mock('../config', () => ({
    config: {
        metadata: {
            bucket: 'test-workflow-bucket',
            prefix: 'workflow/metadata/',
        },
        workflow: {
            publish_bucket: 'test-preview-bucket',
            release_bucket: 'test-release-bucket',
            transform_bucket: 'test-transform-bucket',
            event_bus: 'arn:aws:events:us-east-1:123456789012:event-bus/test-event-bus',
            event_source: 'index.catalog.updated'
        },
        summary_model: 'amazon.nova-micro-v1:0'
    }
}));

describe('processCatalogUpdates', () => {
    let mockDataProxy: any;

    beforeEach(() => {
        jest.clearAllMocks();
        
        // Create mock instance
        mockDataProxy = {
            copy: jest.fn().mockResolvedValue({ success: true }),
            save: jest.fn().mockResolvedValue({ success: true }),
            postEBMessage: jest.fn().mockResolvedValue({ MessageId: 'test-message-id' }),
            describe: jest.fn().mockResolvedValue({}),
            get: jest.fn().mockResolvedValue({
                data: {
                    Body: {
                        transformToString: jest.fn().mockResolvedValue(JSON.stringify({
                            published: true,
                            released: false,
                            version: 1
                        }))
                    }
                }
            })
        };

        (AWSDAO as jest.MockedClass<typeof AWSDAO>).mockImplementation(() => mockDataProxy);
        
        (logger.debug as jest.Mock) = jest.fn();
        (logger.error as jest.Mock) = jest.fn();
    });

    it('should process catalog update event successfully', async () => {
        const result = await processCatalogUpdates(catalogUpdateEvent);

        expect(result).toHaveProperty('status', 'Catalog update processed successfully');
        expect(result).toHaveProperty('catalogId', '1828dndn-12b0-4129-940d-77ee4008339c');
        expect(result).toHaveProperty('eventResult');
        expect(result.eventResult).toHaveProperty('MessageId', 'test-message-id');
    });

    it('should copy catalog data to preview bucket', async () => {
        await processCatalogUpdates(catalogUpdateEvent);

        expect(mockDataProxy.copy).toHaveBeenCalledWith(
            'data/catalog/1828dndn-12b0-4129-940d-77ee4008339c',
            'workflow/catalog/1828dndn-12b0-4129-940d-77ee4008339c',
            'test-transform-bucket',
            'test-preview-bucket'
        );
    });

    it('should copy catalog data to release bucket', async () => {
        await processCatalogUpdates(catalogUpdateEvent);

        expect(mockDataProxy.copy).toHaveBeenCalledWith(
            'data/catalog/1828dndn-12b0-4129-940d-77ee4008339c',
            'workflow/catalog/1828dndn-12b0-4129-940d-77ee4008339c',
            'test-transform-bucket',
            'test-release-bucket'
        );
    });

    it('should copy catalog image if present', async () => {
        await processCatalogUpdates(catalogUpdateEvent);

        expect(mockDataProxy.copy).toHaveBeenCalledWith(
            'catalog/images/image.jpg',
            'workflow/catalog/images/image.jpg',
            'test-transform-bucket',
            'test-preview-bucket'
        );

        expect(mockDataProxy.copy).toHaveBeenCalledWith(
            'catalog/images/image.jpg',
            'workflow/catalog/images/image.jpg',
            'test-transform-bucket',
            'test-release-bucket'
        );
    });

    it('should not copy catalog image if not present', async () => {
        const eventWithoutImage = {
            ...catalogUpdateEvent,
            detail: {
                ...catalogUpdateEvent.detail,
                catalog_image_key: undefined
            }
        };

        await processCatalogUpdates(eventWithoutImage);

        // Should only have 2 catalog copy calls (preview and release), no image copies
        expect(mockDataProxy.copy).toHaveBeenCalledTimes(2);
    });

    it('should save updated metadata', async () => {
        await processCatalogUpdates(catalogUpdateEvent);

        expect(mockDataProxy.save).toHaveBeenCalledWith(
            expect.objectContaining({
                key: 'workflow/metadata/1828dndn-12b0-4129-940d-77ee4008339c',
                bucket: 'test-workflow-bucket',
                media: expect.any(JSONMedia)
            })
        );
    });

    it('should send event to event bus', async () => {
        await processCatalogUpdates(catalogUpdateEvent);

        expect(mockDataProxy.postEBMessage).toHaveBeenCalledWith( 'arn:aws:events:us-east-1:123456789012:event-bus/test-event-bus',
            expect.objectContaining({
                catalog_id: '1828dndn-12b0-4129-940d-77ee4008339c',
                catalog_title: 'Catalog Title',
                catalog_image_key: 'workflow/catalog/images/image.jpg',
                catalog_description: 'A Catalog about news of some kind.',
                source: 'index.catalog.updated'
            })
        );
    });

    it('should handle string event input', async () => {
        const result = await processCatalogUpdates(JSON.stringify(catalogUpdateEvent));

        expect(result).toHaveProperty('status', 'Catalog update processed successfully');
        expect(result).toHaveProperty('catalogId', '1828dndn-12b0-4129-940d-77ee4008339c');
    });

    it('should create new metadata when none exists', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {}
        });

        await processCatalogUpdates(catalogUpdateEvent);

        expect(mockDataProxy.save).toHaveBeenCalled();
        const saveCall = mockDataProxy.save.mock.calls[0][0];
        expect(saveCall.media.data).toContain('"published":false');
        expect(saveCall.media.data).toContain('"released":false');
    });

    it('should increment version when metadata exists', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {
                Body: {
                    transformToString: jest.fn().mockResolvedValue(JSON.stringify({
                        published: true,
                        released: false,
                        version: 5
                    }))
                }
            }
        });

        await processCatalogUpdates(catalogUpdateEvent);

        const saveCall = mockDataProxy.save.mock.calls[0][0];
        const savedData = JSON.parse(saveCall.media.data);
        expect(savedData.version).toBe(6);
    });

    it('should throw error on failure', async () => {
        mockDataProxy.copy.mockRejectedValueOnce(new Error('Copy failed'));

        await expect(processCatalogUpdates(catalogUpdateEvent)).rejects.toThrow('Catalog Update Failed with:');
        expect(logger.error).toHaveBeenCalled();
    });

    it('should log debug messages', async () => {
        await processCatalogUpdates(catalogUpdateEvent);

        expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Catalog Update Event:'));
        expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Copying catalog from'));
    });
});

describe('processContentPublished', () => {
    let mockDataProxy: any;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockDataProxy = {
            save: jest.fn().mockResolvedValue({ success: true }),
            describe: jest.fn().mockResolvedValue({}),
            get: jest.fn().mockResolvedValue({
                data: {
                    Body: {
                        transformToString: jest.fn().mockResolvedValue(JSON.stringify(metadata))
                    }
                }
            })
        };

        (AWSDAO as jest.MockedClass<typeof AWSDAO>).mockImplementation(() => mockDataProxy);
        
        (logger.debug as jest.Mock) = jest.fn();
        (logger.error as jest.Mock) = jest.fn();
    });

    it('should process content published event for preview state', async () => {
        const eventWithGeneratedImages = { ...cmsWorkflowEvent, detail: { ...cmsWorkflowEvent.detail, generated_images: [] } };
        await processContentPublished(eventWithGeneratedImages as any);

        expect(mockDataProxy.save).toHaveBeenCalled();
        const saveCall = mockDataProxy.save.mock.calls[0][0];
        const savedData = JSON.parse(saveCall.media.data);
        
        expect(savedData.published).toBe(true);
        expect(savedData.source.key).toBe('ready-to-publish/basic_post_transformed.json');
        expect(savedData.preview.catalogEntryUri).toBe('/#/post/%2Fdata%2Fcatalog%2Fcontent%2FLab12.98bf13ec-12b0-4129-940d-77ee4008339c.null');
    });

    it('should process content published event for published state', async () => {
        const publishedEvent = {
            ...cmsWorkflowEvent,
            detail: {
                ...cmsWorkflowEvent.detail,
                post_state: 'published',
                generated_images: []
            }
        };

        await processContentPublished(publishedEvent as any);

        const saveCall = mockDataProxy.save.mock.calls[0][0];
        const savedData = JSON.parse(saveCall.media.data);
        
        expect(savedData.released).toBe(true);
        expect(savedData.release.catalogEntryUri).toBe('/#/post/%2Fdata%2Fcatalog%2Fcontent%2FLab12.98bf13ec-12b0-4129-940d-77ee4008339c.null');
        expect(savedData.release.source).toBe('ready-to-publish/basic_post_transformed.json');
    });

    it('should handle string event input', async () => {
        const eventStr = JSON.stringify({ ...cmsWorkflowEvent, detail: { ...cmsWorkflowEvent.detail, generated_images: [] } });
        await processContentPublished(eventStr);

        expect(mockDataProxy.save).toHaveBeenCalled();
    });

    it('should handle AI generated images', async () => {
        const eventWithImages = {
            ...cmsWorkflowEvent,
            detail: {
                ...cmsWorkflowEvent.detail,
                generated_images: [
                    {
                        url: 'https://example.com/image.jpg',
                        prompt: 'Test prompt'
                    }
                ]
            }
        };

        await processContentPublished(eventWithImages as any);

        const saveCall = mockDataProxy.save.mock.calls[0][0];
        const savedData = JSON.parse(saveCall.media.data);
        
        expect(savedData.ai_image_generated).toBe(true);
        expect(savedData.ai_image_generated_details).toEqual({
            url: 'https://example.com/image.jpg',
            prompt: 'Test prompt'
        });
    });

    it('should create new metadata when none exists', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {}
        });

        const eventWithGeneratedImages = { ...cmsWorkflowEvent, detail: { ...cmsWorkflowEvent.detail, generated_images: [] } };
        await processContentPublished(eventWithGeneratedImages as any);

        expect(mockDataProxy.save).toHaveBeenCalled();
        const saveCall = mockDataProxy.save.mock.calls[0][0];
        const savedData = JSON.parse(saveCall.media.data);
        
        expect(savedData.published).toBe(true);
        expect(savedData.released).toBe(false);
    });

    it('should handle previous release when publishing preview', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {
                Body: {
                    transformToString: jest.fn().mockResolvedValue(JSON.stringify(metadataRelease))
                }
            }
        });

        const eventWithGeneratedImages = { ...cmsWorkflowEvent, detail: { ...cmsWorkflowEvent.detail, generated_images: [] } };
        await processContentPublished(eventWithGeneratedImages as any);

        const saveCall = mockDataProxy.save.mock.calls[0][0];
        const savedData = JSON.parse(saveCall.media.data);
        
        expect(savedData.released).toBe(false);
        expect(savedData.previous_release.key).toBe('ready-to-publish/Lab12.98bf13ec-12b0-4129-940d-77ee4008339c.json');
        expect(savedData.release).toEqual({});
    });

    it('should handle previous release when publishing to production', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {
                Body: {
                    transformToString: jest.fn().mockResolvedValue(JSON.stringify(metadataRelease))
                }
            }
        });

        const publishedEvent = {
            ...cmsWorkflowEvent,
            detail: {
                ...cmsWorkflowEvent.detail,
                post_state: 'published',
                generated_images: []
            }
        };

        await processContentPublished(publishedEvent as any);

        const saveCall = mockDataProxy.save.mock.calls[0][0];
        const savedData = JSON.parse(saveCall.media.data);
        
        expect(savedData.previous_release.key).toBe('ready-to-publish/Lab12.98bf13ec-12b0-4129-940d-77ee4008339c.json');
    });

    it('should save to correct bucket and key', async () => {
        const eventWithGeneratedImages = { ...cmsWorkflowEvent, detail: { ...cmsWorkflowEvent.detail, generated_images: [] } };
        await processContentPublished(eventWithGeneratedImages as any);

        expect(mockDataProxy.save).toHaveBeenCalledWith({
            key: 'workflow/metadata/1828dndn-12b0-4129-940d-77ee4008339c',
            media: expect.any(JSONMedia),
            bucket: 'test-workflow-bucket'
        });
    });

    it('should throw error on failure', async () => {
        mockDataProxy.save.mockRejectedValueOnce(new Error('Save failed'));

        const eventWithGeneratedImages = { ...cmsWorkflowEvent, detail: { ...cmsWorkflowEvent.detail, generated_images: [] } };
        await expect(processContentPublished(eventWithGeneratedImages as any)).rejects.toThrow('Content Update Failed with:');
        expect(logger.error).toHaveBeenCalled();
    });

    it('should log debug messages', async () => {
        const eventWithGeneratedImages = { ...cmsWorkflowEvent, detail: { ...cmsWorkflowEvent.detail, generated_images: [] } };
        await processContentPublished(eventWithGeneratedImages as any);

        expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Content Was Published due to Event Msg:'));
        expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Updated Data:'));
    });
});

describe('processContentRelease', () => {
    let mockDataProxy: any;

    beforeEach(() => {
        jest.clearAllMocks();
        
        mockDataProxy = {
            copy: jest.fn().mockResolvedValue({ CopyObjectResult: 'success' }),
            get: jest.fn().mockResolvedValue({
                data: {
                    Body: {
                        transformToString: jest.fn().mockResolvedValue(JSON.stringify({
                            title: 'Test Post',
                            content: 'Test content',
                            images: [
                                {
                                    pubSrc: 'images/test1.jpg',
                                    altText: 'Test image 1'
                                },
                                {
                                    pubSrc: 'images/test2.jpg',
                                    altText: 'Test image 2'
                                }
                            ]
                        }))
                    }
                }
            })
        };

        (AWSDAO as jest.MockedClass<typeof AWSDAO>).mockImplementation(() => mockDataProxy);
        
        (logger.debug as jest.Mock) = jest.fn();
        (logger.error as jest.Mock) = jest.fn();
    });

    it('should process content release event successfully', async () => {
        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        const result = await processContentRelease(releaseEvent as any);

        expect(result).toHaveProperty('ContentIndexStatus', 'Release Move Success');
        expect(result).toHaveProperty('eventObjKey', 'ready-to-publish/basic_post_transformed.json');
        expect(result).toHaveProperty('copy_result');
    });

    it('should handle string event input', async () => {
        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        const result = await processContentRelease(JSON.stringify(releaseEvent));

        expect(result).toHaveProperty('ContentIndexStatus', 'Release Move Success');
    });

    it('should copy post from preview to release bucket', async () => {
        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        await processContentRelease(releaseEvent as any);

        expect(mockDataProxy.copy).toHaveBeenCalledWith(
            'ready-to-publish/basic_post_transformed.json',
            'ready-to-publish/basic_post_transformed.json',
            'test-preview-bucket',
            'test-release-bucket'
        );
    });

    it('should copy all images from preview to release bucket', async () => {
        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        await processContentRelease(releaseEvent as any);

        expect(mockDataProxy.copy).toHaveBeenCalledWith(
            'images/test1.jpg',
            'images/test1.jpg',
            'test-preview-bucket',
            'test-release-bucket'
        );

        expect(mockDataProxy.copy).toHaveBeenCalledWith(
            'images/test2.jpg',
            'images/test2.jpg',
            'test-preview-bucket',
            'test-release-bucket'
        );

        // 1 for post + 2 for images = 3 total
        expect(mockDataProxy.copy).toHaveBeenCalledTimes(3);
    });

    it('should handle post without images', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {
                Body: {
                    transformToString: jest.fn().mockResolvedValue(JSON.stringify({
                        title: 'Test Post',
                        content: 'Test content'
                    }))
                }
            }
        });

        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        await processContentRelease(releaseEvent as any);

        // Only 1 copy for the post itself
        expect(mockDataProxy.copy).toHaveBeenCalledTimes(1);
    });

    it('should return error when no data found for post', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {}
        });

        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        const result = await processContentRelease(releaseEvent as any);

        expect(result).toHaveProperty('ContentIndexStatus', 'Release Move Failed');
        expect(result).toHaveProperty('error', 'No data found for post key: ready-to-publish/basic_post_transformed.json');
        expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('No data found'));
    });

    it('should get post data from preview bucket', async () => {
        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        await processContentRelease(releaseEvent as any);

        expect(mockDataProxy.get).toHaveBeenCalledWith({
            key: 'ready-to-publish/basic_post_transformed.json',
            bucket: 'test-preview-bucket'
        });
    });

    it('should throw error on copy failure', async () => {
        mockDataProxy.copy.mockRejectedValueOnce(new Error('Copy failed'));

        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        await expect(processContentRelease(releaseEvent as any)).rejects.toThrow('Release Failed with:');
        expect(logger.error).toHaveBeenCalled();
    });

    it('should log debug messages', async () => {
        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        await processContentRelease(releaseEvent as any);

        expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Content Was Released due to Event Msg:'));
        expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Data:'));
        expect(logger.debug).toHaveBeenCalledWith(expect.stringContaining('Copy Result:'));
    });

    it('should handle empty images array', async () => {
        mockDataProxy.get.mockResolvedValueOnce({
            data: {
                Body: {
                    transformToString: jest.fn().mockResolvedValue(JSON.stringify({
                        title: 'Test Post',
                        content: 'Test content',
                        images: []
                    }))
                }
            }
        });

        const releaseEvent = {
            detail: {
                transform: {
                    post: {
                        key: 'ready-to-publish/basic_post_transformed.json'
                    }
                }
            }
        };
        await processContentRelease(releaseEvent as any);

        // Only 1 copy for the post itself, no image copies
        expect(mockDataProxy.copy).toHaveBeenCalledTimes(1);
    });
});

describe('JSONMedia', () => {
    it('should create JSONMedia with correct properties', () => {
        const testData = { foo: 'bar', nested: { value: 123 } };
        const media = new JSONMedia('test/key.json', testData);
        console.log(media);
        expect(media.key).toBe('test/key.json');
        expect(media.type).toBe(2);
        expect(media.contentType).toBe('application/json');
        expect(media.data).toBe(JSON.stringify(testData, null, 0));
    });

    it('should stringify data without formatting', () => {
        const testData = { a: 1, b: 2, c: 3 };
        const media = new JSONMedia('test.json', testData);

        expect(media.data).toBe('{"a":1,"b":2,"c":3}');
        expect(media.data).not.toContain('\n');
    });

    it('should handle complex nested objects', () => {
        const complexData = {
            level1: {
                level2: {
                    level3: ['a', 'b', 'c']
                }
            }
        };
        const media = new JSONMedia('complex.json', complexData);

        expect(JSON.parse(media.data)).toEqual(complexData);
    });
});
