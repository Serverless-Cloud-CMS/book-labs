import DataService from '../helpers/DataService.js';
import {describe, expect, it} from 'vitest';

describe('DataService.cleanURL', () => {
    const ds = new DataService();

    it('returns absolute URLs unchanged', () => {
        expect(ds.cleanURL('https://host.com/', 'http://example.com/test')).toBe('http://example.com/test');
        expect(ds.cleanURL('https://host.com/', 'https://example.com/test')).toBe('https://example.com/test');
    });

    it('joins host and url with single slash if both have slashes', () => {
        expect(ds.cleanURL('https://host.com/', '/test')).toBe('https://host.com/test');
    });

    it('joins host and url if only one has a slash', () => {
        expect(ds.cleanURL('https://host.com', '/test')).toBe('https://host.com/test');
        expect(ds.cleanURL('https://host.com/', 'test')).toBe('https://host.com/test');
    });

    it('adds slash between host and url if neither has a slash', () => {
        expect(ds.cleanURL('https://host.com', 'test')).toBe('https://host.com/test');
    });

    it('handles multiple leading slashes in url', () => {
        expect(ds.cleanURL('https://host.com/', '//test')).toBe('https://host.com//test');
    });

    it('handles empty url', () => {
        expect(ds.cleanURL('https://host.com/', '')).toBe('https://host.com/');
    });

    it('handles empty host', () => {
        expect(ds.cleanURL('', '/test')).toBe('/test');
        expect(ds.cleanURL('', 'test')).toBe('/test');
    });
});

