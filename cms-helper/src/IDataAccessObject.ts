// Define AWS credentials interface
export interface AWSCredentials {
  region: string;
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string;
  };
}

// Define image generation parameters interface
export interface ImageGenerationParams {
  prompt: string;
  negativePrompt?: string;
  size: string;
  format?: string;
  cfgScale?: number;
}

export interface MediaItem {
    type: MediaType;
    key: string;
    data: any;
    contentType: string;
}

export enum MediaType {
    images,
    songs,
    post
}

// Main AWSDAO Interface
export interface IDataAccessObject<T,S,K> {

  //Data Operations
  get(query: T): Promise<any>;
  list(query: T): Promise<any>;
  save(target: S): Promise<any>;
  copy(src_item: string, target_item: string, src_bucket: string, target_bucket: string): Promise<any>;
  delete(query: T): Promise<any>;
  describe(item: string, bucket: string): Promise<{ item: string; data: any }>;
  versions(item: string, versionStart: string, bucket: string): Promise<{ item: string; data: any }>;
  
  // Data transformation
  responseDataToJSON(data: any): Promise<any>;

  // Messaging Operations
  postEvent(messageBody: any, eventEndPoint: string): Promise<any>;

  // AI Operations
  invokeModel(prompt: string, modelId: string): Promise<string>;
  invokeImageModel(params: ImageGenerationParams, modelId: string): Promise<{ data: Buffer }>;
  saveImage(item: string, imageData: Buffer, bucket: string): Promise<any>;
}