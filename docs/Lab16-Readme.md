# Lab 16 - DynamoDB + API Gateway Integration
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->
## Overview
The Lab will be the last one that deploys the DynamoDB API example.  The last lab is simply updating our template to use the DynamoDB SAR application.

Updating the CMS Template, allows us to replace the existing Indexer with the new one that is using DynamoDB and API Gateway.

```hcl
data "aws_serverlessapplicationrepository_application" "workflow" {
application_id = “[AWS URI]/cmslab-dynamodb-indexer—app”
semantic_version = "6.1.0"
}
```

The book uses some conventions to help evolve the code base with the books labs.  The cms/template has been hard coded with a version as shown above.  The approach will grab the latest application semantic version; which is good in most cases.  The labs allow the reader, to move back and forth between labs without having issues.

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
- [template.yaml](../services/dynamodb-app/template.yaml)
- [main.tf](../main.tf)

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
- DynamoDB + API Preview Indexer Application Deployed
- DynamoDB + API  Production Indexer Application Deployed
- Updated Workflow Application Deployed 
- Static Websites Deployed
    - Preview Website
    - Editor Website
    - Production Website

## Summary
This lab demonstrates how to integrate the DynamoDB + API Gateway application into the CMS workflow. It allows for the indexing of content using DynamoDB and API Gateway, providing a more scalable and efficient solution for content management. The lab also showcases the end-to-end process of creating, publishing, and releasing content using the updated Workflow application and JIRA integration.

The final lab that I hope has demonstrated how the CMS application evolved form using simple serverless services to a more complex and scalable architecture using DynamoDB and API Gateway. The integration with JIRA for issue tracking and the use of AWS Bedrock for content generation further enhance the capabilities of the CMS application.

## Reference Documentation
- SAM CLI Documentation: [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference.html)
- Jest Documentation: [Jest](https://jestjs.io/docs/getting-started)
- AWS Lambda Documentation: [AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)
- AWS Step Functions Documentation: [AWS Step Functions](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html)
- AWS Bedrock Documentation: [AWS Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html)
- AWS DynamoDB Documentation: [AWS DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html)
- AWS API Gateway Documentation: [AWS API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html)
- JIRA Documentation: [JIRA](https://www.atlassian.com/software/jira/guides)
- JIRA Signup: [JIRA Signup](https://www.atlassian.com/software/jira/free-trial)