import CatalogEntry from "./CatalogEntry.js";
import PostFactory from "./PostFactory.js";
import {PostData, PostMedia, PostSubmitData} from "./IPostData";
import {Catalog, ICMSDelegate} from "./ICMSDelegate";

export interface IPublisher {
    publishContent(postKey: string, aiSummaryEnabled: boolean ): Promise<{ post: PostData, catalogEntry: CatalogEntry }>;
    removeContent(postKey: string): Promise<void>;
}

/**
 * CMSPublisher is a class that handles the publishing of content to a CMS.
 * It provides methods to transform content, publish it, release it to a catalog, and remove content.
 * It uses a Delegate DAO (Data Access Object) to interact with the underlying data store of the client.
 * @class CMSPublisher
 * @param {DataAccessObject} dao - The Data Access Object used to interact with the data store.
 * @constructor
 * @example
 * const dao = new DataAccessObject();
 * const publisher = new CMSPublisher(dao);
 */
export class CMSPublisher implements IPublisher{
  private dao: ICMSDelegate;
  private dataUpdates: Promise<any>[];
  private PROMPT_PREFIX = "Extract the content from the JSON p keys in the following JSON and using that text summarize the text into less than 6 sentences. The summary should be written like a abstract of a blog post for exciting people to read more.  Write the summary in first person as the author. ";

  constructor(dao: ICMSDelegate) {
    this.dao = dao;
    this.dataUpdates = [];
  }

  // /**
  //  * Transform the content of a post into a PostFactory object.
  //  * @param postKey - The key of the post to transform
  //  * @returns A PostFactory object containing the transformed post
  //  */
  // private async transformContentFactory(postKey: string): Promise<PostFactory> {
  //   console.debug(`Publishing Content for ${postKey}`);
  //   const post = await this.dao.getPost(postKey);
  //   console.debug(`Post: ${JSON.stringify(post)}`);
  //   //Convert Post
  //   let factory = new PostFactory(this.dao.getPrefix(), this.dao.getMediaPrefix(), this.dao.getMediaConfig());
  //   factory.transform(post);
  //   return factory;
  // }
  //
  // /**
  //  * Publish transformed content with optional AI-generated summary
  //  * @param post - The post to publish
  //  * @param aiSummaryEnabled - Whether to enable AI summary generation
  //  * @returns The key of the transformed post
  //  */
  // private async publishTransformContent(post: PostData, aiSummaryEnabled: boolean = false): Promise<string> {
  //   try {
  //     let transformedPost = JSON.parse(JSON.stringify(post));
  //     let summary = "";
  //     if (aiSummaryEnabled) {
  //       const content = JSON.stringify(transformedPost.pageBody.content);
  //       let prompt = `${this.PROMPT_PREFIX} <content>${content}</content>`;
  //       summary = await this.dao.generateAISummary(prompt);
  //       console.log(`Summary: ${summary}`);
  //     }
  //     transformedPost.pageBody.summary = summary;
  //     console.log(`Transformed Post: ${JSON.stringify(transformedPost)}`);
  //
  //     //Save Transformed Versioned Post
  //     await this.dao.publishPost(transformedPost.key, transformedPost);
  //
  //     return transformedPost.key;
  //   } catch (e) {
  //     console.error("Failed Updating Items for Catalog: ", e);
  //     throw new Error(e as string);
  //   }
  // }

  // /**
  //  * Process and catalog a post
  //  * @param postKey - The key of the post to catalog
  //  * @returns The URL of the cataloged content
  //  */
  // async catalogDelegate(postKey: string): Promise<string> {
  //   // Catalog Entry - Release the Post to the Catalog
  //   const post = await this.dao.getPublishedObject(postKey);
  //   let entry = new CatalogEntry(post, post.pageBody.summary, this.dao.getCatalogPrefix());
  //   console.log(`1. Catalog Entry Key: ${post.key}`);
  //   let url = await this.dao.catalogContent(post, entry);
  //   console.log(`2. Catalog Entry URL: ${url}`);
  //   let dataUpdates: Promise<void>[] = [];
  //   entry.mediaTypes().forEach(x => {
  //     if (post.hasOwnProperty(x)) {
  //       console.info(`CatalogEntry Entry ${x} Queued to be Copied to Catalog Bucket`);
  //       post[x].forEach((m: { pubSrc: string, src: string }) => {
  //         dataUpdates.push(this.dao.catalogMedia(m.pubSrc, m.src));
  //       });
  //     }
  //   });
  //   //Save All Files
  //   await Promise.all(dataUpdates);
  //   return url;
  // }

  /**
   * Publish content to the catalog
   * @param postKey - The key of the post to publish
   * @param aiSummaryEnabled - Whether to enable AI summary generation
   * @returns An object containing the post and catalog entry
   */
  async publishContent(postKey: string, aiSummaryEnabled: boolean = false): Promise<{ post: PostData, catalogEntry: CatalogEntry }> {
    try {
      const post = await this.dao.getPublishedObject(postKey);
        console.log(`post: ${JSON.stringify(post)}`);
      let summary = "";
      if (aiSummaryEnabled && (!("summary" in post.pageBody) || post.pageBody.summary === "")) {
        const content = JSON.stringify(post.pageBody.content);
        const prompt = `${this.PROMPT_PREFIX} <content>${content}</content>`;
        summary = await this.dao.generateAISummary(prompt);
      } else {
        summary = post.pageBody.summary || "";
      }
      console.log(`Summary: ${summary}`);
      const catalogEntry = new CatalogEntry(post, summary, this.dao.getCatalogPrefix());
      this.dataUpdates.push(this.dao.catalogContent(catalogEntry.src));
      for (const cat of post.pageHeader.categories) {
        console.log(`Category ${cat} using ${post.pageHeader.categories}`);
        await this.publishCatalog(post, catalogEntry, cat);
      }
      console.log(`Catalog Entry: ${catalogEntry.mediaTypes}`);
      catalogEntry.mediaTypes.forEach(x => {
          console.log(`Media Type ${x}`);
        if ("images" in post) {
          console.info(`CatalogEntry Entry ${x} Queued to be Copied to Publish Bucket`);
          post.images.forEach((m: PostMedia) => {
            this.dataUpdates.push(this.dao.catalogMedia(m.pubSrc, m.src));
          });
        }
      });
      //Save All Files
      await Promise.all(this.dataUpdates);
      return { post: post, catalogEntry: catalogEntry };
    } catch (e) {
      console.error("Failed Updating Items for Catalog: ", e);
      throw new Error(e as string);
    }
  }

  /**
   * Publish a catalog item for a specific category
   * @param post - The post to publish
   * @param catalogEntry - The catalog entry
   * @param category - The category to publish to
   */
  private async publishCatalog(post: PostData, catalogEntry: CatalogEntry, category: string): Promise<void> {
    try {
      let siteHelper = await this.dao.getSiteMenu();
      let currentCatalog :Catalog = { catalog: {} };
      if (siteHelper.categoryExists(category)) {
        currentCatalog = await this.dao.getCatalog(category);
      } else {
        await this.dao.addSiteCategory(category);
      }
      //Remove Old Entries
      const oldPostKey = Object.keys(currentCatalog.catalog).find((x) => x.indexOf(post.id) >= 0);
      if (oldPostKey != null) {
        const postSrc = currentCatalog.catalog[oldPostKey].src;
        this.dataUpdates.push(this.dao.removeCatalogedContent(postSrc));
        delete currentCatalog.catalog[oldPostKey];
      }
      this.dataUpdates.push(this.dao.addCatalogItem(catalogEntry, category));
    } catch (e) {
      console.error(e);
      throw e;
    }
  }

  /**
   * Remove content from the catalog
   * @param postKey - The key of the post to remove
   */
  async removeContent(postKey: string): Promise<void> {
    try {
      const post = await this.dao.getPublishedObject(postKey);
      for (const cat of post.pageHeader.categories) {
        await this.removeCatalogItem(post, cat);
      }
      //Save All Files
      await Promise.all(this.dataUpdates);
    } catch (e) {
      console.error("Failed Removing Items for Catalog: ", e);
      throw new Error(e as string);
    }
  }

  /**
   * Remove a catalog item for a specific category
   * @param post - The post to remove
   * @param category - The category to remove from
   */
  async removeCatalogItem(post: PostData, category: string): Promise<void> {
    let siteHelper = this.dao.getSiteMenu();
    let currentCatalog = null;
    if (siteHelper.categoryExists(category)) {
      currentCatalog = await this.dao.getCatalog(category);
      //Remove Old Entries
      const oldPostKey = Object.keys(currentCatalog.catalog).find((x) => x.indexOf(post.id) >= 0);
      if (oldPostKey) {
        const postSrc = currentCatalog.catalog[oldPostKey].src;
        this.dataUpdates.push(this.dao.removeCatalogedContent(oldPostKey));
        this.dataUpdates.push(this.dao.removeCatalogItem(postSrc));
        if (post.hasOwnProperty("images") && post.images) {
          post.images.forEach((media_to_remove) => {
            this.dataUpdates.push(this.dao.removeCatalogedMedia(media_to_remove.src));
          });
        }
      }
    }
  }
}

export default CMSPublisher;