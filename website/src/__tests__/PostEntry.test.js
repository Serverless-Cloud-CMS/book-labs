import CatalogHelper from '../helpers/CatalogHelper';
import {describe, expect, it} from 'vitest';

const mockIndex = {
    header: {
        id: 'cat1',
        title: 'Test Catalog',
        description: 'A test catalog',
        image: '/test.jpg',
    },
    catalog: {
        post1: {
            id: 'p1',
            title: 'Post 1',
            content: 'Hello world',
            postdate: '2024-01-01',
            categories: ['news'],
            teaserMedia: [{src: '/img.jpg', name: 'img', tags: []}],
        },
        post2: {
            id: 'p2',
            title: 'Post 2',
            content: ['Block content'],
            postdate: '2024-01-02',
            categories: ['updates'],
            teaserMedia: [],
        },
    },
};

describe('PostEntry', () => {
    it('constructs with media', () => {
        const helper = new CatalogHelper(mockIndex);
        const post = Array.from(helper.iteratorByNewest())[1];
        expect(post.hasMedia).toBe(true);
        expect(post.media).toHaveProperty('src');
        expect(post.title).toBe('Post 1');
    });

    it('constructs without media', () => {
        const helper = new CatalogHelper(mockIndex);
        const post = Array.from(helper.iteratorByNewest())[0];
        expect(post.hasMedia).toBe(false);
        expect(post.title).toBe('Post 2');
    });

    it('getContentAsText returns text', () => {
        const helper = new CatalogHelper(mockIndex);
        const post = Array.from(helper.iteratorByNewest())[1];
        const text = post.getContentAsText();
        expect(Array.isArray(text)).toBe(true);
    });
});

