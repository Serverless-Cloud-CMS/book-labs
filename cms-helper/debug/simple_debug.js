const ContentTrie = require('../ContentTrie');

// Create a ContentTrie instance
const contentPrefix = 'content/';
const mediaPrefix = 'media/';
const trie = new ContentTrie(contentPrefix, mediaPrefix, contentPrefix);

// Test with a simple paragraph
const pHtml = '<p>This is a paragraph element</p>';
trie.populateTree(pHtml, 'root', 0);

// Print the raw trie object
console.log('Raw trie object:');
console.log(trie);

// Print the JSON output
const jsonOutput = trie.toJSON();
console.log('\nJSON output:');
console.log(JSON.stringify(jsonOutput, null, 2));

// Print the type of jsonOutput[0].p
console.log('\nType of jsonOutput[0].p:');
console.log(typeof jsonOutput[0].p);

// Print the jsonOutput[0].p directly
console.log('\njsonOutput[0].p directly:');
console.log(jsonOutput[0].p);

// Check if jsonOutput[0].p is an array
console.log('\nIs jsonOutput[0].p an array?');
console.log(Array.isArray(jsonOutput[0].p));

// Print the constructor name of jsonOutput[0].p
console.log('\nConstructor name of jsonOutput[0].p:');
console.log(jsonOutput[0].p.constructor.name);

// Print the keys of jsonOutput[0].p
console.log('\nKeys of jsonOutput[0].p:');
console.log(Object.keys(jsonOutput[0].p));

// Print the first element of jsonOutput[0].p if it's an array-like object
console.log('\nFirst element of jsonOutput[0].p:');
console.log(jsonOutput[0].p[0]);