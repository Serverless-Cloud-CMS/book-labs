import {describe, expect, it} from 'vitest';
import Blog from '../helpers/ContentHelper.jsx';

// Mock import.meta.env for cleanURL
globalThis.import = {meta: {env: {VITE_APIURL: 'https://host.com/'}}};

describe('Blog.cleanURL', () => {
    it('returns absolute URL unchanged', () => {
        expect(Blog.cleanURL('https://host.com', 'http://other.com/img.jpg')).toBe('http://other.com/img.jpg');
    });
    it('joins host and url with/without slashes', () => {
        expect(Blog.cleanURL('https://host.com/', '/img.jpg')).toBe('https://host.com/img.jpg');
        expect(Blog.cleanURL('https://host.com', '/img.jpg')).toBe('https://host.com/img.jpg');
        expect(Blog.cleanURL('https://host.com/', 'img.jpg')).toBe('https://host.com/img.jpg');
        expect(Blog.cleanURL('https://host.com', 'img.jpg')).toBe('https://host.com/img.jpg');
    });
});

describe('Blog.replaceEscapedChars', () => {
    it('replaces HTML entities', () => {
        expect(Blog.replaceEscapedChars('Tom &amp; Jerry &copy;')).toBe('Tom & Jerry ©');
        expect(Blog.replaceEscapedChars('5 &gt; 3 &amp;&amp; 2 &lt; 4')).toBe('5 > 3 && 2 < 4');
    });
});

describe('Blog.findText', () => {
    it('finds text in nested tree', () => {
        const tree = [{p: [{text: 'hello'}]}];
        expect(Blog.findText(tree, 'p')).toBe('hello');
    });
    it('returns empty string for non-array', () => {
        expect(Blog.findText('notarray', 'p')).toBe('');
    });
});

describe('Blog.findAttr', () => {
    it('finds attribute in array', () => {
        const arr = [{foo: 'bar'}];
        expect(Blog.findAttr(arr, 'foo')).toBe('bar');
    });
    it('returns empty string if not found', () => {
        expect(Blog.findAttr([{bar: 1}], 'foo')).toBe('');
    });
});

describe('Blog.findKey', () => {
    it('finds key in nested array', () => {
        const arr = [{p: [{text: 'abc'}]}];
        expect(Blog.findKey(arr, 'p')).toBe('abc');
    });
});

