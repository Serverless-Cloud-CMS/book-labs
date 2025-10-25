const ContentTrie = require('../ContentTrie');

// Create a ContentTrie instance
const contentPrefix = 'content/';
const mediaPrefix = 'media/';
const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);

// Test with a paragraph containing a strong tag
const strongHtml = '<p>Paragraph with <strong>strong text</strong> that should be removed</p>';
trie.populateTree(strongHtml, 'root', 0);

// Print the raw trie object
console.log('Raw trie object:');
console.log(trie);

// Print the JSON output
const jsonOutput = trie.toJSON();
console.log('\nJSON output:');
console.log(JSON.stringify(jsonOutput, null, 2));

// Print the p property directly
console.log('\nP property directly:');
console.log(trie[0].p);

// Print the text content of the p property
console.log('\nText content of p property:');
for (let i = 0; i < trie[0].p.length; i++) {
    console.log(`Item ${i}:`, trie[0].p[i]);
}

// Print the JSON output p property
console.log('\nJSON output p property:');
console.log(jsonOutput[0].p);

// Print the text content of the JSON output p property
console.log('\nText content of JSON output p property:');
for (let i = 0; i < jsonOutput[0].p.length; i++) {
    console.log(`Item ${i}:`, jsonOutput[0].p[i]);
}