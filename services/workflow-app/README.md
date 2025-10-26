# CMS Workflow Application

## Overview

The Workflow Application is a sophisticated component of the CMS Orchestration Platform that manages the content approval and publishing lifecycle. This service orchestrates the workflow from content creation through approval to final publication, integrating with JIRA for ticket management and using AWS Step Functions for workflow orchestration.

## Architecture

The Workflow Application consists of multiple serverless Lambda functions that work together to manage the content workflow:

1. **Content Processor (content)**: Initiates the workflow process when new content is ready
2. **Publish Content Processor (publishcontent)**: Handles content that has been published to preview
3. **Release Processor (release)**: Processes content that has been approved for release
4. **Ticket Processor (ticket)**: Manages JIRA ticket creation and status checking
5. **Approval Processor (approved)**: Handles content that has been approved
6. **Rejection Processor (rejected)**: Processes content that has been rejected
7. **Catalog Updates Processor (catalogUpdates)**: Manages catalog updates

These functions are orchestrated by an AWS Step Functions state machine that manages the approval workflow.

## Event Sources

The service responds to multiple event sources:

| Event Source | Description | Producer | Consumer |
|--------------|-------------|----------|----------|
| ContentReadyEvent | Content is ready for workflow processing | Transform Service | Content Processor |
| ContentPublishedEvent | Content has been published to preview | Indexer Service | Publish Content Processor |
| ContentReleasedEvent | Content has been released to production | Indexer Service | Publish Content Processor |
| ContentApprovedEvent | Content has been approved for release | Approval Processor | Release Processor |

## Workflow Process

The approval workflow follows these steps:

1. New content is received through the ContentReadyEvent
2. A Step Functions workflow is initiated
3. A JIRA ticket is created for content approval
4. The workflow periodically checks the JIRA ticket status
5. If approved, the content is prepared for release
6. If rejected (or after too many attempts), the content is rejected
7. Upon approval, events are published to trigger content release

## JIRA Integration

The service integrates with JIRA for ticket management:

- **Ticket Creation**: Creates approval tickets with content details
- **Ticket Status Checking**: Periodically checks tickets for approval status
- **Change Summaries**: Uses AI to generate summaries of content changes
- **Comments**: Updates tickets with status changes

The JiraService class handles all JIRA interactions, using AWS KMS for secure token management.

## Key Components

### JiraService

A service class that handles all JIRA interactions:

- `createTicket()`: Creates a new JIRA ticket
- `getTicket()`: Retrieves ticket information
- `addComment()`: Adds comments to tickets

### State Machine

The ApprovalStateMachine is an AWS Step Functions state machine that orchestrates the workflow:

1. **TicketStep**: Creates or checks a JIRA ticket
2. **ChoiceState**: Determines next steps based on ticket status
3. **WaitStep**: Waits before checking ticket status again
4. **RejectStep**: Handles rejected content
5. **PublishStep**: Processes approved content

### Content Handling

The service manages content through different lifecycle stages:

- **Preview Content**: Content published to the preview environment
- **Release Content**: Content approved and published to production
- **Workflow Metadata**: Metadata tracking content through the workflow

## Configuration

The service is configured with several parameters:

- `EventBusName`: Name of the EventBridge bus for service communication
- `WorkflowBucket`: Bucket for workflow metadata
- `PreviewPublishBucket`: Bucket for preview content
- `ReleasePublishBucket`: Bucket for released content
- `JIRADomain`, `JIRAUser`, `JIRAToken`: JIRA integration configuration
- `ApprovedResolutionStatus`: JIRA status indicating approval

## AI Integration

The service uses Amazon Bedrock to enhance the workflow:

- **Change Summarization**: Automatically summarizes changes between content versions
- **Content Analysis**: Provides insights for approval decisions

## Development and Testing

To test the service locally:

1. Install dependencies with `npm install`
2. Configure AWS credentials and JIRA integration
3. Run tests with `./run_tests.sh`

Test data is available in the `test-data/` directory.

## Deployment

The service is deployed using AWS CloudFormation:

```bash
sam build
sam deploy --guided
```

## Dependencies

- AWS Lambda (Node.js 20.x)
- AWS Step Functions
- AWS S3
- AWS EventBridge
- AWS KMS
- AWS CloudFormation
- AWS IAM
- AWS CloudWatch
- JIRA API
- Amazon Bedrock (for AI-powered change summaries)
- Axios (for HTTP requests)

## File Structure

- `src/`: Source code directory
  - `index.ts`: Main Lambda handler functions
  - `JiraService.js`: JIRA integration service
  - `config.ts`: Configuration settings
  - `__tests__/`: Test files
- `template.yaml`: CloudFormation template
- `run_tests.sh`: Script for running tests
- `test-data/`: Test data files