interface PublishConfig {
  bucket: string;
  prefix: string;
}

interface SiteConfig {
  bucket: string | undefined;
  site_menu: string;
  media_prefix: string;
  catalog_prefix: string;
  catalog_image_prefix: string;
  title: string;
  version: string;
}

interface MediaConfig {
  [key: string]: string;
}

interface Config {
  publish_config: PublishConfig;
  index_complete_notification_source: string | undefined;
  index_complete_notification_eventbus: string | undefined;
  index_type: string | undefined;
  site_config: SiteConfig;
  media_config: MediaConfig;
  AI_enabled: boolean;
  summary_model: string;
}

const config: Config = {
  publish_config: {
    bucket: process.env.PUBLISH_BUCKET || "",
    prefix: "ready-to-publish/",
  },
  index_complete_notification_source: process.env.INDEX_NOTIFICATION_SOURCE,
  index_complete_notification_eventbus: process.env.INDEX_NOTIFICATION_BUS,
  index_type: process.env.INDEX_CONTENT_TYPE,
  summary_model: "amazon.nova-micro-v1:0",
  site_config: {
    bucket: process.env.SITE_BUCKET,
    site_menu: "data/catalog/site-data",
    media_prefix: "data/images/",
    catalog_prefix: "data/catalog",
    catalog_image_prefix: "data/catalog/images",
    title: process.env.CMS_SITE_TITLE || "CMS Example",
    version: process.env.CMS_VERSION || "1.0.0"
  },
  media_config: {"song":"songs","image":"images"},
  AI_enabled: false
};

export default config;