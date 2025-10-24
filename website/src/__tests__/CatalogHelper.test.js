import CatalogHelper from '../helpers/CatalogHelper';
import {describe, expect, it} from 'vitest';

describe('CatalogHelper', () => {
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

    it('constructs and exposes catalog data', () => {
        const helper = new CatalogHelper(mockIndex);
        expect(helper.getCatalogTitle()).toBe('Test Catalog');
        expect(helper.getCatalogID()).toBe('cat1');
        expect(helper.getCatalogDescription()).toBe('A test catalog');
        expect(helper.catalogList).toBe(mockIndex.catalog);
    });

    it('iteratorByNewest yields posts in date order', () => {
        const helper = new CatalogHelper(mockIndex);
        const posts = Array.from(helper.iteratorByNewest());
        expect(posts.length).toBe(2);
        expect(posts[0].id).toBe('p2'); // Newest first
        expect(posts[1].id).toBe('p1');
    });
});

