import ContentTrie from '../ContentTrie';
import fs from 'fs';

describe('ContentTrie', () => {
    // Constants for test configuration
    const contentPrefix = 'content/';
    const mediaPrefix = 'media/';
    const testDataPath = './src/__tests__/data/pub_all_elements_post.json';
    
    // Load test data once for all tests
    let testData: any;
    let htmlContent: string;
    
    beforeAll(() => {
        testData = JSON.parse(fs.readFileSync(testDataPath, { encoding: 'utf8' }));
        htmlContent = testData.content.body;
    });
    
    // Helper function to create a ContentTrie instance and populate it with HTML
    function createPopulatedTrie(html: string): { trie: ContentTrie, json: any[] } {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        trie.populateTree(html, 'root', 0);
        return {
            trie: trie,
            json: trie.toJSON()
        };
    }
    
    // Helper function to extract specific HTML elements for testing
    function extractElement(html: string, tagName: string, includeClosingTag = true): string | null {
        const startTag = `<${tagName}`;
        const endTag = includeClosingTag ? `</${tagName}>` : '';
        
        const startIndex = html.indexOf(startTag);
        if (startIndex === -1) return null;
        
        let endIndex;
        if (includeClosingTag) {
            endIndex = html.indexOf(endTag, startIndex) + endTag.length;
        } else {
            endIndex = html.indexOf('>', startIndex) + 1;
        }
        
        return html.substring(startIndex, endIndex);
    }
    
    // Basic test for ContentTrie constructor
    test('ContentTrie constructor should initialize correctly', () => {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        
        // Instead of testing private properties, test the behavior
        // Test that valid tags work as expected
        expect(trie.validTag('<p>')).toBe('p');
        expect(trie.validTag('<h1>')).toBe('h1');
        expect(trie.validTag('<h2>')).toBe('h2');
        expect(trie.validTag('<h3>')).toBe('h3');
        expect(trie.validTag('<h4>')).toBe('h4');
        expect(trie.validTag('<h5>')).toBe('h5');
        expect(trie.validTag('<ul>')).toBe('ul');
        expect(trie.validTag('<li>')).toBe('li');
        
        // Test that invalid tags are rejected
        expect(trie.validTag('<div>')).toBe(null);
        
        // Test that the trie is properly initialized as an array
        expect(Array.isArray(trie)).toBe(true);
        expect(trie.length).toBe(0);
    });
    
    // Test for validTag method
    test('validTag should return tag name if valid, null if invalid', () => {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        
        expect(trie.validTag('<p>')).toBe('p');
        expect(trie.validTag('<h1>')).toBe('h1');
        expect(trie.validTag('<div>')).toBe(null);
        expect(trie.validTag('<span>')).toBe(null);
    });
    
    // Test for populateTree method with full HTML content
    test('populateTree should correctly parse full HTML content', () => {
        const result = createPopulatedTrie(htmlContent);
        const jsonOutput = result.json;
        
        // Verify the output is an array
        expect(Array.isArray(jsonOutput)).toBe(true);
        
        // Verify the output contains expected elements
        expect(jsonOutput.some(item => item.p)).toBe(true);
        expect(jsonOutput.some(item => item.h1)).toBe(true);
        expect(jsonOutput.some(item => item.h2)).toBe(true);
        expect(jsonOutput.some(item => item.h3)).toBe(true);
        expect(jsonOutput.some(item => item.h4)).toBe(true);
        expect(jsonOutput.some(item => item.h5)).toBe(true);
        expect(jsonOutput.some(item => item.b)).toBe(true);
        expect(jsonOutput.some(item => item.ul)).toBe(true);
        expect(jsonOutput.some(item => item.ol)).toBe(true);
        expect(jsonOutput.some(item => item.table)).toBe(true);
        
        // Verify removed tags are not in the output
        expect(jsonOutput.some(item => item.span)).toBe(false);
        expect(jsonOutput.some(item => item.strong)).toBe(false);
    });
    
    // Tests for individual HTML elements
    
    // Test for paragraph element
    test('ContentTrie should correctly parse paragraph element', () => {
        const pHtml = extractElement(htmlContent, 'p');
        const result = createPopulatedTrie(pHtml as string);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].p).toBeDefined();
        expect(jsonOutput[0].p.length).toBeGreaterThan(0);
        expect(jsonOutput[0].p[0].text).toBe('This is a paragraph element');
    });
    
    // Test for heading elements (h1-h5)
    test('ContentTrie should correctly parse heading elements', () => {
        for (let i = 1; i <= 5; i++) {
            const hHtml = extractElement(htmlContent, `h${i}`);
            const result = createPopulatedTrie(hHtml as string);
            const jsonOutput = result.json;
            
            expect(jsonOutput.length).toBeGreaterThan(0);
            expect(jsonOutput[0][`h${i}`]).toBeDefined();
            expect(jsonOutput[0][`h${i}`].length).toBeGreaterThan(0);
            expect(jsonOutput[0][`h${i}`][0].text).toBe(`Heading ${i}`);
        }
    });
    
    // Test for bold element
    test('ContentTrie should correctly parse bold element', () => {
        const bHtml = extractElement(htmlContent, 'b');
        const result = createPopulatedTrie(bHtml as string);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].b).toBeDefined();
        expect(jsonOutput[0].b.length).toBeGreaterThan(0);
        expect(jsonOutput[0].b[0].text).toBe('Bold text');
    });
    
    // Test for italic element
    test('ContentTrie should correctly parse italic element', () => {
        const iHtml = extractElement(htmlContent, 'i');
        const result = createPopulatedTrie(iHtml as string);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].i).toBeDefined();
        expect(jsonOutput[0].i.length).toBeGreaterThan(0);
        expect(jsonOutput[0].i[0].text).toBe('italic text');
    });
    
    // Test for unordered list element
    test('ContentTrie should correctly parse unordered list element', () => {
        const ulHtml = extractElement(htmlContent, 'ul');
        const result = createPopulatedTrie(ulHtml as string);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].ul).toBeDefined();
        expect(jsonOutput[0].ul.length).toBeGreaterThan(0);
        
        // Check list items
        const listItems = jsonOutput[0].ul;
        expect(listItems.length).toBeGreaterThan(0);
        expect(listItems[0].li).toBeDefined();
        expect(listItems[0].li.length).toBeGreaterThan(0);
        expect(listItems[0].li[0].text).toBe('Unordered list item 1');
        expect(listItems[1].li).toBeDefined();
        expect(listItems[1].li.length).toBeGreaterThan(0);
        expect(listItems[1].li[0].text).toBe('Unordered list item 2');
    });
    
    // Test for ordered list element
    test('ContentTrie should correctly parse ordered list element', () => {
        const olHtml = extractElement(htmlContent, 'ol');
        const result = createPopulatedTrie(olHtml as string);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].ol).toBeDefined();
        expect(jsonOutput[0].ol.length).toBeGreaterThan(0);
        
        // Check list items
        const listItems = jsonOutput[0].ol;
        expect(listItems.length).toBeGreaterThan(0);
        expect(listItems[0].li).toBeDefined();
        expect(listItems[0].li.length).toBeGreaterThan(0);
        expect(listItems[0].li[0].text).toBe('Ordered list item 1');
        expect(listItems[1].li).toBeDefined();
        expect(listItems[1].li.length).toBeGreaterThan(0);
        expect(listItems[1].li[0].text).toBe('Ordered list item 2');
    });
    
    // Test for link element
    test('ContentTrie should correctly parse link element', () => {
        const linkHtml = '<p>Paragraph with <a href="https://example.com">link</a></p>';
        const result = createPopulatedTrie(linkHtml);
        const jsonOutput = result.json;
        const trie = result.trie;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].p).toBeDefined();
        expect(jsonOutput[0].p.length).toBeGreaterThan(0);
        
        // Find the a element in the p array
        let aElement = null;
        for (let i = 0; i < jsonOutput[0].p.length; i++) {
            if (jsonOutput[0].p[i].a) {
                aElement = jsonOutput[0].p[i];
                break;
            }
        }
        expect(aElement).toBeDefined();
        expect(aElement!.a).toBeDefined();
        expect(aElement!.a.length).toBeGreaterThan(0);
        expect(aElement!.a[0].href).toBe('https://example.com');
        expect(aElement!.a[1].text).toBe('link');
    });
    
    // Test for image element
    test('ContentTrie should correctly parse image element', () => {
        const imgHtml = '<img src="media/test-image.jpg" alt="Test Image" width="300" height="200">';
        const result = createPopulatedTrie(imgHtml);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].img).toBeDefined();
        expect(jsonOutput[0].img.length).toBeGreaterThan(0);
        expect(jsonOutput[0].img[0].src).toBe('id::test-image.jpg');
        expect(jsonOutput[0].img[0].width).toBe('300');
        expect(jsonOutput[0].img[0].height).toBe('200');
        
        // We can't access private stage_images directly
        // Instead, we validate the transformation of the image src which is visible in the output
    });
    
    // Test for pre element (code block)
    test('ContentTrie should correctly parse pre element (code block)', () => {
        const preHtml = extractElement(htmlContent, 'pre');
        const result = createPopulatedTrie(preHtml as string);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].pre).toBeDefined();
        expect(jsonOutput[0].pre.length).toBeGreaterThan(0);
        
        // Check code block attributes and content
        expect(jsonOutput[0].pre[0].class).toBe('editor__code');
        expect(jsonOutput[0].pre[0]['data-language']).toBe('javascript');
        expect(jsonOutput[0].pre[0].text).toContain('function example()');
        expect(jsonOutput[0].pre[0].text).toContain('console.log');
    });
    
    // Test for table element
    test('ContentTrie should correctly parse table element', () => {
        const tableHtml = extractElement(htmlContent, 'table');
        const result = createPopulatedTrie(tableHtml as string);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].table).toBeDefined();
        expect(jsonOutput[0].table.length).toBeGreaterThan(0);
        
        // Check table structure
        const tableElements = jsonOutput[0].table;
        
        // Check thead
        let thead = null;
        for (let i = 0; i < tableElements.length; i++) {
            if (tableElements[i].thead) {
                thead = tableElements[i];
                break;
            }
        }
        expect(thead).toBeDefined();
        expect(thead!.thead.length).toBeGreaterThan(0);
        
        // Check tbody
        let tbody = null;
        for (let i = 0; i < tableElements.length; i++) {
            if (tableElements[i].tbody) {
                tbody = tableElements[i];
                break;
            }
        }
        expect(tbody).toBeDefined();
        expect(tbody!.tbody.length).toBeGreaterThan(0);
        
        // Check rows and cells
        const theadRows = thead!.thead;
        expect(theadRows[0].tr).toBeDefined();
        
        const tbodyRows = tbody!.tbody;
        expect(tbodyRows[0].tr).toBeDefined();
    });
    
    // Test for handling of tags in remove_tags array
    test('ContentTrie should handle tags in remove_tags array', () => {
        const spanHtml = '<p>Paragraph with <span>span text</span> that should be removed</p>';
        const strongHtml = '<p>Paragraph with <strong>strong text</strong> that should be removed</p>';
        
        // Test span handling
        const spanResult = createPopulatedTrie(spanHtml);
        const spanOutput = spanResult.json;
        
        expect(spanOutput.length).toBeGreaterThan(0);
        expect(spanOutput[0].p).toBeDefined();
        expect(spanOutput[0].p.length).toBeGreaterThan(0);
        
        // Verify span tag is not at the top level
        expect(spanOutput.some(item => item.span)).toBe(false);
        
        // Verify span content is preserved in the paragraph
        let spanText = '';
        for (let i = 0; i < spanOutput[0].p.length; i++) {
            if (spanOutput[0].p[i].text) {
                spanText += spanOutput[0].p[i].text;
            }
        }
        expect(spanText).toContain('Paragraph with');
        
        // Test strong handling
        const strongResult = createPopulatedTrie(strongHtml);
        const strongOutput = strongResult.json;
        
        expect(strongOutput.length).toBeGreaterThan(0);
        expect(strongOutput[0].p).toBeDefined();
        expect(strongOutput[0].p.length).toBeGreaterThan(0);
        
        // Verify strong tag is not at the top level
        expect(strongOutput.some(item => item.strong)).toBe(false);
        
        // Verify strong content is preserved in the paragraph
        let strongItems = [];
        for (let i = 0; i < strongOutput[0].p.length; i++) {
            strongItems.push(strongOutput[0].p[i]);
        }
        
        // Check that there are at least 3 items in the paragraph
        expect(strongItems.length).toBeGreaterThanOrEqual(3);
        
        // Check that the first item contains "Paragraph with"
        expect(strongItems[0].text).toBe('Paragraph with ');
        
        // Check that the second item contains the strong tag
        expect(strongItems[1].strong).toBeDefined();
        expect(strongItems[1].strong.length).toBeGreaterThan(0);
        expect(strongItems[1].strong[0].text).toBe('strong text');
        
        // Check that the third item contains "that should be removed"
        expect(strongItems[2].text).toBe(' that should be removed');
    });
    
    // Test for self-closing tags
    test('ContentTrie should handle self-closing tags', () => {
        const imgHtml = '<img src="media/test-image.jpg" alt="Test Image" width="300" height="200">';
        const result = createPopulatedTrie(imgHtml);
        const jsonOutput = result.json;
        
        expect(jsonOutput.length).toBeGreaterThan(0);
        expect(jsonOutput[0].img).toBeDefined();
        expect(jsonOutput[0].img.length).toBeGreaterThan(0);
        expect(jsonOutput[0].img[0].src).toBe('id::test-image.jpg');
        expect(jsonOutput[0].img[0].width).toBe('300');
        expect(jsonOutput[0].img[0].height).toBe('200');
    });
    
    // Test for empty content
    test('ContentTrie should handle empty content', () => {
        const emptyHtml = '';
        const result = createPopulatedTrie(emptyHtml);
        const jsonOutput = result.json;
        
        expect(Array.isArray(jsonOutput)).toBe(true);
        expect(jsonOutput.length).toBe(1);
        expect(jsonOutput[0].root).toBe('undefined');
    });
    
    // Test for attributeValue method
    test('attributeValue should extract attribute values correctly', () => {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        
        const element = '<a href="https://example.com" target="_blank">';
        expect(trie.attributeValue('href', element)).toBe('https://example.com');
        expect(trie.attributeValue('target', element)).toBe('_blank');
        
        const imgElement = '<img src="media/test-image.jpg" alt="Test Image" width="300" height="200">';
        expect(trie.attributeValue('src', imgElement)).toBe('media/test-image.jpg');
        expect(trie.attributeValue('alt', imgElement)).toBe('Test Image');
        expect(trie.attributeValue('width', imgElement)).toBe('300');
        expect(trie.attributeValue('height', imgElement)).toBe('200');
    });
    
    // Test for addAttributes method
    test('addAttributes should add attributes to the tree', () => {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        const subTree = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        const imgHtml = '<img src="media/test-image.jpg" alt="Test Image" width="300" height="200">';
        
        trie.addAttributes('img', subTree, imgHtml, imgHtml.length);
        
        // Validate the subTree contains the expected attributes
        expect(subTree.length).toBeGreaterThan(0);
        expect(subTree[0].src).toBeDefined();
        expect(subTree[0].width).toBeDefined();
        expect(subTree[0].height).toBeDefined();
        
        // Validate the transformation happened by checking the src format
        expect(subTree[0].src).toBe('id::test-image.jpg');
    });
    
    // Test for addNode method
    test('addNode should add an item to the tree', () => {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        
        trie.addNode({ p: 'Test paragraph' });
        
        expect(trie.length).toBe(1);
        expect(trie[0].p).toBe('Test paragraph');
    });
    
    // Test for addNodeContent method
    test('addNodeContent should add content with a tag to the tree', () => {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        
        // Add content with a tag
        const result1 = trie.addNodeContent('p', 'Test paragraph');
        expect(result1).toBe(true);
        expect(trie.length).toBe(1);
        expect(trie[0].p).toBe('Test paragraph');
        
        // Add content with null tag (should use 'text')
        const result2 = trie.addNodeContent(null, 'Test text');
        expect(result2).toBe(true);
        expect(trie.length).toBe(2);
        expect(trie[1].text).toBe('Test text');
        
        // Add empty content (should return false)
        const result3 = trie.addNodeContent('p', '');
        expect(result3).toBe(false);
        expect(trie.length).toBe(2);
    });
    
    // Test for toJSON method
    test('toJSON should return an array representation of the tree', () => {
        const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);
        
        trie.addNode({ p: 'Test paragraph' });
        trie.addNode({ h1: 'Test heading' });
        
        const jsonOutput = trie.toJSON();
        
        expect(Array.isArray(jsonOutput)).toBe(true);
        expect(jsonOutput.length).toBe(2);
        expect(jsonOutput[0].p).toBe('Test paragraph');
        expect(jsonOutput[1].h1).toBe('Test heading');
    });
});