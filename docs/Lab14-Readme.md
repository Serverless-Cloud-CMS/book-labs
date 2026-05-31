# Lab 14 - Workflow + JIRA + Step Functions Deployment and Integration
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->
## Overview
This lab deploys the previous lab updates to the Workflow application and integrates it with JIRA and AWS Step Functions. The Workflow application will manage the release process of content, including creating JIRA tickets for content releases and managing the state of content through the workflow.

The Step Functions use AWS Bedrock LLM to summarize the release changes and pull the post summary for review.

## Prerequisites
- Completion of previous labs 1 and 2 (infrastructure and account setup)
- AWS account and credentials
- GitHub Account and repository access
- JIRA account and credentials
- AWS Bedrock Model Deployed - Inference Versions not supported
- JIRA Project ID created for the CMS Application and the JIRA Issue Type ID created for the CMS Application
- Docker Lab Image Built and Running - See General ReadMe for instructions
- [Lab 9](../Lab09-Readme.md) completed to create the CMS Editor and User

## Lab Instructions

### 1. Review the New IaC templates
- [template.yaml](../cms/template.yaml)
- [template.yaml](../services/workflow-app/template.yaml)
- [main.tf](../main.tf)
- [template.tftpl](../infra/templates/cms/template.tftpl)

### 2. Deploy the Root Terraform Template
Deploys the CMS Application updates and branch details.
- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.

### 3. Test the CMS Application End to End

1. Login into the AWS Console to see some of the components trigger.
2. Navigate to the Editor from the previous lab
3. Login with the user created in the previous lab 9
3. Create a new Post
4. Save the Post
5. Publish the Post
- This will trigger the Workflow to update the Post and MetaData.
- The Post will be updated with the publish state and the MetaData will be updated with the publish state.
- The Post will be indexed in the Preview Indexer Application.
6. Reload the Post and the MetaData will be updated for the publish state.
7. Navigate to the website and wait a few minutes to see the post.
8. Navigate back to the Editor and select Release Post
9. This will trigger the Workflow to Create a JIRA ticket.
10. Navigate to JIRA and review the ticket created for the Post.
11. Select Done for the Ticket state.
11. The Post will be released and indexed in the Production Indexer Application.
12. Reload the Post and the MetaData will be updated for the release state.
13. Navigate to the website and wait a few minutes to see the post in the Production site.

### 6. Trouble Shooting
If you run into issues, check the following:
- Ensure the Docker Lab Image is running and you have access to the Docker socket.
- Check the CodePipeline in the AWS Console to see if there are any errors. Email should have been sent if it failed.
- Check the CloudFormation stack in the AWS Console to see if there are any errors.
- Check the Step Functions in the AWS Console to see if there are any errors in the workflow execution.
- Check the CloudWatch logs for the Lambda functions to see if there are any errors.

Each Serverless Application has its own CloudWatch log group.  The log group name is the same as the Serverless Application name.  You can find the log group in the AWS Console under CloudWatch > Log Groups.

## New Artifacts Generated
- CMS Serverless Application CI/CD Pipeline Updates
- Transformer Application Deployed
- Preview Indexer Application Deployed
- Production Indexer Application Deployed
- Updated Workflow Application Deployed 
- Static Websites Deployed
    - Preview Website
    - Editor Website
    - Production Website

## Summary
The CMS Application has evolved to the next stage using third party tools to help with Content Workflow and Release Management. The Workflow application now integrates with JIRA to create tickets for content releases and manage the state of content through the workflow. This allows for better tracking and management of content releases, as well as improved collaboration between teams.

## Reference Documentation
- SAM CLI Documentation: [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference.html)
- Jest Documentation: [Jest](https://jestjs.io/docs/getting-started)
- AWS Lambda Documentation: [AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)
- AWS Step Functions Documentation: [AWS Step Functions](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html)
- AWS Bedrock Documentation: [AWS Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html)
- JIRA Documentation: [JIRA](https://www.atlassian.com/software/jira/guides)
- JIRA Signup: [JIRA Signup](https://www.atlassian.com/software/jira/free-trial)