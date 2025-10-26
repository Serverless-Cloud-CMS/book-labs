import { contentS3Index } from '../index';
import { CatalogService } from '../CatalogService';
import { EventBuilder, EventObject } from '/opt/nodejs/index.js';

jest.mock('./../CatalogService');
jest.mock('/opt/nodejs/EventBuilder.ts');

describe('contentS3Index', () => {
  let mockEvent: any;
  let mockEventObj: EventObject;
  let mockCatalogService: jest.Mocked<CatalogService>;

  beforeEach(() => {
    mockEvent = {
      "version": "0",
      "id": "ed68aad4-6c49-8768-fb19-e6215b211b10",
      "detail-type": "content-changes",
      "source": "io.buildcloudcms.content.ready",
      "account": "829043575575",
      "time": "2025-07-16T02:26:31Z",
      "region": "us-west-2",
      "resources": [],
      "detail": {
        "transform": {
          "status": "Content Transform Success",
          "event": "ObjectCreated:Put",
          "post": {
            "key": "ready-to-publish/basic_post_transformed.json",
            "published_data": {
              "id": "a061fbf4-adf5-4944-b6c0-703df28d0055",
              "key": "stage/basic_post_transformed.json",
              "published_date": "2025-07-16T02:26:24.947Z"
            },
            "bucket": "",
            "ai_image_generated": false,
            "name": "ObjectCreated:Put"
          }
        },
        "source": "io.buildcloudcms.content.x"
      }
    };
    
    mockEventObj = { 
      key: 'test-key',
      bucket: 'test-bucket',
      delete: false,
      name: 'test-event',
      event: undefined,
      ai_generated: false
    };
    
    mockCatalogService = {
      index: jest.fn().mockResolvedValue(undefined),
      processor: { publishContent: jest.fn() }
    } as unknown as jest.Mocked<CatalogService>;

    EventBuilder.init = jest.fn().mockReturnValue(mockEventObj);
    jest.spyOn(CatalogService.prototype, 'index').mockResolvedValue(undefined);
    (CatalogService as jest.MockedClass<typeof CatalogService>).mockImplementation(() => mockCatalogService);
  });

  it('indexes content successfully', async () => {
    const result = await contentS3Index(mockEvent);

    expect(EventBuilder.init).toHaveBeenCalledWith(mockEvent);
    expect(CatalogService).toHaveBeenCalledWith(mockEventObj);
    expect(mockCatalogService.index).toHaveBeenCalled();
    expect(result).toEqual(Object.assign(mockEvent, { ContentIndexStatus: 'Catalog Index Success', eventObjKey: mockEventObj.key }));
  });
});