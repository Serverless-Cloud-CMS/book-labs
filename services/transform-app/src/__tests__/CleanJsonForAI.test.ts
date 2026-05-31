import { Service } from '../Service';
import { AWSDAO, EventObject } from "/opt/nodejs/index.js";
import { IDataAccessObject } from "/opt/nodejs/IDataAccessObject.js";
import { PostData } from "/opt/nodejs/IPostData.js";
import {IPostFactory} from "/opt/nodejs/IPostFactory.js";
import {S3Item, S3Query, S3QueryResult} from "/opt/nodejs/AWSDAO.js";

// Define interface for the payload used in cleanJsonForAI - matches Service.ts method signature
interface CleanJsonPayload {
    meta: {
        title?: string;
        author?: string;
        dateSaved?: string;
        [key: string]: unknown;
    };
    content: {
        type: string;
        body: string;
    };
    published_data?: Record<string, unknown>;
    preview?: Record<string, unknown>;
    [key: string]: unknown;
}

jest.mock('/opt/nodejs/AWSDAO.ts');

const mockPostDef: PostData = {
    key: "test/post.json",
    id: "test-id",
    pageHeader: {
        id: "test-id",
        categories: ["test"],
        author: "Test Author",
        postTemplate: "basic",
        srcVersion: "1",
        title: ""
    },
    pageBody: {
        title: "Test Article",
        postdate: "2025-07-30",
        meta: {
            title: "Test Article",
            author: "Test Author",
            dateSaved: "2025-07-30T18:48:21.587Z"
        },
        content: {
            type: "html",
            body: [
                {
                    "p": [
                        {
                            "text": "Local test of updates."
                        }
                    ]
                }
            ]
        }
    },
    images: []
};

describe('CleanJsonForAI', () => {
    let transformService: Service;
    let mockEvent: EventObject;
    let mockDataProxy: IDataAccessObject<S3Query,S3Item,S3QueryResult>;
    let mockFactory: jest.Mocked<IPostFactory>;

    beforeEach(() => {
        mockEvent = { 
            key: 'testKey', 
            bucket: 'testBucket', 
            delete: false,
            name: 'test',
            event: undefined,
            ai_generated: false
        };
        mockDataProxy = new AWSDAO() as jest.Mocked<AWSDAO>;

        mockFactory = {
          getStageMedia: jest.fn().mockReturnValue([]),
          transform: jest.fn().mockReturnValue(mockPostDef),
          getPost: jest.fn().mockReturnValue(mockPostDef),
          addPublishedMedia: jest.fn(),
          addToMediaStage: jest.fn(),
          setAIImageGenerated: jest.fn(),
          isAIImageGenerated: jest.fn().mockReturnValue(false),
          hasMedia: jest.fn().mockReturnValue(false)
        };


        transformService = new Service({
            event: mockEvent,
            dataProxy: mockDataProxy,
            factory: mockFactory

        });
    });

    test('should clean HTML content correctly', () => {
        const testPayload: CleanJsonPayload = {
            meta: {
                title: "Test Article",
                author: "Test Author",
                dateSaved: "2025-07-30T18:48:21.587Z",
                unnecessary: "This should be removed"
            },
            content: {
                type: "html",
                body: "<div class='container'><style>.test{color:red;}</style><script>alert('test');</script><h2>Heading</h2><p style='color:blue;'>This is a <span>test</span> paragraph with <a href='#'>link</a> and <img src='test.jpg' alt='test'></p><div>Extra div</div></div>"
            },
            published_data: {
                id: "test-id",
                key: "test-key"
            },
            preview: {
                catalogEntryUri: "test-uri"
            }
        };

        const expectedCleanedPayload: CleanJsonPayload = {
            meta: {
                title: "Test Article",
                author: "Test Author",
                dateSaved: "2025-07-30T18:48:21.587Z"
            },
            content: {
                type: "html",
                body: "<h2>Heading</h2><p>This is a test paragraph with <a href='#'>link</a> and <img src='test.jpg' alt='test'></p>Extra div"
            }
        };

        const result = transformService.cleanJsonForAI(testPayload);
        
        // Check that meta is cleaned correctly
        expect(result.meta).toEqual(expectedCleanedPayload.meta);
        
        // Check that unnecessary fields are removed
        expect(result.published_data).toBeUndefined();
        expect(result.preview).toBeUndefined();
        
        // Check that HTML is cleaned correctly
        // Note: We're using a simplified comparison here because the exact string might differ
        // due to whitespace handling, but the essential structure should be the same
        expect(result.content.type).toBe("html");
        expect(result.content.body).not.toContain("<style>");
        expect(result.content.body).not.toContain("<script>");
        expect(result.content.body).not.toContain("style=");
        expect(result.content.body).not.toContain("class=");
        expect(result.content.body).not.toContain("<span>");
        expect(result.content.body).not.toContain("<div>");
        
        // Check that important tags are preserved
        expect(result.content.body).toContain("<h2>Heading</h2>");
        expect(result.content.body).toContain("<a href='#'>link</a>");
        expect(result.content.body).toContain("<img src='test.jpg' alt='test'>");
        expect(result.content.body).toContain("<p>");
    });

    test('should handle empty or invalid input', () => {
        // Test with null input
        // @ts-expect-error - null is not assignable to type CleanJsonPayload
        expect(() => transformService.cleanJsonForAI(null)).toThrow("Invalid JSON payload");
        
        // Test with undefined input

        // @ts-expect-error - undefined is not assignable to type CleanJsonPayload
        expect(() => transformService.cleanJsonForAI(undefined)).toThrow("Invalid JSON payload");

        // Test with empty object
        const result = transformService.cleanJsonForAI({} as CleanJsonPayload);
        expect(result).toEqual({});
        
        // Test with missing content
        const resultNoContent = transformService.cleanJsonForAI({ meta: { title: "Test" } } as CleanJsonPayload);
        expect(resultNoContent).toEqual({ meta: { title: "Test" } });
    });

    test('should handle non-HTML content', () => {
        const testPayload: CleanJsonPayload = {
            meta: {
                title: "Test Article",
                author: "Test Author",
                dateSaved: "2025-07-30T18:48:21.587Z"
            },
            content: {
                type: "text",
                body: "This is plain text content"
            }
        };
        
        const result = transformService.cleanJsonForAI(testPayload);
        
        // Content should remain unchanged since it's not HTML
        expect(result.content).toEqual(testPayload.content);
    });

    test('should handle Code and Complex content', () => {
        const testPayload: CleanJsonPayload = {
            meta: {
                title: "Test Article",
                author: "Test Author",
                dateSaved: "2025-07-30T18:48:21.587Z"
            },
            content: {
                type: "html",
                body: "<h2>Data Storage</h2><p>In this article, we will explore various types of databases used in modern applications.</p><h3>SQL Databases</h3><p>SQL databases are relational databases that use structured query language for managing data. Examples include:</p><ul><li>MySQL</li><li>PostgreSQL</li><li>Oracle</li></ul><p>These databases excel at handling structured data with well-defined relationships.</p><h3>NoSQL Databases</h3><p>NoSQL databases provide flexible schemas for unstructured data. Popular options include:</p><ul><li>MongoDB</li><li>Cassandra</li><li>Redis</li></ul><p>These are perfect for scenarios where data structure might evolve over time.</p><h3>NewSQL</h3><p>NewSQL combines the best of both worlds - the scalability of NoSQL with the ACID guarantees of traditional databases.</p><pre><code>// Example code for connecting to a database\nconst connection = createConnection({\n  host: 'localhost',\n  user: 'admin',\n  password: 'secret',\n  database: 'myapp'\n});</code></pre>"
            }
        };

        const output: CleanJsonPayload = {
            meta: {
                title: "Test Article",
                author: "Test Author",
                dateSaved: "2025-07-30T18:48:21.587Z"
            },
            content: {
                type: "html",
                body: "<h2>Data Storage</h2><p>In this article, we will explore various types of databases used in modern applications.</p><h3>SQL Databases</h3><p>SQL databases are relational databases that use structured query language for managing data. Examples include:</p>MySQLPostgreSQLOracle<p>These databases excel at handling structured data with well-defined relationships.</p><h3>NoSQL Databases</h3><p>NoSQL databases provide flexible schemas for unstructured data. Popular options include:</p>MongoDBCassandraRedis<p>These are perfect for scenarios where data structure might evolve over time.</p><h3>NewSQL</h3><p>NewSQL combines the best of both worlds - the scalability of NoSQL with the ACID guarantees of traditional databases.</p><pre>// Example code for connecting to a database\nconst connection = createConnection({ host: 'localhost', user: 'admin', password: 'secret', database: 'myapp'\n});</pre>"
            }
        };
        const result = transformService.cleanJsonForAI(testPayload);
        
        // Content should be cleaned according to the rules
        expect(result.content).toEqual(output.content);
    });

    test('should integrate with summarizePost', async () => {
        // Mock the post object
        const mockPost: PostData = {
            key: "test/post.json",
            id: "test-id",
            pageHeader: {
                id: "test-id",
                categories: ["test"],
                author: "Test Author",
                postTemplate: "basic",
                srcVersion: "1",
                title: ""
            },
            pageBody: {
                title: "Test Article",
                postdate: "2025-07-30",
                meta: {
                    title: "Test Article",
                    author: "Test Author",
                    dateSaved: "2025-07-30T18:48:21.587Z"
                },
                content: {
                    type: "html",
                    body: [
                        {
                            "p": [
                                {
                                    "text": "Local test of updates."
                                }
                            ]
                        }
                    ]
                }
            },
            images: []
        };

        const mockJSON = {
            id: "d6619cb1-5f29-4ce1-b590-f137167ff252",
            src: "test/post.json",
            srcVersion: "1",
            template: "basic",
            title: "Editor Updates",
            category: "general",
            published_data: {},
            postInfo: {
                author: "JR",
                posted: "2025-01-30"
            },
            content: {
                type: "html",
                body: "<p>Local test of updates.</p>"
            }
        };
        
        // Mock the cleanJsonForAI method to verify it's called
        const cleanJsonSpy = jest.spyOn(transformService, 'cleanJsonForAI');
        
        // Mock the invokeModel method to return a test summary
        mockDataProxy.invokeModel = jest.fn().mockResolvedValue("```json\n{\n  \"summary\": \"Test summary\",\n  \"estimated_read_time\": \"3 Minutes\",\n  \"accuracy_score\": \"8/10\",\n  \"feedback_for_improvement\": [\"More examples of specific use cases for each database type could enhance clarity.\", \"More details on the operational overheads and cost implications could provide deeper insights.\"]\n}\n```");
        
        // Call summarizePost
        const result = await transformService.summarizePost(mockPost, mockJSON);
        
        // Verify cleanJsonForAI was called with the correct parameters
        expect(cleanJsonSpy).toHaveBeenCalledWith({
            meta: mockPost.pageBody.meta,
            content: mockJSON.content,
        });
        
        // Verify invokeModel was called
        expect(mockDataProxy.invokeModel).toHaveBeenCalled();
        
        // Verify the summary was added to the post
        expect(result.pageBody.summary).toBe("Test summary");
    });

    test('should handle errors in summarizePost', async () => {
        // Mock the post object
        const mockPost: PostData = {
            key: "test/post-error.json",
            id: "test-error-id",
            pageHeader: {
                id: "test-error-id",
                categories: ["test"],
                author: "Test Author",
                postTemplate: "basic",
                srcVersion: "1",
                title: ""
            },
            pageBody: {
                title: "Test Error Article",
                postdate: "2025-07-30",
                meta: {
                    title: "Test Article"
                },
                content: {
                    type: "html",
                    body: "<h2>Heading</h2><p>Test content</p>"
                }
            },
            images: []
        };
        
        // Mock the invokeModel method to throw an error
        mockDataProxy.invokeModel = jest.fn().mockRejectedValue(new Error("Test error"));
        
        // Create a mock PostSubmitData for the error test
        const mockErrorJSON = {
            id: "test-error-id",
            src: "test/post-error.json",
            srcVersion: "1",
            template: "basic",
            title: "Test Error Article",
            category: "error-test",
            published_data: {},
            postInfo: {
                author: "Test Author",
                posted: "2025-07-30"
            },
            content: {
                type: "html",
                body: "<h2>Heading</h2><p>Test content</p>"
            }
        };
        
        // Call summarizePost with both arguments
        const result = await transformService.summarizePost(mockPost, mockErrorJSON);
        
        // Verify the post is still returned with an error message
        expect(result.pageBody.summary).toContain("Error generating summary");
    });
});