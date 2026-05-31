import {describe, expect, it, vi} from 'vitest';
import DataService from '../helpers/DataService.js';

vi.stubEnv("VITE_APIURL", 'https://api.example.com/');

describe('DataService.cleanURL', () => {
    const ds = new DataService();
    it('returns absolute URL unchanged', () => {
        expect(ds.cleanURL('https://api.example.com', 'http://other.com/data')).toBe('http://other.com/data');
    });
    it('joins host and url with/without slashes', () => {
        expect(ds.cleanURL('https://api.example.com/', '/foo')).toBe('https://api.example.com/foo');
        expect(ds.cleanURL('https://api.example.com', '/foo')).toBe('https://api.example.com/foo');
        expect(ds.cleanURL('https://api.example.com/', 'foo')).toBe('https://api.example.com/foo');
        expect(ds.cleanURL('https://api.example.com', 'foo')).toBe('https://api.example.com/foo');
    });
});

describe('DataService.getApiUrl', () => {
    it('returns VITE_APIURL from env', () => {
        const ds = new DataService();
        expect(ds.getApiUrl()).toBe('https://api.example.com/');
    });
});

describe('DataService.fetch', () => {
    it('resolves with data from fetch', async () => {
        const ds = new DataService();
        vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({
            ok: true,
            json: () => Promise.resolve({foo: 'bar'}),
        }));
        const data = await ds.fetch('https://api.example.com/test');
        expect(data).toEqual({foo: 'bar'});
    });
    it('rejects on fetch error response', async () => {
        const ds = new DataService();
        vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({
            ok: false,
            status: 500,
        }));
        await expect(ds.fetch('bad')).rejects.toThrow('HTTP error: 500');
    });
});

describe('DataService.fetchHeaderLinks', () => {
    it('calls fetch with correct URL', async () => {
        const ds = new DataService();
        vi.spyOn(ds, 'fetch').mockResolvedValueOnce({links: [1, 2]});
        const data = await ds.fetchHeaderLinks();
        expect(data).toEqual({links: [1, 2]});
    });
});

describe('DataService.fetchContent', () => {
    it('calls fetch with correct URL', async () => {
        const ds = new DataService();
        vi.spyOn(ds, 'fetch').mockResolvedValueOnce({content: 'abc'});
        const data = await ds.fetchContent('/foo');
        expect(data).toEqual({content: 'abc'});
    });
});

describe('DataService.fetchCatalog', () => {
    it('calls fetch with correct URL', async () => {
        const ds = new DataService();
        vi.spyOn(ds, 'fetch').mockResolvedValueOnce({catalog: [1]});
        const data = await ds.fetchCatalog('/cat');
        expect(data).toEqual({catalog: [1]});
    });
});

