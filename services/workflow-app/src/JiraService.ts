import axios, { AxiosRequestConfig } from 'axios';
import { KMSClient, DecryptCommand } from '@aws-sdk/client-kms';
import {PostData} from "/opt/nodejs/IPostData.js";
import {TextDecoder} from "node:util";
import { Buffer } from 'buffer';

export interface PostDetails {
  pageHeader: { title: string };
  pageBody: { summary: string };
}

export default class JiraService {
  private username: string | undefined;
  private domain: string;
  private projectId: string | undefined;
  private auth: string;
  private issuetypeId: string | undefined;
  private kmsClient: KMSClient;

  constructor(kmsClient: KMSClient| undefined) {
    this.username = process.env.JIRA_USER;
    this.domain = `https://${process.env.JIRA_DOMAIN}`;
    this.projectId = process.env.JIRA_PROJECTID;
    this.auth = '';
    this.issuetypeId = process.env.JIRA_ISSUEID;
    this.kmsClient = kmsClient || new KMSClient({});
  }

  async init(): Promise<void> {
      const CiphertextBlobKey = process.env.JIRA_TOKEN;
      if (!CiphertextBlobKey) throw new Error('JIRA_TOKEN is not set');
      const CiphertextBlob: Buffer = Buffer.from(CiphertextBlobKey, 'base64');
      const input = { CiphertextBlob };
      // @ts-expect-error - KMSClient is not typed correctly
      const command = new DecryptCommand(input);
      const data = await this.kmsClient.send(command);

      const { Plaintext } = data;
      if (!Plaintext) throw new Error('KMS did not return Plaintext');
      const token = new TextDecoder().decode(Plaintext);
      if (!this.username) throw new Error('JIRA_USER is not set');
      this.auth = Buffer.from(`${this.username}:${token}`).toString('base64');

   // this.auth = btoa(new TextEncoder().encode(`${this.username}:${token}`).toString());
  }

  async hasTicketByName(text: string): Promise<any> {
    const restURL = `${this.domain}/rest/api/2/search/?jql="Summary"~${text}`;
    return this.fetch(restURL);
  }

  async createTicket(postDetails: PostData, previewUrl: string, change_summary: string): Promise<any> {
    const restURL = `${this.domain}/rest/api/2/issue`;
    const desc = `A new/updated post titled *${postDetails.pageHeader.title}* has been published for release.\n\n` +
      `View post: ${previewUrl}` +
      '\n\n' +
      '**The post is summarized as follows and is be used in the Catalog content:**\n' +
      `${postDetails.pageBody.summary}\n` +
      '\n' +
      '**AI Change Summary:**\n' +
      `${change_summary}`;
    const data = {
      update: {},
      fields: {
        project: { id: this.projectId },
        issuetype: { id: this.issuetypeId },
        summary: `Post Approval for ${postDetails.pageHeader.title}`,
        description: desc,
      },
    };
    await this.init();
    const request: AxiosRequestConfig = {
      url: restURL,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${this.auth}`,
        Accept: 'application/json',
      },
      data: JSON.stringify(data),
    };
    try {
      const res = await axios.request(request);
      return res.data;
    } catch (error) {
      console.error('Create Ticket Error -', error);
      return error;
    }
  }

  async getTicket(ticketKey: string): Promise<any> {
    const restURL = `${this.domain}/rest/api/2/issue/${ticketKey}`;
    return this.fetch(restURL);
  }

  async addComment(ticketKey: string, comment: string): Promise<any> {
    const restURL = `${this.domain}/rest/api/2/issue/${ticketKey}/comment`;
    const data = { body: comment };
    await this.init();
    const request: AxiosRequestConfig = {
      url: restURL,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${this.auth}`,
        Accept: 'application/json',
      },
      data: JSON.stringify(data),
    };
    try {
      const res = await axios.request(request);
      return res.data;
    } catch (error) {
      console.error('Add Comment Error -', error);
      return error;
    }
  }

  async fetch(url: string): Promise<any> {
    await this.init();
    const request: AxiosRequestConfig = {
      url,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${this.auth}`,
      },
    };
    try {
      const res = await axios.request(request);
      return res.data;
    } catch (error) {
      console.error('Fetch Failed:', error);
      return error;
    }
  }
}

