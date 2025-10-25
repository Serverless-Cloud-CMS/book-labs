import CatalogEntry from '../CatalogEntry';
import PostFactory from '../PostFactory';
import fs from 'fs';
import { PostData, PostSubmitData } from '../IPostData';

describe('CatalogEntry', () => {
    let postFactory: PostFactory;
    const contentPrefix = 'content/';
    const mediaPrefix = 'media/';
    const mediaConfig = { image: 'images', song: 'songs' };
    const paragraph_tests = "<p class=\"editor-paragraph\" dir=\"ltr\"><span style=\"white-space: pre-wrap;\">A Test of Content Types</span></p>";

    beforeEach(() => {
        postFactory = new PostFactory(contentPrefix, mediaPrefix, mediaConfig);
    });

    test('should create a CatalogEntry with correct properties', () => {
        const data = JSON.parse(fs.readFileSync("./src/__tests__/data/pub_basic_post.json", {encoding: 'utf8'})) as PostSubmitData;
        // Ensure data has the content property structure expected by transform
        data.content = data.content || { type: 'html', body: paragraph_tests };
        data.content.body = paragraph_tests;
        const post = postFactory.transform(data);
        
        // Ensure images have the correct structure with src property
        if (!post.images || !post.images.length) {
            post.images = [{
                src: 'test/image.jpg',
                pubSrc: 'test/image.jpg',
                type: 'thumbnail',
                title: "test title",
                description: "",
                order :0,
                tags:[],
                alt: "test alt"
            }];
        }
        const post2 = JSON.parse(JSON.stringify(post)) as PostData;
        const catalogEntry = new CatalogEntry(post2, "", "data/catalog");
        const id = post.id;
        
        expect(catalogEntry.id).toBe(`${post2.pageHeader.id}`);
        expect(catalogEntry.src).toBe(`data/catalog/content/EditorKey.${id}.Gb5OTgYmGpUrcu2SYek_dMsIHGEyI.vh.json`);
        expect(catalogEntry.title).toBe('Editor Updates');
        expect(catalogEntry.postdate).toBe("2025-01-30");
        expect(catalogEntry.categories).toEqual(['general']);
        expect(catalogEntry.author).toBe('JR');
        expect(catalogEntry.template).toBe('basic');
        expect(catalogEntry.srcVersion).toBe(post2.pageHeader.srcVersion);
        expect(catalogEntry.content).toEqual([{ "p": [{ "text": "A Test of Content Types" }] }]);
    });
});