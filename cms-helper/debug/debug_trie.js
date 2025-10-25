const ContentTrie = require('../ContentTrie');

// Create a ContentTrie instance
const contentPrefix = 'content/';
const mediaPrefix = 'media/';
const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);

// Test with a simple paragraph
const pHtml = '<p>This is a paragraph element</p>';
trie.populateTree(pHtml, 'root', 0);
console.log('Paragraph output:');
console.log(JSON.stringify(trie.toJSON(), null, 2));

// Clear the trie
while(trie.length > 0) trie.pop();

// Test with a link
const linkHtml = '<p>Paragraph with <a href="https://example.com">link</a></p>';
trie.populateTree(linkHtml, 'root', 0);
console.log('\nLink output:');
console.log(JSON.stringify(trie.toJSON(), null, 2));
console.log('Links array:');
console.log(JSON.stringify(trie.links, null, 2));

// Clear the trie
while(trie.length > 0) trie.pop();

// Test with a list
const listHtml = '<ul><li>Item 1</li><li>Item 2</li></ul>';
trie.populateTree(listHtml, 'root', 0);
console.log('\nList output:');
console.log(JSON.stringify(trie.toJSON(), null, 2));

// Clear the trie
while(trie.length > 0) trie.pop();

// Test with a table
const tableHtml = '<table><thead><tr><th>Header 1</th></tr></thead><tbody><tr><td>Cell 1</td></tr></tbody></table>';
trie.populateTree(tableHtml, 'root', 0);
console.log('\nTable output:');
console.log(JSON.stringify(trie.toJSON(), null, 2));

// Clear the trie
while(trie.length > 0) trie.pop();

// Test with a pre element
const preHtml = '<pre class="editor__code" data-language="javascript">function example() {\n  console.log(\'This is a code block\');\n}</pre>';
trie.populateTree(preHtml, 'root', 0);
console.log('\nPre output:');
console.log(JSON.stringify(trie.toJSON(), null, 2));

// Clear the trie
while(trie.length > 0) trie.pop();

// Test with an image
const imgHtml = '<img src="media/test-image.jpg" alt="Test Image" width="300" height="200">';
trie.populateTree(imgHtml, 'root', 0);
console.log('\nImage output:');
console.log(JSON.stringify(trie.toJSON(), null, 2));
console.log('Stage images:');
console.log(JSON.stringify(trie.stage_images, null, 2));

// Clear the trie
while(trie.length > 0) trie.pop();

// Test with empty content
const emptyHtml = '';
trie.populateTree(emptyHtml, 'root', 0);
console.log('\nEmpty content output:');
console.log(JSON.stringify(trie.toJSON(), null, 2));