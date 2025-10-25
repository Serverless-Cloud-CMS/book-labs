import {PostData, MediaType} from "./IPostData";


export interface Catalog {
    header: {
        title: string;
        image: string;
        description: string;
        id: string;
    };
    catalog: CatalogEntry[];
}

interface ContentItem {
  [key: string]: any;
}

export class CatalogEntry {

  private defaultContentPrefix: string;
  public id: string;
  public src: string;
  public title: string;
  public postdate: string;
  public categories: string[];
  public author: string;
  public template: string;
  public srcVersion: string;
  public teaserMedia: any[];
  public mediaTypes: string[];
  public content: ContentItem[];

  constructor(post: PostData, summary: string = "", prefix: string | null = null) {
    this.mediaTypes = [MediaType[MediaType.images] as string];
    this.defaultContentPrefix = prefix || "/data/catalog/content";
    this.id = this.generateId(post);
    this.src = this.generateSrc(post);
    this.title = post.pageBody.title;
    this.postdate = post.pageBody.postdate;
    this.categories = post.pageHeader.categories;
    this.author = post.pageHeader.author;
    this.template = post.pageHeader.postTemplate;
    this.srcVersion = post.pageHeader.srcVersion;
    this.teaserMedia = [];
    this.content = [];
    if (summary) {
      this.content = [{"p":[{"text":summary}]}];
    }
    else {
      this.addContentTeaser(post);
    }
    this.addMediaTeaser(post);
    console.log("Hello - " + JSON.stringify(this));
  }

  private generateId(post: PostData): string {
    return `${post.pageHeader.id}`;
  }

  private generateSrc(post: PostData): string {
    const filename = post.key.split("/").pop() || "";
    const name_split = filename.split(".");
    name_split[name_split.length - 1] = `${post.pageHeader.srcVersion}.${name_split[name_split.length - 1]}`;
    return `${this.defaultContentPrefix}/content/${name_split.join(".")}`;
  }

  /**
   * Add Content Teaser
   *
   * @param data - The post data to process
   */
  private addContentTeaser(data: PostData): void {
    const max_tease = 500;
    this.content = [];
    console.log(data.pageBody.content);
    
    if (Array.isArray(data.pageBody.content) && data.pageBody.content.length > 0) {
      console.log("here");
      let count = 0;
      for (let i = 0; i < data.pageBody.content.length; i++) {
        const cur_elem = data.pageBody.content[i];
        const key = Object.keys(cur_elem)[0];
        if (key === "p") {
          const contentFound = CatalogEntry.findText(data.pageBody.content.slice(i, data.pageBody.content.length), "p");
          this.content.push({"p":[{"text": contentFound}]});
          count = count + contentFound.length;
        }

        if (count > max_tease) {
          this.content.push({"continue": true});
          break;
        }
      }
    } else if (typeof data.pageBody.content === 'string') {
      this.content = [{"p": [{"text": data.pageBody.content.substring(0, data.pageBody.content.length > max_tease ? max_tease : data.pageBody.content.length)}]}];
    }
  }

  private addMediaTeaser(data: PostData): void {
    if ("images" in data && data.images && data.images.length > 0) {
      // Find any images with type thumbnail and return that value
      this.teaserMedia = data.images.filter(x => x.type === "thumbnail");
      if (this.teaserMedia.length === 0) {
        this.teaserMedia.push(data.images[0]);
      }
    }
  }

  static findText(node: any, tag: string): string {
    let result = "";
    if (Array.isArray(node)) {
      node.some((x) => {
        const tag_check = Object.keys(x)[0];

        if (tag_check === "text" && "text" in node[0] && tag === 'text') {
          result = x['text'];
          return true;
        }

        if (tag_check === tag) {
          result = CatalogEntry.findText(x[tag], "text");
          return true;
        } else if (tag_check !== "text") {
          const res_test = CatalogEntry.findText(x[tag_check], tag);
          if (res_test !== "") {
            result = res_test;
            return true;
          }
        }

        return false;
      });
    }

    return result;
  }
}

export default CatalogEntry;