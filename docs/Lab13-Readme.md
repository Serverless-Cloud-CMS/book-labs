# Lab 13
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->
## Overview
This lab deploys the Workflow Serverless Application updates for using Step Functions and JIRA access.  

The Workflow application is a serverless application that uses AWS Step Functions to manage the workflow of content publishing and indexing.  The application also integrates with JIRA to create issues for content that needs to be reviewed or approved.

## Prerequisites
- Completion of previous labs 1 and 2 (infrastructure and account setup)
- AWS account and credentials
- GitHub Account and repository access
- JIRA account and credentials
- Docker Lab Image Built and Running - See General ReadMe for instructions
- [Lab 9](../Lab09-Readme.md) completed to create the CMS Editor and User
- 
## Lab Instructions

### 1. Run the Init Script
The local environment must be initialized to run the Workflow application.  This will install the necessary dependencies and set up the local environment for testing.  It will also validate the required pre-requisites are met for the Terraform to run successfully.
To initialize the local environment, run the following command in the terminal:
```bash
[node@lab13 src]$ . ./init.sh
```

You can also, just re-run the docker-run.sh script that will re-execute the init.sh script and start the Docker Lab Image.  This will ensure the local environment is set up correctly and all dependencies are installed.

### 2. Run the updated Jest Tests
To test the Workflow function using Jest and the provided scripts, run the following commands in the terminal:
```
[node@lab13 src]$ cd services/workflow-app
[node@lab13 workflow-app]$ npm install
[node@lab13 workflow-app]$ npm test
```

### 3. Deploy the Root Terraform Template
This will publish the Workflow Serverless Application updates and branch details.  The Workflow application will be published to the Serverless Application Repository (SAR) and the CI/CD pipeline will be updated to use the new version of the Workflow application.

The Terraform will run the shared SAM testing resources and will generate anew local.json file used by the following SAM tests.  

- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.

The Workflow CI/CD will now stay locked on this branch and any updates will need to be done on this lab branch,  The Workflow Application version has been incremented to a major version.


```hcl
"ticket": {
  "JIRA_USER": "${data.aws_ssm_parameter.jira-username.value}",
  "JIRA_DOMAIN": "${data.aws_ssm_parameter.jira-domain.value}",
  "JIRA_TOKEN": "${data.aws_ssm_parameter.jira-token.value}",
  "JIRA_PROJECTID": "${data.aws_ssm_parameter.jira-projectid.value}",
  "JIRA_ISSUEID": "${data.aws_ssm_parameter.jira-issueid.value}",
  "WORKFLOW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
  "PREVIEW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
  "RELEASE_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
  "WORKFLOW_PUBLISH_BUCKET_PREFIX": "metadata/"
}
```
### 4. Run the SAM Tests
Running SAM tests requires SAM access to Docker to run local containers.  This means the Docker Lab Image must be running and the user must have access to the Docker socket.  Otherwise, run the test locally on your machine with the SAM CLI installed.

To test the Workflow function using SAM and the provided scripts, run the following commands in the terminal:
```bash
[node@lab13 src]$ cd services/workflow-app
[node@lab13 workflow-app]$ ./run_tests.sh
```
This script will run the SAM local invoke command to test the Workflow function locally using the provided event JSON files.

The tests will validate the Workflow function's ability to handle different events and scenarios, including creating and updating JIRA issues, managing content states, and handling release events.

### 5. Review the IaC templates
- [template.yaml](../services/workflow-app/template.yaml)
- [main.tf](../services/shared/sam-tests/main.tf)
- [test-template.yaml](../services/shared/sam-tests/test-template.yaml)

## New Artifacts Generated
- SAM Testing Resources
    - S3 Buckets
    - Test Event Bridge
    - local.json file with updated local values
- Workflow Serverless Application CI/CD Pipeline Updates
- New Major Version Workflow Serverless Application Published to SAR (Serverless Application Repository)
- JIRA Integration for content review and approval

## Summary
The goals of the book and labs should be starting to be realized how it is very easy to swap new services in and out of the CI/CD pipeline.  The Workflow application is a great example of how to use Step Functions to manage the workflow of content publishing and indexing.  The integration with JIRA allows for better tracking and management of content that needs to be reviewed or approved.

The use of LLM AI to summarize and generate content for the tickets is a powerful feature that can help automate the content review process.    

## Reference Documentation
- SAM CLI Documentation: [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference.html)
- Jest Documentation: [Jest](https://jestjs.io/docs/getting-started)
- AWS Lambda Documentation: [AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)
- AWS Step Functions Documentation: [AWS Step Functions](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html)
- AWS Bedrock Documentation: [AWS Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html)