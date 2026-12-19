import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import { matchPath } from '../../../src/router/match-path';

describe('matchPath', () => {
  describe('literal segments', () => {
    it('matches exact path', () => {
      const result = matchPath('/about', '/about');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
      expect(result!.url).toBe('/about');
      expect(result!.params).toEqual({});
    });

    it('matches multi-segment path', () => {
      const result = matchPath('/users/list', '/users/list');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });

    it('returns null for non-matching path', () => {
      expect(matchPath('/about', '/contact')).toBeNull();
    });

    it('is case-insensitive', () => {
      const result = matchPath('/About', '/about');
      expect(result).not.toBeNull();
    });

    it('matches root path', () => {
      const result = matchPath('/', '/');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
      expect(result!.url).toBe('/');
    });

    it('root pattern partial-matches any path', () => {
      const result = matchPath('/', '/users/123');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(false);
    });

    it('root pattern with exact rejects non-root paths', () => {
      expect(matchPath('/', '/users/123', { exact: true })).toBeNull();
      expect(matchPath('/', '/about', { exact: true })).toBeNull();
    });

    it('root pattern with exact matches root', () => {
      const result = matchPath('/', '/', { exact: true });
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });

    it('strips trailing slashes', () => {
      const result = matchPath('/about/', '/about');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });
  });

  describe('named parameters', () => {
    it('extracts a single parameter', () => {
      const result = matchPath('/users/:id', '/users/123');
      expect(result).not.toBeNull();
      expect(result!.params).toEqual({ id: '123' });
      expect(result!.isExact).toBe(true);
    });

    it('extracts multiple parameters', () => {
      const result = matchPath('/users/:userId/posts/:postId', '/users/42/posts/99');
      expect(result).not.toBeNull();
      expect(result!.params).toEqual({ userId: '42', postId: '99' });
    });

    it('decodes URI components', () => {
      const result = matchPath('/search/:query', '/search/hello%20world');
      expect(result).not.toBeNull();
      expect(result!.params).toEqual({ query: 'hello world' });
    });

    it('returns null when path is too short', () => {
      expect(matchPath('/users/:id', '/users')).toBeNull();
    });

    it('partial-matches by default (non-exact)', () => {
      const result = matchPath('/users/:id', '/users/123/posts');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(false);
      expect(result!.params).toEqual({ id: '123' });
      expect(result!.url).toBe('/users/123');
    });
  });

  describe('wildcard', () => {
    it('matches all remaining segments', () => {
      const result = matchPath('/files/*', '/files/a/b/c');
      expect(result).not.toBeNull();
      expect(result!.params).toEqual({ '*': 'a/b/c' });
      expect(result!.isExact).toBe(true);
    });

    it('matches empty remaining path', () => {
      const result = matchPath('/files/*', '/files');
      expect(result).not.toBeNull();
      expect(result!.params).toEqual({ '*': '' });
    });

    it('wildcard with prefix segments', () => {
      const result = matchPath('/api/:version/*', '/api/v2/users/list');
      expect(result).not.toBeNull();
      expect(result!.params).toEqual({ version: 'v2', '*': 'users/list' });
    });
  });

  describe('exact option', () => {
    it('rejects partial match when exact=true', () => {
      expect(matchPath('/users', '/users/123', { exact: true })).toBeNull();
    });

    it('accepts full match when exact=true', () => {
      const result = matchPath('/users/123', '/users/123', { exact: true });
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });

    it('defaults to exact=false (allows partial)', () => {
      const result = matchPath('/users', '/users/123');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(false);
    });

    it('exact with params rejects extra segments', () => {
      expect(matchPath('/users/:id', '/users/123/edit', { exact: true })).toBeNull();
    });

    it('exact with params accepts exact segment count', () => {
      const result = matchPath('/users/:id', '/users/123', { exact: true });
      expect(result).not.toBeNull();
      expect(result!.params).toEqual({ id: '123' });
    });
  });

  describe('edge cases', () => {
    it('empty pathname matches root', () => {
      const result = matchPath('/', '');
      expect(result).not.toBeNull();
    });

    it('pattern longer than path returns null', () => {
      expect(matchPath('/a/b/c', '/a/b')).toBeNull();
    });

    it('both root returns exact match', () => {
      const result = matchPath('/', '/');
      expect(result!.isExact).toBe(true);
    });

    it('result includes original pattern as path', () => {
      const result = matchPath('/users/:id', '/users/42');
      expect(result!.path).toBe('/users/:id');
    });
  });

  describe('url field', () => {
    it('url reflects matched portion for partial named param match', () => {
      const result = matchPath('/users/:id', '/users/42/settings');
      expect(result).not.toBeNull();
      expect(result!.url).toBe('/users/42');
      expect(result!.isExact).toBe(false);
    });

    it('url includes all literal segments matched', () => {
      const result = matchPath('/a/b', '/a/b/c');
      expect(result).not.toBeNull();
      expect(result!.url).toBe('/a/b');
    });

    it('url for wildcard includes full path after prefix', () => {
      const result = matchPath('/static/*', '/static/img/logo.png');
      expect(result).not.toBeNull();
      expect(result!.params['*']).toBe('img/logo.png');
      expect(result!.url).toBe('/static/img/logo.png');
    });
  });

  describe('wildcard edge cases', () => {
    it('bare wildcard /* matches any path', () => {
      const result = matchPath('/*', '/anything/goes/here');
      expect(result).not.toBeNull();
      expect(result!.params['*']).toBe('anything/goes/here');
      expect(result!.isExact).toBe(true);
    });

    it('bare wildcard /* matches root', () => {
      const result = matchPath('/*', '/');
      expect(result).not.toBeNull();
      expect(result!.params['*']).toBe('');
    });

    it('wildcard with named param before it captures both', () => {
      const result = matchPath('/users/:id/*', '/users/99/posts/1/comments');
      expect(result).not.toBeNull();
      expect(result!.params['id']).toBe('99');
      expect(result!.params['*']).toBe('posts/1/comments');
    });
  });

  describe('trailing slash handling', () => {
    it('pathname with trailing slash matches pattern without', () => {
      const result = matchPath('/about', '/about/');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });

    it('both pattern and pathname with trailing slashes match', () => {
      const result = matchPath('/users/', '/users/');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });

    it('multiple trailing slashes are stripped', () => {
      const result = matchPath('/about///', '/about');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });

    it('root pattern keeps single slash (not stripped)', () => {
      const result = matchPath('/', '/');
      expect(result).not.toBeNull();
      expect(result!.url).toBe('/');
    });
  });

  describe('case insensitivity', () => {
    it('mixed case pattern matches lowercase path', () => {
      const result = matchPath('/Users/Profile', '/users/profile');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });

    it('uppercase path matches lowercase pattern', () => {
      const result = matchPath('/dashboard', '/DASHBOARD');
      expect(result).not.toBeNull();
      expect(result!.isExact).toBe(true);
    });
  });
});
