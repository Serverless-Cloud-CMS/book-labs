# Change log for CMS Book Labs - Node 22 and Security Updates - 06/2026

## lab3

# lab3 Changes
* infra/docker/Dockerfile: Upgraded the base Node.js image from version 20 to version 22.


## lab6

# lab6 Changes
* website/buildspec.yml: Upgraded Node.js runtime version from 20 to 22 in the buildspec.
* website/src/helpers/DataService.ts: Switched data fetching implementation from Axios to the native Fetch API.
* website/src/App.tsx: Updated catalog link generation to use the catalog data key as the identifier instead of the item's internal ID.
* website/src/__tests__/DataService.test.js: Refactor DataService unit tests to use global `fetch` mocking instead of `axios` for API interaction testing.
* website/package.json: Removed `cms-helper` and `axios` dependencies from `website/package.json`.


## lab7

# lab7 Changes
* editor/buildspec.yml: Updated Node.js runtime version from 20 to 22 in the buildspec.
* editor/package.json: Updated AWS SDK dependencies to version 3.1039.0 in `editor/package.json`.
* editor/src/helpers/PublisherService.ts: Refactors event bus publishing condition to simplify checks for disabled catalog endpoints.
* editor/src/editor/ToolbarPlugin.tsx: The "Release Post" button now executes the release action when clicked.
* editor/src/helpers/ICMSCrudService.ts: Removed duplicate `sendEvent` method signature from `ICMSCrudService` interface.


## lab8

# lab8 Changes
* cms-helper/src/AWSDAO.ts: Updates the AWS region for the Bedrock Runtime Client to `us-west-2` across all initialization paths.
* services/ci/buildspec-package.yml: Updated Node.js runtime version in CI buildspec to 22.
* cms-helper/template.yaml: Updated compatible runtimes in `cms-helper/template.yaml` to use Node.js 22.x.
* cms-helper/src/index.ts: Removes `CMSClient` export from `cms-helper/src/index.ts`.
* cms-helper/buildspec.yml: Updated Node.js runtime version to 22 for build processes.
* services/transform-app/template.yaml: Updated Lambda runtime and build method to use Node.js 22.x across services.
* services/transform-app/package.json: Updated TypeScript definitions for Node.js to version 22.19.18 and removed the axios dependency.
* cms-helper/package.json: Updated TypeScript definitions and upgraded multiple AWS SDK clients to version 3.1039.0.


## lab9

# lab9 Changes
* .gitignore: Updates `.gitignore` to exclude generated output files (`.output.txt`) and Python virtual environments (`.venv`).
* cms-helper/package.json: Added `winston` for logging capabilities and updated `@types/node` dependency constraint.
* cms-helper/src/AWSDAO.ts: Updates image generation payload structure to interface with Stability AI Stable Image Core instead of the Titan Image Generator.
* services/shared/sam-tests/test-template.yaml: Updated SAM test template to use wildcard ARNs for Nova Micro and added support for Stability Image Core and parameterized Nova Micro models.
* services/transform-app/src/config.ts: Updated AI models for summarization and image generation, and refined the image prompt generation constraints to limit output length to 77 characters.
* services/transform-app/package.json: Added Winston logging dependency and integrated multiple AWS SDK clients (Bedrock, DynamoDB, S3, SNS, etc.) for expanded service capabilities.
* services/transform-app/template.yaml: Updated SemanticVersion to 6.3.4, upgraded Lambda runtime to nodejs22.x, and modified Bedrock model ARNs to include wildcard usage and add a new stable image core model.


## lab10

* services/indexer-api/template.yaml: Updated the Node.js runtime environment from `nodejs20.x` to `nodejs22.x` across the indexer API service.
* services/indexer-api/package.json: Updated TypeScript definitions and upgraded multiple AWS SDK clients to version 3.1039.0.


## lab11

# lab11 Changes
* services/dynamodb-app/event.json: Adds a sample EC2 Instance State-change Notification event structure to `services/dynamodb-app/event.json`.
* services/dynamodb-app/catalog_event.json: Added `catalog_event.json` to define the structure for site update events processed by the DynamoDB application.
* services/workflow-app/template.yaml: Updated workflow application resources to use Node.js 22.x runtime and build method.
* services/shared/sam-tests/test-template.yaml: Introduces `TestIndexerRole` resource definition within the SAM test template.
* services/workflow-app/package.json: Updated `@types/node` and `@aws-sdk/client-sfn` dependencies to newer versions.


## lab13

* services/workflow-app/package.json: Standardized versions for several AWS SDK clients and removed the axios dependency.
* cms-helper/package.json: Updated the build script to simplify dependency installation during the build process.
* services/workflow-app/src/JiraService.ts: Migrated Jira API calls from using Axios to the native globalThis.fetch API.
* services/workflow-app/template.yaml: Updated SemanticVersion to 8.1.4 and upgraded several Lambda runtimes from nodejs20.x to nodejs22.x.
* services/transform-app/package.json: Updated the `@types/node` dependency to version 22.13.10.
* services/workflow-app/src/__tests__/JiraService.test.ts: Refactor JiraService tests to use `globalThis.fetch` instead of `axios` for mocking HTTP requests.


## lab14

* No changes to report for lab14 based on provided partial analysis and running changelog context.


## lab15

* services/dynamodb-app/template.yaml: Updated Lambda runtimes from nodejs20.x to nodejs22.x across multiple resources.
* services/dynamodb-app/package.json: Updated TypeScript types and synchronized versions for various AWS SDK clients to 3.1039.0.

## lab16

* No changes to report for lab16 based on provided partial analysis and running changelog context.
