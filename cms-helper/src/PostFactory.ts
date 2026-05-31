// Import ContentTree from JavaScript file
import {PostData, PostSubmitData,PostMedia} from "./IPostData";
import ContentTree from './ContentTrie.js';
import {IPostFactory} from "./IPostFactory";
import logger from './Logger.js';


interface MediaConfigMap {
  [key: string]: string;
}

/**
 *
 * @constructor
 */
class PostFactory implements IPostFactory{
  private post: PostData;
  private stagedMedia: PostMedia[];
  private publishPrefix: string;
  private mediaPrefix: string;
  private mediaConfig: MediaConfigMap;
  private mediaStagePrefix: string;
  private source!: PostSubmitData;
  private ai_image_generated: boolean;

  constructor(
    contentPrefix: string,
    mediaPrefix: string,
    mediaConfig: MediaConfigMap,
    mediaStagePrefix: string = "stage/"
  ) {
    this.post = {
      key: "",
      id: "",
      pageHeader: {
        id: "",
        categories: [],
        postTemplate: "basic",
        author: "",
        srcVersion: "",
        title: "",
      },
        pageBody: {
            title: "",
            summary: "",
            postdate: "",
            content: null
        },
        images: []
    }
    this.stagedMedia = [];
    this.publishPrefix = contentPrefix;
    this.mediaPrefix = mediaPrefix;
    this.mediaConfig = mediaConfig;
    this.mediaStagePrefix = mediaStagePrefix;
    this.ai_image_generated = false;
  }

  getStageMedia(): PostMedia[] {
    return this.stagedMedia;
  }

  /**
   *
   * @returns Post object
   */
  getPost(): PostData {
    return this.post;
  }

  setAIImageGenerated(): void {
    this.ai_image_generated = true;
  }

  isAIImageGenerated(): boolean {
    return this.ai_image_generated;
  }

  /**
   * Transform the Post
   *
   * @param data
   * @returns Post
   */
  transform(data: PostSubmitData): PostData {
    // Save source
    this.source = data;

    const id = "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c =>
      // TypeScript needs type assertions here for the crypto operations
      (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & 15) >> +c / 4).toString(16)
    );
    
    this.post.id = id;
    this.post.key = this.publishPrefix + data.src.split("/").pop()!.split(".")[0] + "." + id + ".json";
    
    // Page Header
    this.addPostHeader(data.id);
    logger.debug("Post Hdr: ", this.post.pageHeader);
    
    this.addPostBody();
    logger.debug("Post Body: ", this.post.pageBody);
    
    this.addPostMedia();
    logger.debug("Post Media: ", this.post);
    
    return this.post;
  }

  /**
   * Add Post Header
   *
   * @param postId
   */
  addPostHeader(postId: string): void {
    Object.assign(this.post, {
      pageHeader: {
        title: this.source.title || '',
        id: postId,
        postTemplate: this.source.template || 'basic',
        categories: this.source.category instanceof Array ? this.source.category : [this.source.category || ''],
        srcVersion: this.source.srcVersion,
        author: this.source.postInfo.author || '',
        published_data: this.source.published_data
      }
    });
  }

  /**
   * Add Post Body
   */
  addPostBody(): void {
    this.post.pageBody = {
      title: this.source.title || '',
      summary: "",
      postdate: this.source.postInfo.posted || (new Date()).toISOString(),
      content: null
    };
    
    interface ContentParsers {
      [key: string]: (c: string) => any;
    }
    
    const contentParser: ContentParsers = {
      html: (c: string) => {
        const parsed_html_tree = new ContentTree(this.publishPrefix, this.mediaStagePrefix, this.publishPrefix);
        parsed_html_tree.populateTree(c, 'root', 0);
        return parsed_html_tree;
      },
      text: (c: string) => {
        return contentParser.html(`<p>${c}</p>`);
      },
      default: (c: string) => {
        return c;
      }
    };

    const type = this.source.content.type || 'default';
    this.post.pageBody.content = contentParser[type](this.source.content.body);
  }

  /**
   * Add Post Media
   */
  addPostMedia(): void {
    logger.debug("Media: ", this.source.media);
    
    const providedMedia: PostMedia[] = (this.source.media || []).map((mediaData) => {
      return {
        title: mediaData.key.split("/").pop(),
        description: mediaData.description,
        type: mediaData.type,
        order: mediaData.order,
        tags: mediaData.tags,
        origSrc: mediaData.key,
        pubSrc: mediaData.key,
        src: mediaData.key,
        alt: mediaData.alt || "Media image"
      } as PostMedia;
    });

    // Add Thumbnails if present
    if ('thumbnail' in this.source && this.source.thumbnail) {

      let key_tb =  this.source.thumbnail.key;
      if (key_tb.startsWith("https")) {
        key_tb = key_tb.split("/").slice(3).join("/");
      }

      const thumbnail_media: PostMedia = {
        title: key_tb.split("/").pop()!,
        description: this.source.thumbnail.key,
        type: "thumbnail",
        order: 0,
        tags: [],
        origSrc: key_tb,
        pubSrc: key_tb,
        src: key_tb,
        alt: "Thumbnail image"
      } ;
      providedMedia.push(thumbnail_media);
    }

    this.stagedMedia = [...providedMedia];
    logger.debug("Staged Media: ", this.stagedMedia);
  }

  addToMediaStage(mediaData: PostMedia): void {
      this.stagedMedia.push(mediaData);
  }

  /**
   * Had Media Util Method
   *
   * @returns {boolean}
   */
  hasMedia(): boolean {
    return this.stagedMedia.length > 0;
  }

  /**
   * Add Publish Media
   *
   * @param data
   * @param versionId
   * @returns Media Object
   */
  addPublishedMedia(data: PostMedia, versionId: string): PostMedia {
    const mediaData = JSON.parse(JSON.stringify(data)) as PostMedia;
    const filename = mediaData.pubSrc.split("/").pop()!;
    const name_split = filename.split(".");
    name_split[name_split.length - 1] = `${versionId}.${name_split[name_split.length - 1]}`;
    //mediaData.pubSrc = this.mediaStagePrefix + name_split.join(".");
    mediaData.src = this.mediaPrefix + name_split.join(".");
    const media_type = this.mediaConfig[mediaData.type];

    if (media_type === "images") {
      this.post.images.push(mediaData);
    }

    return mediaData;
  }
}

export default PostFactory;
