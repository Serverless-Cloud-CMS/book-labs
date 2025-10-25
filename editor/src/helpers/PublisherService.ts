import {ICMSCrudService, type MetaData} from "../helpers/ICMSCrudService";
import {editor_config} from "../editor_config";
import {EndPoint, endpoints} from "../editor_endpoints";
import {CatalogEntry} from "./CatalogEntry";
import CMSPublisher from "../cms-services/CMSPublisher";
import PublisherDelegateDAO from "./PublisherDelegateDAO";

// type Listener = (event: string, payload: unknown) => void;

export interface IDataBus {
    addListener(listener: IListener): void;
    removeListener(listener: IListener): void;
    notify(event: string, payload: unknown): void;
}
interface IListener {
    notify(event: string, payload: unknown): void;
}

export class DataBus implements IDataBus{
    listeners: IListener[] = [];
    addListener(listener: IListener) {
        console.info(`Adding Listener: ${listener.constructor.name}`);
        this.listeners.push(listener);
    }
    removeListener(listener: IListener) { this.listeners = this.listeners.filter(v => v !== listener); }
    notify(event: string, payload: unknown) {
        console.info(`Event: ${event} with Listeners ${this.listeners.length}`);
        this.listeners.forEach(f => {
            console.info(`Notifying: ${f.constructor.name}`);
            f.notify(event, payload)
        });
    }
}


export class PublisherService implements IListener{
    private svc: ICMSCrudService | null;

    constructor(service_instance: ICMSCrudService | null = null) {
        this.svc = service_instance;
    }

    setService(service_instance: ICMSCrudService) {
        this.svc = service_instance;
    }

    private ensureSvc(): ICMSCrudService {
        if (!this.svc) throw new Error("ICMSCrudService not provided. Call setService() or pass in constructor.");
        return this.svc;
    }

    async notify(event: string, payload: unknown) {
        if (event === "publish") {
            await this.publish(event, payload);
        }else if (event === "release") {
            await this.release(event, payload);
        }else if (event === "catalog.publish") {
            console.log("Catalog Publish Event");
            await this.publishCatalog(event, payload);
        }
    }

    async publish(event: string, payload: unknown) {
        //Save Over for Publishing Events
        const publishedKey = payload as string;
        // Transform and copy for Cataloging
        for (const endpoint of editor_config.EndPoints){
            if (endpoint.Type.toLowerCase() === "publish" && endpoint.CatalogEndPoints.Enabled) {
                await this.transformPostAndCatalog(publishedKey, endpoints.Preview);
            }
        }

    }

    async release(event: string, payload: any) {
        // Transform and copy for Cataloging
        for (const endpoint of editor_config.EndPoints){
            if (endpoint.Type.toLowerCase() === "release") {
                if (endpoint.CatalogEndPoints.Enabled) {
                    await this.releasePost(payload, (endpoints as any)["Release"] as EndPoint);
                }else if (endpoint.CatalogEndPoints.Enabled === false && endpoint.CatalogEndPoints.EventBusName !== "") {
                    await this.releasePostEvent(payload, endpoint);
                }
            }
        }

    }

    async publishCatalog(event: string, payload: unknown) {
        // Copy Catalog Details to Preview Catalog Endpoint
        for (const endpoint of editor_config.EndPoints){
            if (endpoint.Type.toLowerCase() === "publish") {
                const catalog = payload as CatalogEntry;
                await this.ensureSvc().publishCatalog(catalog, endpoints.Preview);
                await this.releaseCatalog(event, payload);
            }
        }
    }

    async releaseCatalog(event: string, payload: unknown) {
        const catalog = payload as CatalogEntry;
        for (const endpoint of editor_config.EndPoints){
            // Release is only used in Editor Managed Workflows
            if (endpoint.Type.toLowerCase() === "release" && endpoint.CatalogEndPoints.Enabled) {
                await this.ensureSvc().publishCatalog(catalog, (endpoints as any)["Release"] as EndPoint);
            }
        }
    }


    /**
     * Publishes the Post and Transforms plus converts to a Catalog Entry, assumes the Editor is acting as Content API
     */
    async transformPostAndCatalog(postKey: string, endpoint_config: EndPoint): Promise<void> {

        const pubSvc = new CMSPublisher(new PublisherDelegateDAO(this.ensureSvc(), editor_config, endpoint_config));
        const {post,catalogEntry}= await pubSvc.publishContent(postKey, endpoint_config.AIEnabled);
        console.log(`Catalog Entry URL: ${catalogEntry.src}`);

        // 4) Update post metadata
        // Page Header as Original Post ID which is used for MetaData ID
        const metaData: MetaData = {
            postKey: post.key,
            src: editor_config.MetaDataPrefix + post.pageHeader.id,
            id: post.pageHeader.id,
            published_data: {
                id: post.id,
                key: post.key
            },
            published_date: new Date().toISOString(),
            ai_image_generated: false,
            source: {
                key: post.key
            },
            [endpoint_config.Name.toLowerCase()]: {
                catalogEntryUri: catalogEntry.src
            },
            [endpoint_config.StateName]: true,
            released: false,
        };

        await this.ensureSvc().create(editor_config.MetaDataBucket, metaData.src, metaData as MetaData);
    }


    /**
     * Release a post that was previously published. Updates release state and metadata.
     */
    async releasePost(message: any, endpoint_config: EndPoint): Promise<void> {
        const svc = this.ensureSvc();
        const pubSvc = new CMSPublisher(new PublisherDelegateDAO(svc, editor_config, endpoint_config));

        // Expecting post.published_data.key points to the staging artifact
        const metaData = await this.ensureSvc().getMetaData(message.transform.post.metadata.key);
        console.log(`Releasing ${JSON.stringify(metaData)}`);
        const catalogEntry = await pubSvc.catalogDelegate(metaData.source.key);
        console.log(`Catalog Entry URL: ${catalogEntry.src}`);

        (metaData as any)[endpoint_config.StateName] = true;
        (metaData as any)[endpoint_config.Name.toLowerCase()] = {
            catalogEntryUri: catalogEntry.src
        };

        // Updating Site Map
        await pubSvc.publishCatalog(metaData.id!,catalogEntry,catalogEntry.categories[0]);
        //Saving MetaData
        await this.ensureSvc().create(editor_config.MetaDataBucket, metaData.id!, metaData as MetaData);
    }

    /**
     * Sends an event to trigger release of a post if not already released.
     */
    async releasePostEvent(message: any, endpoint_config: EndPoint): Promise<void> {
        console.log("Sending Release Event - " + JSON.stringify(message));
        await this.ensureSvc().sendEvent(message, endpoint_config);
    }


}