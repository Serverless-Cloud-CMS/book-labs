# Lab 10
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->
## Overview
This lab deploys the Indexer Serverless Application CI/CD pipeline.  The CI/CD pipeline is shared among all the Serverless Applications. 

The Indexer provides the ability to index the content from the Editor and Blog websites.  The Indexer is a Serverless Application that uses AWS Lambda, S3, and EventBridge to process and index content.

## Prerequisites
- Completion of previous labs 1 and 2 (infrastructure and account setup)
- AWS account and credentials
- GitHub Account and repository access
- Docker Lab Image Built and Running - See General ReadMe for instructions
- 
## Lab Instructions

### 1. Run the Jest Tests
To test the Indexer function using Jest and the provided scripts, run the following commands in the terminal:
```
[node@lab10 src]$ cd services/indexer-api
[node@lab10 indexer-api]$ npm install
[node@lab10 indexer-api]$ npm test
```

### 3. Deploy the Root Terraform Template
This is necessary since the root Terraform updates the branch that the Pipeline is listening to build the service and shared test infrastructure.

- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.

The Indexer CI/CD will stay locked on this branch and any updates will need to be done on this lab branch,

### 4. Run the SAM Tests
Running SAM tests requires SAM access to Docker to run local containers.  This means the Docker Lab Image must be running and the user must have access to the Docker socket.  Otherwise, run the test locally on your machine with the SAM CLI installed.

To test the Indexer function using SAM and the provided scripts, run the following commands in the terminal:
```bash
[node@lab10 src]$ cd services/indexer-api
[node@lab10 indexer-api]$ ./run_tests.sh
```
This script will run the SAM local invoke command to test the Indexer function locally using the provided event JSON files.
The output will show the results of the tests, including any errors or failures.

### 5. Review the IaC templates
- [template.yaml](../services/indexer-api/template.yaml)
- [main.tf](../services/shared/sam-tests/main.tf)
- [test-template.yaml](../services/shared/sam-tests/test-template.yaml)

## New Artifacts Generated
- SAM Testing Resources
    - S3 Buckets
    - Test Event Bridge
    - local.json file with local values
- Indexer Serverless Application CI/CD Pipeline Updates
- Indexer Serverless Application Published to SAR (Serverless Application Repository)

## Summary
The two serverless applications are published to start building an end to end content transform and indexing workflow.  The book is balancing between being an example and real world scenarios of development. In this case, the two Serverless applications could be separate repos using different release patterns for publishing, they may also be public maintained Serverless Applications.  The take away is focus on artifacts to release and not large build pipelines since it makes it difficult to take advantage of micro-service release capabilities.  

Developer Experience Note: Moving to CI/CD patterns with a DevOps focus can feel like an anti-pattern to many engineers; the reason is that the first steps are building roads before the house which can feel to have less value to Product leads or other stake holders. If building something without following DevOps or these days DevSecOps best practices, should be considered throw away code otherwise you may add more development time to undo the quick decisions.  

At this time we have:
* Content Transform Service Published using a CI/CD Pipeline and GitOps.
* Indexer Service Published using a CI/CD Pipeline and GitOps
* CMS CI Pipeline for Static Web Site and Editor.

The next section will cover integrating the serverless applications in the CMS Pipeline and update the website and editor configurations, including the deployment template for the CMS application.  No code changes required for the Website or editor, just the endpoints they publish and pull content.  Hopefully, this is demonstrating the power of configuration based services and CI/CD pipelines to provide a robust architecture for evolving product and services.

## Reference Documentation
- SAM CLI Documentation: [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference.html)
- Jest Documentation: [Jest](https://jestjs.io/docs/getting-started)
- AWS Lambda Documentation: [AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)
