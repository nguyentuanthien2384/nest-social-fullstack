import { describe, expect, it } from 'vitest';
import { getMediaUrl, parsePostContentAndImages } from './media';

describe('media utils', () => {
  describe('getMediaUrl', () => {
    it('returns UI Avatars fallback when path is empty', () => {
      const url = getMediaUrl(null, 'Alice Nguyen');
      expect(url).toContain('https://ui-avatars.com/api/');
      expect(url).toContain(encodeURIComponent('Alice Nguyen'));
    });

    it('returns external http(s) URLs untouched', () => {
      const external = 'https://images.unsplash.com/photo-123';
      expect(getMediaUrl(external)).toBe(external);
    });

    it('prefixes local upload paths with asset host', () => {
      expect(getMediaUrl('/uploads/avatars/a.png')).toBe(
        'http://localhost:3000/uploads/avatars/a.png',
      );
      expect(getMediaUrl('uploads/posts/b.png')).toBe(
        'http://localhost:3000/uploads/posts/b.png',
      );
    });
  });

  describe('parsePostContentAndImages', () => {
    it('strips markdown images from content and deduplicates URLs', () => {
      const content =
        'Xin chào ![one](/uploads/posts/1.png)\nNội dung ![dup](/uploads/posts/1.png) ![two](https://example.com/2.png)';
      const parsed = parsePostContentAndImages(content, [
        { url: '/uploads/posts/1.png', id: 1 },
      ]);

      expect(parsed.cleanContent).toBe('Xin chào \nNội dung');
      expect(parsed.images).toEqual([
        { url: '/uploads/posts/1.png', id: 1 },
        { url: 'https://example.com/2.png' },
      ]);
    });
  });
});

