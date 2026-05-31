# Lab #
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->
## Overview
The lab builds on the previous lab 8 by adding in the actual source code, tests, and SAM (Serverless Application Model) test flows.

The Transform Application takes Editor content and transforms it into a common JSON schema for down stream services that will be built in later labs.  

## Prerequisites
- Completion of previous labs 1 and 2 (infrastructure and account setup)
- AWS account and credentials
- GitHub Account and repository access
- Docker Lab Image Built and Running - See General ReadMe for instructions

## Lab Instructions

### 1. Update the DevOps User Permissions
The template in the infra/devops folder has been updated to add events permissions.
` "events:*"`

This is required to allow the DevOps user to create and manage EventBridge Event Rules and Targets.

- Navigate to the AWS Console as your elevated user setup in the first part of the book.
- Go to the CloudFormation Global Stack created in Lab2
- Update the Stack with the new template in the `infra/devops` folder.

### 2. Run the Jest Tests
To test the Transform function using Jest and the provided scripts, run the following commands in the terminal:
```
[node@lab9 src]$ cd services/transform-app
[node@lab9 transform-app]$ npm install
[node@lab9 transform-app]$ npm test
-----------------|---------|----------|---------|---------|----------------------------------------
File             | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s                       
-----------------|---------|----------|---------|---------|----------------------------------------
All files        |   32.21 |    36.91 |   23.14 |    32.3 |                                                                          
 CatalogEntry.js |   74.62 |    51.51 |    87.5 |   75.38 | 24,66-73,83-87,91-92,115-123            
 ContentTrie.js  |   68.42 |    72.22 |      50 |   67.74 | 64,68,77-79,113-116,121-157,173,178,183 
 EventObject.js  |   56.52 |    51.28 |   44.44 |   56.52 | 13,27,30,39,49-55,71,82-91,101,108-126  
 PostFactory.js  |   69.09 |    48.48 |   53.33 |   69.09 | 19-27,93-96,128-129,153-191                                                  
-----------------|---------|----------|---------|---------|----------------------------------------
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        13.123 s
Ran all test suites.

Navigate back to the Transformer source (services/transform) and run the same commands.
npm install && npm test
---------------------|---------|----------|---------|---------|--------------------------
File                 | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s        
---------------------|---------|----------|---------|---------|--------------------------
All files            |   65.51 |       20 |    90.9 |   65.11 |                          
 TransformService.js |    87.5 |       40 |     100 |    87.3 | 22-23,38-39,54-55,99-100 
 config.js           |     100 |      100 |     100 |     100 |                          
 index.js            |       0 |        0 |       0 |       0 | 1-46                     
---------------------|---------|----------|---------|---------|--------------------------

Test Suites: 2 passed, 2 total
Tests:       6 passed, 6 total
Snapshots:   0 total
Time:        1.946 s
Ran all test suites.
```

### 3. Deploy the Root Terraform Template
This is necessary since the root Terraform updates the branch that the Pipeline is listening to build the service and shared test infrastructure.

- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.

The Transform CI/CD will stay locked on this branch and any updates will need to be done on this lab branch,

### 4. Run the SAM Tests
Running SAM tests requires SAM access to Docker to run local containers.  This means the Docker Lab Image must be running and the user must have access to the Docker socket.  Otherwise, run the test locally on your machine with the SAM CLI installed.

To test the Transform function using SAM and the provided scripts, run the following commands in the terminal:
```bash
[node@lab9 src]$ cd services/transform-app
[node@lab9 transform-app]$ ./run_tests.sh
```
This script will run the SAM local invoke command to test the Transform function locally using the provided event JSON files.
The output will show the results of the tests, including any errors or failures.

### 5. Review the IaC templates
- [template.yaml](../services/transform-app/template.yaml)
- [main.tf](../services/shared/sam-tests/main.tf)
- [main.tf](../main.tf)
- [run_tests.sh](../services/transform-app/run_tests.sh)

## New Artifacts Generated
- SAM Testing Resources
  - S3 Buckets
  - Test Event Bridge
- Transform Serverless Application CI/CD Pipeline Updates
- Transform Serverless Application Published to SAR (Serverless Application Repository)

## Summary
The Lab 9 Terraform deployed the Transform CI Pipeline and the SAM Shared resources for testing.  The idea of a .local file has been introduced to support the testing and security best practices.  The .local allows local values that may be sensitive to be used but not checked in since the .git_ignore file protects this aspect and values are encrypted in the file that are sensitive.

The idea of SAM testing using sam local invoke was introduced and can be reviewed in the run_tests script for an end to end run time.

The Transform Lambda has been completed and the next step is to review and deploy the indexer service which is what receives the content.

## Reference Documentation
- SAM CLI Documentation: [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference.html)
- Jest Documentation: [Jest](https://jestjs.io/docs/getting-started)
- AWS Lambda Documentation: [AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)