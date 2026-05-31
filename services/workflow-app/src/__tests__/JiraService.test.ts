import JiraService from '../JiraService';
import {PostData} from "/opt/nodejs/index.js";
import { KMSClient } from '@aws-sdk/client-kms';

jest.mock('@aws-sdk/client-kms');

const mockSend = jest.fn();
(KMSClient as jest.Mock).mockImplementation(() => ({ send: mockSend }));

const mockEnv = (overrides: Record<string, string | undefined> = {}) => {
  process.env.JIRA_USER = overrides.JIRA_USER || 'testuser';
  process.env.JIRA_DOMAIN = overrides.JIRA_DOMAIN || 'testdomain.atlassian.net';
  process.env.JIRA_PROJECTID = overrides.JIRA_PROJECTID || '10000';
  process.env.JIRA_ISSUEID = overrides.JIRA_ISSUEID || '3';
  process.env.JIRA_TOKEN = overrides.JIRA_TOKEN || Buffer.from('token').toString('base64');
};

describe('JiraService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEnv();
  });

  it('constructs with env vars', () => {
    const svc = new JiraService(new KMSClient());
    expect(svc).toBeInstanceOf(JiraService);
  });

  describe('init', () => {
    it('sets auth on success', async () => {
      mockSend.mockResolvedValue({ Plaintext: Buffer.from('token') });
      const svc = new JiraService(new KMSClient());
      await svc.init();
      expect(svc['auth']).toBe(Buffer.from('testuser:token').toString('base64'));
    });
    it('throws if no Plaintext', async () => {
      mockSend.mockResolvedValue({});
      const svc = new JiraService(new KMSClient());
      await expect(svc.init()).rejects.toThrow('KMS did not return Plaintext');
    });
  });

  describe('createTicket', () => {
    const postDetails: PostData = {
      key: "adsd",
      id: "dadasd",
      pageHeader: {
        id: '1',
        title: 'Test Title',
        categories: ['test'],
        author: 'Tester',
        postTemplate: 'default',
        srcVersion: '1.0',
        estimatedReadTime: '5 min',
        sentiment: 'neutral',
        accuracyScore: '0.9',
        published_data: {},
        src: 'source',
      },
      pageBody: {
        title: 'Test Title',
        postdate: '2025-01-01',
        content: '<p>Test content</p>',
        summary: 'Summary',
        meta: {},
      },
      images: []
    };

    it('posts ticket and returns data', async () => {
      mockSend.mockResolvedValue({ Plaintext: Buffer.from('token') });
      globalThis.fetch = jest.fn().mockResolvedValue({
        json: jest.fn().mockResolvedValue({ key: 'JIRA-1' }),
      }) as any;
      const svc = new JiraService(new KMSClient());
      const result = await svc.createTicket(postDetails, 'http://preview', 'AI summary');
      expect(result).toEqual({ key: 'JIRA-1' });
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://testdomain.atlassian.net/rest/api/2/issue',
        expect.objectContaining({ method: 'POST' })
      );
    });

    it('returns error on fetch failure', async () => {
      mockSend.mockResolvedValue({ Plaintext: Buffer.from('token') });
      globalThis.fetch = jest.fn().mockRejectedValue(new Error('fail')) as any;
      const svc = new JiraService(new KMSClient());
      const result = await svc.createTicket(postDetails, 'http://preview', 'AI summary');
      expect(result).toBeInstanceOf(Error);
    });
  });

  describe('hasTicketByName', () => {
    it('calls fetch with correct URL', async () => {
      const svc = new JiraService(new KMSClient());
      const fetchSpy = jest.spyOn(svc, 'fetch').mockResolvedValue('ok');
      const result = await svc.hasTicketByName('foo');
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://testdomain.atlassian.net/rest/api/2/search/?jql="Summary"~foo'
      );
      expect(result).toBe('ok');
    });
  });

  describe('getTicket', () => {
    it('calls fetch with correct URL', async () => {
      const svc = new JiraService(new KMSClient());
      const fetchSpy = jest.spyOn(svc, 'fetch').mockResolvedValue('ok');
      const result = await svc.getTicket('JIRA-1');
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://testdomain.atlassian.net/rest/api/2/issue/JIRA-1'
      );
      expect(result).toBe('ok');
    });
  });

  describe('addComment', () => {
    it('posts comment and returns data', async () => {
      mockSend.mockResolvedValue({ Plaintext: Buffer.from('token') });
      globalThis.fetch = jest.fn().mockResolvedValue({
        json: jest.fn().mockResolvedValue({ comment: 'ok' }),
      }) as any;
      const svc = new JiraService(new KMSClient());
      const result = await svc.addComment('JIRA-1', 'hello');
      expect(result).toEqual({ comment: 'ok' });
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://testdomain.atlassian.net/rest/api/2/issue/JIRA-1/comment',
        expect.objectContaining({ method: 'POST' })
      );
    });

    it('returns error on fetch failure', async () => {
      mockSend.mockResolvedValue({ Plaintext: Buffer.from('token') });
      globalThis.fetch = jest.fn().mockRejectedValue(new Error('fail')) as any;
      const svc = new JiraService(new KMSClient());
      const result = await svc.addComment('JIRA-1', 'hello');
      expect(result).toBeInstanceOf(Error);
    });
  });

  describe('fetch', () => {
    it('gets data and returns json', async () => {
      mockSend.mockResolvedValue({ Plaintext: Buffer.from('token') });
      globalThis.fetch = jest.fn().mockResolvedValue({
        json: jest.fn().mockResolvedValue({ key: 'JIRA-1' }),
      }) as any;
      const svc = new JiraService(new KMSClient());
      const result = await svc.fetch('http://url');
      expect(result).toEqual({ key: 'JIRA-1' });
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'http://url',
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('returns error on fetch failure', async () => {
      mockSend.mockResolvedValue({ Plaintext: Buffer.from('token') });
      globalThis.fetch = jest.fn().mockRejectedValue(new Error('fail')) as any;
      const svc = new JiraService(new KMSClient());
      const result = await svc.fetch('http://url');
      expect(result).toBeInstanceOf(Error);
    });
  });
});
