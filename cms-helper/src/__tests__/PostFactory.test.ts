import PostFactory from '../PostFactory';
import fs from 'fs';
import { PostSubmitData } from '../IPostData';
import logger from '../Logger';

describe('PostFactory', () => {
    let postFactory: PostFactory;
    const contentPrefix = 'content/';
    const mediaPrefix = 'media/';
    const mediaConfig = { image: 'images', song: 'songs' };
    const paragraph_tests = "<p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">A Test of Content Types</span></p>";
    const table_tests = "<table class=\"editor-table\"><tbody><tr><th class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">Row Heading</span></p></th><th class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">Column 1</span></p></th><th class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">Column 2</span></p></th></tr><tr><td class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">Row 1</span></p></td><td class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">1 + 1</span></p></td><td class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">2</span></p></td></tr><tr><td class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">Row 2</span></p></td><td class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">2 + 1</span></p></td><td class=\"editor-tableCell\"><p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">3</span></p></td></tr></tbody></table>";
    const heading_tests = "<h1 class=\"editor-heading-h1\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">Heading 1</span></h1>";

    beforeEach(() => {
        postFactory = new PostFactory(contentPrefix, mediaPrefix, mediaConfig);
    });

    test('transform should correctly transform the post data', () => {
        const data = JSON.parse(fs.readFileSync("./src/__tests__/data/6a96074b-f214-4500-a85f-977ef26d10cd_code-test.fbece917-514d-4903-be01-b8df5240e0e3.json", {encoding: 'utf8'})) as PostSubmitData;

        const result = postFactory.transform(data);
        // Find and print ONLY the pre tag in the content
        const content = result.pageBody.content;
        for (let i = 0; i < content.length; i++) {
            if (content[i].pre) {
                logger.debug(JSON.stringify(content[i].pre, null, 2));
                break;
            }
        }
        expect(result).toHaveProperty('id');
        // Type assertions for pageHeader title (added by transformation)
        expect((result.pageHeader as any).title).toBe(data.title);
        expect(result.pageHeader.id).toBe(data.id);
        expect(result.pageHeader.postTemplate).toBe(data.template || 'basic');
        expect(result.pageHeader.categories).toEqual(typeof data.category === 'string' ? [data.category] : data.category);
        expect(result.pageHeader.srcVersion).toBe(data.srcVersion);
        expect(result.pageHeader.author).toBe(data.postInfo.author);
        expect(result.pageBody.title).toBe(data.title);
        expect(result.pageBody.postdate).toBe(data.postInfo.posted);
        expect(result.pageBody.content).toBeDefined();
        // Check if media exists before asserting on it
        if (data.media && data.media.length > 0) {
            expect(postFactory.getStageMedia().length).toBe(data.media.length);
            expect(postFactory.getStageMedia()[0].description).toBe(data.media[0].description);
        }
    });

    test('transform should correctly transform the html post data', () => {
        const data = JSON.parse(fs.readFileSync("./src/__tests__/data/test_pub.json", {encoding: 'utf8'})) as PostSubmitData;

        const result = postFactory.transform(data);

        expect(result).toHaveProperty('id');
        expect(result.key.split("/").length).toBe(2);
        expect(result.key.split(".").length).toBe(3);
        expect((result.pageHeader as any).title).toBe(data.title);
        expect(result.pageHeader.id).toBe(data.id);
        expect(result.pageHeader.postTemplate).toBe(data.template || 'basic');
        expect(result.pageHeader.categories).toEqual(typeof data.category === 'string' ? [data.category] : data.category);
        expect(result.pageHeader.srcVersion).toBe(data.srcVersion);
        expect(result.pageHeader.author).toBe(data.postInfo.author);
        expect(result.pageBody.title).toBe(data.title);
        expect(result.pageBody.postdate).toBe(data.postInfo.posted);
        expect(result.pageBody.content).toBeDefined();
        // Check if media exists before asserting on it
        if (data.media && data.media.length > 0) {
            expect(postFactory.getStageMedia().length).toBe(data.media.length);
            expect(postFactory.getStageMedia()[0].description).toBe(data.media[0].description);
        }
        logger.debug(result);
    });

    test('transform should correctly transform paragraph content', () => {
        const data = JSON.parse(fs.readFileSync("./src/__tests__/data/test_pub.json", {encoding: 'utf8'})) as PostSubmitData;
        data.content.body = paragraph_tests;
        const result = postFactory.transform(data);

        expect(result.pageBody.content).toBeDefined();
        expect(JSON.stringify(result.pageBody.content)).toContain('A Test of Content Types');
    });

    test('transform should correctly remove removed tags', () => {
        const data = JSON.parse(fs.readFileSync("./src/__tests__/data/test_pub.json", {encoding: 'utf8'})) as PostSubmitData;
        data.content.body = paragraph_tests;

        const result = postFactory.transform(data);

        expect(result.pageBody.content).toBeDefined();
        logger.debug(JSON.stringify(result.pageBody.content));
        expect(JSON.stringify(result.pageBody.content)).not.toContain('span');
    });

    test('transform should correctly transform table content', () => {
        const data = JSON.parse(fs.readFileSync("./src/__tests__/data/test_pub.json", {encoding: 'utf8'})) as PostSubmitData;
        data.content.body = table_tests;

        const result = postFactory.transform(data);

        expect(result.pageBody.content).toBeDefined();
        expect(JSON.stringify(result.pageBody.content)).toContain('Row Heading');
        expect(JSON.stringify(result.pageBody.content)).toContain('Column 1');
        expect(JSON.stringify(result.pageBody.content)).toContain('1 + 1');
    });

    test('transform should correctly transform heading content', () => {
        const data = JSON.parse(fs.readFileSync("./src/__tests__/data/pub_basic_post.json", {encoding: 'utf8'})) as PostSubmitData;
        // Ensure data.content exists before setting body
        if (!data.content) {
            data.content = {
                type: 'html',
                body: ''
            };
        }
        data.content.body = heading_tests;

        const result = postFactory.transform(data);

        expect(result.pageBody.content).toBeDefined();
        expect(JSON.stringify(result.pageBody.content)).toContain('Heading 1');
    });
});