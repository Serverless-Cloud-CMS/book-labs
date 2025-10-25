// Define interfaces for ContentTrie

/**
 * Media item in the staging area
 */
interface StageImage {
  src: string;
  name: string;
}

/**
 * Configuration for the ContentTrie
 */
interface ContentTrieConfig {
  url: string;
  mediaPrefix: string;
  contentPrefix: string;
}

/**
 * Span object for code blocks
 */
interface SpanObject {
  text: string;
  class?: string;
  style?: string;
}

/**
 * Node attributes
 */
interface NodeAttributes {
  [key: string]: any;
  spans?: SpanObject[];
  content?: ContentTrie;
  text?: string;
  class?: string;
  style?: string;
}

/**
 * Link item
 */
interface Link {
  href: string;
}

/**
 * Default Tags
 *
 * @type {string[]}
 */
const DEFAULT_TAGS = ['b','p','h1','h2','h3','h4','h5','ul','li','a','ol','pre','img','table','tr','td','tbody','th','thead','strong','i'];
const REMOVED_TAGS = ['span','strong'];

/**
 * ContentTrie Class
 * 
 * Parses and represents HTML content as a tree structure
 */
class ContentTrie extends Array<any> {
  private valid_tags: string[];
  private remove_tags: string[];
  private links: Link[];
  private stage_images: StageImage[];
  private configs: ContentTrieConfig;

  /**
   * ContentTrie Constructor
   *
   * @param content_url - The content URL
   * @param media_prefix - The media prefix
   * @param content_prefix - The content prefix
   */
  constructor(content_url: string, media_prefix: string, content_prefix: string) {
    super();
    this.valid_tags = DEFAULT_TAGS;
    this.remove_tags = REMOVED_TAGS;
    this.links = [];
    this.stage_images = [];
    this.configs = {
      url: content_url,
      mediaPrefix: media_prefix,
      contentPrefix: content_prefix
    };
  }

  /**
   * Check and return Valid Tag
   *
   * @param tag - The tag to check
   * @returns The tag if valid, null otherwise
   */
  validTag(tag: string): string | null {
    let raw_type = tag.replace('</','').replace('<','');
    const k = raw_type.indexOf(" ") > 0 ? raw_type.indexOf(" ") : raw_type.indexOf(">");
    raw_type = raw_type.substring(0, k);
    return this.valid_tags.includes(raw_type) ? raw_type : null;
  }

  /**
   * Build the tree from a String of HTML
   *
   * @param rawDataTree - The raw HTML data
   * @param root_tag - The root tag
   * @param index - The starting index
   * @returns The final index after processing
   */
  populateTree(rawDataTree: string, root_tag: string, index: number): number {
    let complete = false;
    let content_text = "";
    while (!complete) {
      if (rawDataTree[index] === '<' && rawDataTree[index+1] !== '/') {
        const endIndex = rawDataTree.indexOf(">", index) + 1;
        const tag = this.validTag(rawDataTree.substring(index, endIndex));
        if (tag != null) {

          this.addNodeContent(null, content_text) ? content_text = "" : null;
          const subTree = new ContentTrie(this.configs.url, this.configs.mediaPrefix, this.configs.contentPrefix);

          if (['a','img'].includes(tag)) {
            this.addAttributes(tag, subTree, rawDataTree, endIndex);
          }

          if (tag === "pre") {
            // Extract attributes for code blocks
            const startIndex = rawDataTree.lastIndexOf("<", endIndex-1);
            const preTag = rawDataTree.substring(startIndex, endIndex);

            // Check if this is a code block by looking for class attribute
            if (preTag.includes("class=")) {
              try {
                // Extract attributes
                const attributes: NodeAttributes = {};
                const attributesToExtract = ["class", "spellcheck", "data-language", "data-highlight-language"];

                attributesToExtract.forEach(attr => {
                  try {
                    if (preTag.includes(attr + "=")) {
                      attributes[attr] = this.attributeValue(attr, preTag);
                    }
                  } catch (attrError: any) {
                    console.warn(`Error extracting attribute ${attr} from pre tag: ${attrError.message}`);
                  }
                });

                // If this is a code block (has editor__code class or data-language attribute)
                if (attributes.class && (attributes.class.includes("editor__code") || attributes["data-language"])) {
                  // Process the code block content
                  const codeEndTag = "</pre>";
                  const codeEndIndex = rawDataTree.indexOf(codeEndTag, endIndex);

                  if (codeEndIndex > endIndex) {
                    // Extract the code content
                    const codeContent = rawDataTree.substring(endIndex, codeEndIndex);

                    // Check for <br> tags in the content
                    const brRegex = /<br\s*\/?>/g;
                    const brPositions: number[] = [];
                    let match: RegExpExecArray | null;

                    // Find all <br> tags and their positions
                    while ((match = brRegex.exec(codeContent)) !== null) {
                      brPositions.push(match.index);
                    }

                    // If no <br> tags, process spans for the entire content
                    if (brPositions.length === 0) {
                      const spanRegex = /<span[^>]*>(.*?)<\/span>/g;
                      let spanMatch: RegExpExecArray | null;
                      const spans: SpanObject[] = [];

                      // Extract all spans from the content
                      while ((spanMatch = spanRegex.exec(codeContent)) !== null) {
                        const spanTag = spanMatch[0];
                        const spanText = spanMatch[1];
                        let spanClass = "";
                        let spanStyle = "";

                        // Extract class and style attributes from span
                        if (spanTag.includes("class=")) {
                          try {
                            spanClass = this.attributeValue("class", spanTag);
                          } catch (error) {
                            console.warn(`Error extracting class from span: ${(error as Error).message}`);
                          }
                        }

                        if (spanTag.includes("style=")) {
                          try {
                            spanStyle = this.attributeValue("style", spanTag);
                          } catch (error) {
                            console.warn(`Error extracting style from span: ${(error as Error).message}`);
                          }
                        }

                        // Create span object
                        const spanObj: SpanObject = { "text": spanText };
                        if (spanClass) spanObj.class = spanClass;
                        if (spanStyle) spanObj.style = spanStyle;

                        spans.push(spanObj);
                      }

                      // If no spans were found, use the raw content
                      if (spans.length === 0) {
                        attributes.text = codeContent;
                      } else {
                        // No <br> tags, just use spans
                        attributes.content = {
                          spans: spans
                        } as any; // Type assertion needed here
                      }
                    } else {
                      // Split the content at <br> tags
                      const segments = codeContent.split(/<br\s*\/?>/);

                      // Create a ContentTrie for the content
                      const contentTrie = new ContentTrie(this.configs.url, this.configs.mediaPrefix, this.configs.contentPrefix);

                      // Process each segment
                      for (let i = 0; i < segments.length; i++) {
                        const segment = segments[i];
                        const spanRegex = /<span[^>]*>(.*?)<\/span>/g;
                        let spanMatch: RegExpExecArray | null;
                        const segmentSpans: SpanObject[] = [];

                        // Extract all spans from this segment
                        while ((spanMatch = spanRegex.exec(segment)) !== null) {
                          const spanTag = spanMatch[0];
                          const spanText = spanMatch[1];
                          let spanClass = "";
                          let spanStyle = "";

                          // Extract class and style attributes from span
                          if (spanTag.includes("class=")) {
                            try {
                              spanClass = this.attributeValue("class", spanTag);
                            } catch (error) {
                              console.warn(`Error extracting class from span: ${(error as Error).message}`);
                            }
                          }

                          if (spanTag.includes("style=")) {
                            try {
                              spanStyle = this.attributeValue("style", spanTag);
                            } catch (error) {
                              console.warn(`Error extracting style from span: ${(error as Error).message}`);
                            }
                          }

                          // Create span object
                          const spanObj: SpanObject = { "text": spanText };
                          if (spanClass) spanObj.class = spanClass;
                          if (spanStyle) spanObj.style = spanStyle;

                          segmentSpans.push(spanObj);
                        }

                        // Add spans for this segment
                        contentTrie.addNode({ spans: segmentSpans });

                        // Add a br after each segment except the last one
                        if (i < segments.length - 1) {
                          contentTrie.addNode({ br: [] });
                        }
                      }

                      attributes.content = contentTrie;
                    }

                    // Add the code block to the tree
                    subTree.addNode(attributes);

                    // Skip to the end of the pre tag
                    index = codeEndIndex + codeEndTag.length;
                  } else {
                    // If no closing tag is found, handle as regular pre tag
                    index = subTree.populateTree(rawDataTree, tag, endIndex);
                  }
                } else {
                  // Not a code block, handle as regular pre tag
                  index = subTree.populateTree(rawDataTree, tag, endIndex);
                }
              } catch (error) {
                console.error(`Error processing pre tag: ${(error as Error).message}`);
                // Fall back to regular pre tag handling
                index = subTree.populateTree(rawDataTree, tag, endIndex);
              }
            } else {
              // Not a code block, handle as regular pre tag
              index = subTree.populateTree(rawDataTree, tag, endIndex);
            }
          } else if (tag === "img") {
            // Self Closing Tag, with no text
            index = rawDataTree.indexOf(">", index) + 1;
          } else if (rawDataTree.charAt(rawDataTree.indexOf(">", index) - 1) !== "/") {
            index = subTree.populateTree(rawDataTree, tag, endIndex);
          } else {
            // Self Closing Tag, with no text
            index = rawDataTree.indexOf(">", index) + 1;
          }

          this.addNodeContent(tag, subTree);
          this.stage_images = this.stage_images.concat(subTree.stage_images);
        } else if (this.remove_tags.includes(tag as unknown as string)) {
          // remove the tag and get raw text to save
          index = rawDataTree.indexOf(">", index) + 1;
        } else {
          // Unsupported Tag, skipping tag including raw text
          index = rawDataTree.indexOf(">", index) + 1;
        }
      } else if (rawDataTree[index] === '<' && rawDataTree[index+1] === '/') {
        const endIndex = rawDataTree.indexOf(">", index) + 1;
        const endTag = this.validTag(rawDataTree.substring(index, endIndex));
        if (endTag === root_tag) {
          this.addNodeContent(null, content_text);
          return endIndex;
        } else {
          // Closing tag with no parent - Probably line or break
          index = endIndex;
        }
      } else {
        content_text = content_text + rawDataTree[index];
        index++;
      }
      // Check to see if we are at the end to add any trailing text.
      if (index >= rawDataTree.length) {
        this.addNodeContent(root_tag, content_text);
        complete = true;
      }
    }
    return index;
  }

  /**
   * Extract an attribute value from an HTML element
   * 
   * @param attribute - The attribute name
   * @param element - The HTML element
   * @returns The attribute value
   */
  attributeValue(attribute: string, element: string): string {
    const link = element.replace(/\"/g, "'");
    const startLink = link.indexOf(attribute + "='") + attribute.length + 2;
    const endLink = link.indexOf("'", startLink);
    return link.substring(startLink, endLink);
  }

  /**
   * Add attributes to a tree node
   * 
   * @param tag - The tag name
   * @param tree - The tree to add attributes to
   * @param rawTree - The raw HTML
   * @param endIndex - The end index of the tag
   */
  addAttributes(tag: string, tree: ContentTrie, rawTree: string, endIndex: number): void {
    const startIndex = rawTree.lastIndexOf("<", endIndex-1);
    const link = rawTree.substring(startIndex, endIndex);
    let attribute = "src";
    if (tag === "a") {
      attribute = "href";
    }

    const node: { [key: string]: any } = {};
    const val = this.attributeValue(attribute, link);
    
    if (tag === "a") {
      node[attribute] = val;
      this.links.push({
        href: val
      });
      tree.addNode(node);
    } else {
      const extraAttr = ["width", "height"];
      node[attribute] = val;

      if (val.indexOf(this.configs.mediaPrefix) >= 0) {
        this.stage_images.push({
          src: val,
          name: val.split("/").pop() || ""
        });
        node[attribute] = "id::" + val.split("/").pop();
      }

      extraAttr.forEach((x) => {
        try {
          node[x] = this.attributeValue(x, link);
        } catch (e) {
          // Attribute might not exist, ignore
        }
      });
      tree.addNode(node);
    }
  }

  /**
   * Generic Add Node
   *
   * @param item - The item to add
   */
  addNode(item: any): void {
    super.push(item);
  }

  /**
   * Add Node Content, which is a helper to add text, etc
   *
   * @param tag - The tag name
   * @param content - The content to add
   * @returns Whether content was added
   */
  addNodeContent(tag: string | null, content: string | ContentTrie): boolean {
    if (typeof content === 'string') {
      if (content.length > 0) {
        if (tag === null) tag = 'text';
        const node: { [key: string]: string | ContentTrie } = {};
        node[tag] = content;
        this.addNode(node);
        return true;
      }
      return false;
    } else {
      if (content.length > 0) {
        if (tag === null) tag = 'text';
        const node: { [key: string]: string | ContentTrie } = {};
        node[tag] = content;
        this.addNode(node);
        return true;
      }
      return false;
    }
  }

  /**
   * Uniform way to get the tree
   *
   * @returns The tree as an array
   */
  toJSON(): any[] {
    return Array.from(this);
  }
}

export default ContentTrie;