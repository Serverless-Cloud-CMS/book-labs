# CMS Indexer API Service

## Overview

The Indexer API service is a critical component of the CMS Orchestration Platform that processes, indexes, and publishes content to make it available through APIs. This service handles both the preview and production content publishing stages by creating structured, searchable content indexes and exposing them through S3-backed web APIs.

## Architecture

The Indexer API service consists of two main Lambda functions:

1. **Content Indexer (indexer)**: Processes content from S3 and transforms it into a catalog format for API access.
2. **Catalog Indexer (catalogIndexer)**: Manages catalog updates and processes them into the site structure.

## Event Sources

The service responds to two types of triggers:

- **S3 Triggers**: When content is uploaded to the S3 bucket with a specific prefix and `.json` suffix
- **EventBridge Rules**: When specific events are published to the EventBridge bus

| Event Source | Description | Producer | Consumer |
|--------------|-------------|----------|----------|
| ContentReadyEvent | Content is ready for indexing | Transform Service | Indexer Service |
| CatalogUpdatedEvent | Catalog has been updated | Workflow Service | Catalog Indexer |

## Configuration

The service is configured with several parameters:

- `ContentForIndexingBucket`: Source bucket for content to be indexed
- `IndexedContentBucket`: Destination bucket for indexed content (with website configuration)
- `DeploymentPrefix`: Prefix for deployed resources
- `EventBusName`: Name of the EventBridge bus for service communication
- `WorkflowEventBusName`: Name of the EventBridge bus for workflow events
- `ContentIndexEnvironment`: The environment for indexing (preview or production)

## Key Components

### S3CatalogSvc

The core service class that handles content indexing and catalog management:

- `index()`: Main function for indexing content
- `catalogContent()`: Copies content to the catalog location
- `getSiteMenu()`: Retrieves the site menu structure
- `updateCatalog()`: Updates or creates catalogs in the site menu

### Content Processing Flow

1. Content is uploaded to the `ContentForIndexingBucket` or an event is received
2. The Lambda function processes the content and updates the site structure
3. The content is published to the `IndexedContentBucket`
4. An event is emitted to notify other services of the completed indexing

### Catalog Management

The service maintains a hierarchical catalog structure:
- Catalogs contain categories
- Categories contain content items
- The site menu maintains the overall navigation structure

### API Endpoints

The service publishes indexed content as static JSON files in an S3 bucket with website configuration, making it available through:

- `APIURL`: The main API endpoint for catalog data
- `CONTENTURL`: The endpoint for content data

## Integration with AI Services

The service integrates with Amazon Bedrock to enhance content with AI capabilities:

- Content summarization
- Content categorization
- Relevance scoring

## Development and Testing

To test the service locally:

1. Install dependencies with `npm install`
2. Configure AWS credentials
3. Run tests with `./run_tests.sh`

## Deployment

The service is deployed using AWS CloudFormation through the SAM (Serverless Application Model) framework:

```bash
sam build
sam deploy --guided
```

## Dependencies

- AWS Lambda (Node.js 20.x)
- AWS S3
- AWS EventBridge
- AWS CloudFormation
- AWS IAM
- AWS CloudWatch
- Data Layer (shared code in cms-helper)