/* eslint-disable no-undef */
// Needed for process and module globals

/**
 * Interface for publish configuration
 */
interface PublishConfig {
    bucket: string ;
    notification: string;
    event_source: string | undefined;
    prefix: string;
}

/**
 * Interface for stage configuration
 */
interface StageConfig {
    bucket: string;
    prefix: string;
    media_prefix: string;
    url: string | undefined;
}

/**
 * Interface for site configuration
 */
interface SiteConfig {
    bucket: string | undefined;
    content_prefix: string;
    media_prefix: string;
    catalog_prefix: string;
    default_catalog: string;
}

/**
 * Interface for media configuration
 */
interface MediaConfig {
    [key: string]: string;
}

/**
 * Interface for the entire configuration object
 */
interface Config {
    publish_config: PublishConfig;
    stage_config: StageConfig;
    site_config: SiteConfig;
    media_config: MediaConfig;
    summary_model: string;
    image_model: string;
    prompt: string;
    prompt_template?: string;
    image_prompt: string;
}

/**
 * Configuration settings for the transform application
 */
const config: Config = {
    publish_config: {
        bucket: process.env.PUBLISH_BUCKET || "",
        notification: process.env.NOTIFICATION_ENDPOINT || "",
        event_source: process.env.NOTIFICATION_EVENT_SOURCE,
        prefix: "ready-to-publish/",
    },
    stage_config: {
        bucket: process.env.STAGE_BUCKET || "",
        prefix: "stage/",
        media_prefix: "media/",
        url: process.env.STAGE_CLOUDFRONT_URL,

    },
    site_config: {
        bucket: process.env.SITE_BUCKET,
        content_prefix: "data/",
        media_prefix: "data/images/",
        catalog_prefix: "data/catalog/",
        default_catalog: "default.json",
    },
    media_config: {"image":"images","thumbnail":"images"},
    summary_model: "us.amazon.nova-micro-v1:0",
    image_model: "stability.stable-image-core-v1:1",
    prompt: "Extract the content from the HTML in the content tags and using that text summarize the content into less than 4 sentences or under 400 characters. The summary should include key points to draw them into reading more.  Write the summary as a teaser card for a listing blogs to read for an end user.   Focus on headings as the main subjects to highlight. Keep it simple, no icons, no headlines, no callouts, just the summary text.",
    image_prompt: "The following is a summary of a blog post:\n<INSERT POST SUMMARY HERE>\nGenerate a short kinetic visual prompt under 300 characters which is creative and poetic interpretations of technical terms of this summary to be used for generating an AI image.  The prompt should not contain any personal names, company names, acronyms, or product names.  The prompt should be a single sentence and not contain any punctuation, keep it under 77 characters.  The prompt should be creative and poetic in nature.",
};

// Export for ES modules
export default config;
