interface PublishConfig {
    bucket?: string;
    prefix: string;
}

interface SiteConfig {
    bucket?: string;
    content_prefix: string;
    media_prefix: string;
    album_prefix: string;
    catalog_image_prefix: string;
}

interface AppConfig {
    publish_config: PublishConfig;
    site_config: SiteConfig;
    index_complete_notification_source: string;
    index_complete_notification_eventbus: string;
    index_type?: string;
    catalog_table: string;
    media_config: Record<string, string>;
    AIEnabled: boolean;
    local_db_host: string;
    use_local_db: boolean;
    API_prefix: string;
}

const config: AppConfig = {
    publish_config: {
        bucket: process.env.PUBLISH_BUCKET,
        prefix: "ready-to-publish/",
    },
    site_config: {
        bucket: process.env.SITE_BUCKET,
        content_prefix: "data/catalog",
        media_prefix: "data/images/",
        album_prefix: "data/songs/",
        catalog_image_prefix: "data/catalog/images",
    },
    index_complete_notification_source: process.env.INDEX_NOTIFICATION_SOURCE || "",
    index_complete_notification_eventbus: process.env.INDEX_NOTIFICATION_BUS|| "",
    index_type: process.env.INDEX_CONTENT_TYPE,
    catalog_table: process.env.TABLE_NAME || "local_catalog",
    media_config: {song: "songs", image: "images"},
    AIEnabled: false,
    API_prefix: "data/catalog/site-data?type=",
    local_db_host: process.env.DYNAMODBHOST || "",
    use_local_db: process.env.LOCAL_DB === "true" || false,
};

export default config;
