import config from './config';
import {IDataAccessObject, MediaItem, MediaType} from "/opt/nodejs/IDataAccessObject.js"
import {EventObject} from "/opt/nodejs/EventBuilder.js";
import {PostData, PostSubmitData} from "/opt/nodejs/IPostData.js";
import {PostMedia} from "/opt/nodejs/IPostData.js";
import {IPostFactory} from "/opt/nodejs/IPostFactory.js";
import {Buffer} from 'buffer'; // Add Buffer import
import {promptMarkdown} from "./prompt"
import logger from "/opt/nodejs/Logger.js";
import {S3Item, S3Query, S3QueryResult} from "/opt/nodejs/AWSDAO.js";

// Add global declarations for console and Buffer if needed
/* eslint-disable no-undef */

export class JSONMedia implements MediaItem {
    contentType: string;
    type: MediaType;
    constructor(public key: string, public data: any) {
        this.key = key;
        this.type = MediaType.post;
        this.contentType = "application/json";
        this.data = JSON.stringify(data, null, 0);
    }
}

export class Service {

    private transformEvent: EventObject;
    private data_proxy: IDataAccessObject<S3Query, S3Item, S3QueryResult>;
    private factory: IPostFactory;
    private configs = config;

    constructor(init: { event: EventObject, dataProxy: IDataAccessObject<S3Query,S3Item,S3QueryResult>, factory: IPostFactory }) {
        this.transformEvent = init.event;
        this.data_proxy = init.dataProxy;
        this.factory = init.factory;
    }

    async postTransformEvent(event: EventObject, post: PostData, hasAIGeneration: boolean): Promise<any> {
        try {
            const result = {
                status: "Content Transform Success",
                event: event.delete ? "delete ObjectRemoved" : "Updated",
                post: {
                    key: post.key,
                    published_data: post.pageHeader.published_data,
                    bucket: this.configs.publish_config.bucket,
                    name: event.delete ? "delete ObjectRemoved" : "Updated",
                    ai_image_generated: hasAIGeneration
                },
                messageId: ""
            };

            const e_message = {transform: result, source: this.configs.publish_config.event_source};
            const resp = await this.data_proxy.postEvent(e_message, this.configs.publish_config.notification);
            result.messageId = resp.MessageId;
            return result;

        } catch (err: any) {
            logger.error("Exception: ", err);
            throw new Error("General Error on Transform Item: " + err);
        }

    }

    async transform(): Promise<{ post: PostData, hasAIGeneration: boolean }> {
        try {
            const resp = await this.data_proxy.get({key:this.transformEvent.key, bucket:this.transformEvent.bucket});
            const data = await resp.data.Body.transformToString();
            const transformed_post = await this.processPost(JSON.parse(data) as PostSubmitData);
            await this.savePost(transformed_post);
            return {post: transformed_post, hasAIGeneration: this.factory.isAIImageGenerated()};
        } catch (err) {
            logger.error("Exception: ", err);
            throw new Error("General Error on Transform Item: " + err);
        }
    };

    async processPost(data: PostSubmitData): Promise<any> {
        const item = data;
        try {
            if ("template" in item) {
                logger.debug("Processing Post: ", item);

                this.factory.transform(item);
                let post = this.factory.getPost();
                post = await this.summarizePost(post, item);

                // Check if the post has images, if not, generate one
                if (!this.hasImages()) {

                    logger.debug("No images found in post. Generating an AI image...");

                    // Generate an image prompt from the post summary
                    const summary = post.pageBody.summary || "";
                    const imagePrompt = await this.generateImagePrompt(summary);

                    // Generate an image using the prompt
                    const imageData = await this.generateImage(imagePrompt);

                    // Save the generated image and add it to the post
                    await this.saveGeneratedImage(imageData, post);
                    this.factory.setAIImageGenerated();
                    logger.debug("AI image generation and addition to post completed successfully");

                }

                await this.processMedia();
                return post;
            } else {
                logger.debug("Error: No Template Attribute");
                throw new Error("Error: No Template Attribute");
            }
        } catch (error) {
            logger.error("Error in AI image generation process:", error);
            logger.debug("Continuing post processing without AI image generation");
        }
    }

    async summarizePost(post: PostData, data: PostSubmitData): Promise<PostData> {
        try {
            // Clean the post content for AI summarization
            const cleanedPost = this.cleanJsonForAI({
                meta: post.pageBody.meta || {},
                content: data.content || {}
            });

            // Use the cleaned content for summarization
            const content = JSON.stringify(cleanedPost.content.body);

            // Read the prompt template from prompt.md
            //const promptPath = path.resolve(path.dirname(new URL(import.meta.url).pathname), 'prompt.md');

            // const promptPath = path.join(__dirname, 'prompt.md');
            const promptTemplate = promptMarkdown || this.configs.prompt;

            // Replace the {{content}} placeholder with the actual content
            const prompt = promptTemplate.replace('{{content}}', content);

            // Call the AI model with the formatted prompt
            const result = await this.data_proxy.invokeModel(prompt, this.configs.summary_model);
            logger.debug(`Model result: ${result}`);

            // Parse the JSON response
            let parsedResult;
            try {
                // Find the JSON object in the response - it may be enclosed in markdown code blocks
                const jsonMatch = result.match(/```(?:json)?\s*(\{[\s\S]*?})\s*```/) || [null, result];
                const jsonString = jsonMatch[1];
                parsedResult = JSON.parse(jsonString);
            } catch (parseError) {
                logger.error("Error parsing model response:", parseError);
                parsedResult = {summary: "Error parsing model response"};
            }

            // Extract the summary from the parsed result
            const summary = parsedResult.summary || "No summary generated";
            logger.debug(`Summary: ${summary}`);

            // Set the summary in the post
            post.pageBody.summary = summary;

            logger.debug("Post after summarization:", post);

            // Add additional AI-generated metadata if available
            if (parsedResult.estimated_read_time) {
                post.pageHeader.estimatedReadTime = parsedResult.estimated_read_time;
            }
            if (parsedResult.sentiment) {
                post.pageHeader.sentiment = parsedResult.sentiment;
            }
            if (parsedResult.accuracy_score) {
                post.pageHeader.accuracyScore = parsedResult.accuracy_score;
            }

            return post;
        } catch (error: any) {
            logger.error("Error in summarizePost:", error);
            // Still return the post even if summarization fails
            post.pageBody.summary = "Error generating summary: " + error.message;
            return post;
        }
    }

    async savePost(post: PostData): Promise<any> {
        const target = this.configs.publish_config;
        const filename = post.key.split("/").pop();
        const key = `${target.prefix}${filename}`;
        return this.data_proxy.save({key: key, bucket: target.bucket, media: new JSONMedia(key, post)});
    };

    /**
     * Checks if the post contains any images
     * @returns {boolean} - True if the post contains images, false otherwise
     */
    hasImages(): boolean {
        try {
            const stageMedia = this.factory.getStageMedia();
            if (!stageMedia || stageMedia.length === 0) {
                logger.debug("No media found in post");
                return false;
            }
            const hasImageMedia = stageMedia.some((media: any) => {
                return media.origSrc && (
                    media.origSrc.toLowerCase().endsWith('.jpg') ||
                    media.origSrc.toLowerCase().endsWith('.jpeg') ||
                    media.origSrc.toLowerCase().endsWith('.png') ||
                    media.origSrc.toLowerCase().endsWith('.gif') ||
                    media.origSrc.toLowerCase().endsWith('.webp')
                );
            });
            logger.debug(`Post ${hasImageMedia ? 'has' : 'does not have'} images`);
            return hasImageMedia;
        } catch (error) {
            logger.error("Error checking for images:", error);
            return false;
        }
    }

    async generateImagePrompt(summary: string): Promise<string> {
        try {
            if (!summary) {
                throw new Error("Cannot generate image prompt: summary is empty");
            }

            // Replace the placeholder in the image prompt template with the actual summary
            const promptTemplate = this.configs.image_prompt;
            const prompt = promptTemplate.replace('<INSERT POST SUMMARY HERE>', summary);

            // Call the AI model to generate a creative image prompt
            const imagePrompt = await this.data_proxy.invokeModel(prompt, this.configs.summary_model);
            logger.debug(`Generated image prompt: ${imagePrompt}`);

            return imagePrompt;
        } catch (error: any) {
            logger.error("Error generating image prompt:", error);
            throw new Error(`Failed to generate image prompt: ${error.message}`);
        }
    }

    /**
     * Generates an image using AWS Bedrock Titan Image Generator
     * @param {string} prompt - The image prompt
     * @returns {Buffer} - The generated image as a buffer
     */
    async generateImage(prompt: string): Promise<Buffer> {
        try {
            if (!prompt) {
                throw new Error("Cannot generate image: prompt is empty");
            }

            logger.debug("Generating image with prompt:" +  prompt);

            // Define the negative keywords to avoid text, words, titles, etc.
            const negativePrompt = "text, words, titles, product names, labels, letters, numbers, logos, companies, typography";

            // Define the image generation parameters
            const params = {
                prompt: prompt,
                negativePrompt: negativePrompt,
                size: "512x512",
                format: "png",
                cfgScale: 9.0
            };

            // Call the AWS Bedrock Titan Image Generator
            const imageResponse = await this.data_proxy.invokeImageModel(params, this.configs.image_model);

            if (!imageResponse || !imageResponse.data) {
                throw new Error("Failed to generate image: empty response from image model");
            }

            logger.debug("Image generated successfully");
            return imageResponse.data;
        } catch (error: any) {
            logger.error("Error generating image:", error);
            throw new Error(`Failed to generate image: ${error.message}`);
        }
    }

    /**
     * Saves the generated image and adds it to the post
     * @param {Buffer} imageData - The generated image data
     * @param {Object} post - The post object
     * @returns {Object} - The media object describing the saved image
     */
    async saveGeneratedImage(imageData: Buffer, post: PostData): Promise<PostMedia> {
        try {
            if (!imageData) {
                throw new Error("Cannot save image: image data is empty");
            }

            if (!post || !post.key) {
                throw new Error("Cannot save image: invalid post object");
            }

            const source = this.configs.stage_config;
            const timestamp = new Date().getTime();
            // Property possibly undefined after pop
            const postIdRaw = post.key.split("/").pop();
            const postId = postIdRaw ? postIdRaw.replace(".json", "") : "unknown";

            const imageName = `ai-generated-${postId}-${timestamp}.png`;
            const imagePath = `${source.media_prefix}${imageName}`;

            logger.debug(`Saving generated image to ${imagePath} in bucket ${source.bucket}`);

            // Save the image to the post's media location
            await this.data_proxy.saveImage(imagePath, imageData, source.bucket);

            // Create a media object for the image
            const mediaObject: PostMedia = {
                origSrc: imagePath,
                pubSrc: imagePath,
                src: imagePath,
                title: "AI generated image for post",
                order: 0,
                tags:["ai"],
                type: "thumbnail",
                alt: "AI generated image for post",
                description: "AI generated image for post",
            };

            // Add the image to the post as a Teaser Media
            this.factory.addToMediaStage(mediaObject);

            logger.debug("Image added to post successfully:" + mediaObject);

            // Return the media object
            return mediaObject;
        } catch (error: any) {
            logger.error("Error saving generated image:", error);
            throw new Error(`Failed to save generated image: ${error.message}`);
        }
    }

    async processMedia(): Promise<void> {
        try {
            const source = this.configs.stage_config;
            const target = this.configs.publish_config;
            // Get stage media and filter to only valid MediaData items
            const stageMedia = this.factory.getStageMedia();

            logger.debug("Stage Media: " + JSON.stringify(stageMedia));
            const versionLookup = stageMedia.map(async (rec: PostMedia) => {
                const meta = await this.data_proxy.versions(rec.pubSrc, "", source.bucket);
                const latestVersion = meta.data.Versions.find((x: { IsLatest: boolean; }) => x.IsLatest);
                if (latestVersion) {
                    return {origSrc: rec.origSrc, version: latestVersion.VersionId};
                }
                return undefined;
            });
            const versionList = await Promise.all(versionLookup);
            const copyOps = versionList.map((version: any, i: number) => {
                if (!version || !version.origSrc || !version.version) return;
                // Use stageMedia[i] as MediaObject, but cast to MediaData if needed
                const mediaData = stageMedia[i] as PostMedia; // If addPublishedMedia expects MediaData
                const data = this.factory.addPublishedMedia(mediaData, version.version);
                if (!version.origSrc || !data.pubSrc) return;
                logger.debug(`Copying media: ${version.origSrc}  ${data.pubSrc}`);
                return this.data_proxy.copy(version.origSrc, data.pubSrc, source.bucket, target.bucket);
            });
            await Promise.all(copyOps);
        } catch (e: any) {
            logger.error("Process Media Error \n\n" + e);
            throw new Error(e);
        }
    };

    cleanJsonForAI(jsonPayload: { meta: any, content: any }) {
        try {
            if (!jsonPayload) {
                throw new Error("Invalid JSON payload: payload is empty");
            }
            const cleanedPayload = JSON.parse(JSON.stringify(jsonPayload));
            if (!cleanedPayload.content || !cleanedPayload.content.body) {
                return cleanedPayload;
            }
            if (cleanedPayload.content.type === "html") {
                let htmlContent = cleanedPayload.content.body;
                htmlContent = htmlContent.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "");
                htmlContent = htmlContent.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
                htmlContent = htmlContent.replace(/\s+style=['"][^'"]*['"]*/gi, "");
                htmlContent = htmlContent.replace(/\s+class=['"][^'"]*['"]/gi, "");
                htmlContent = htmlContent.replace(/\s+dir=['"][^'"]*['"]/gi, "");
                htmlContent = htmlContent.replace(/\s+id=['"][^'"]*['"]/gi, "");
                htmlContent = htmlContent.replace(/<(?!\/?(h[1-6]|a|img|p|pre)\b)[^>]*>/gi, "");
                htmlContent = htmlContent.replace(/<p>\s*<\/p>/gi, "");
                htmlContent = htmlContent.replace(/\s{2,}/g, " ");
                cleanedPayload.content.body = htmlContent.trim();
            }
            if (cleanedPayload.meta) {
                cleanedPayload.meta = {
                    title: cleanedPayload.meta.title,
                    author: cleanedPayload.meta.author,
                    dateSaved: cleanedPayload.meta.dateSaved
                };
            }
            if (cleanedPayload.published_data) delete cleanedPayload.published_data;
            if (cleanedPayload.preview) delete cleanedPayload.preview;
            if (cleanedPayload.source) delete cleanedPayload.source;

            return cleanedPayload;
        } catch (error: unknown) {
            logger.error("Error cleaning JSON for AI:", error);
            throw new Error(`Failed to clean JSON for AI: ${error}`);
        }
    }


}