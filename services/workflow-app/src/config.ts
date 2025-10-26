interface MetadataConfig {
    bucket: string | undefined;
    prefix: string | undefined;
}

interface WorkflowConfig {
    publish_bucket: string | undefined;
    release_bucket: string | undefined;
    transform_bucket: string | undefined;
    event_bus: string | undefined;
    event_source: string;
}

interface AppConfig {
    metadata: MetadataConfig;
    workflow: WorkflowConfig;
    summary_model: string;
}

export const config: AppConfig = {
    metadata: {
        bucket: process.env.WORKFLOW_PUBLISH_BUCKET,
        prefix: process.env.WORKFLOW_PUBLISH_BUCKET_PREFIX,
    },
    workflow: {
        publish_bucket: process.env.PREVIEW_PUBLISH_BUCKET,
        release_bucket: process.env.RELEASE_PUBLISH_BUCKET,
        transform_bucket: process.env.TRANSFORM_PUBLISH_BUCKET,
        event_bus: process.env.WORKFLOW_EVENT_BUS,
        event_source: "index.catalog.updated"
    },
    summary_model: "amazon.nova-micro-v1:0"
};

