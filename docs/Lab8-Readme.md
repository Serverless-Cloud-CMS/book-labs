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
In this lab the main objective is setting up the CI/CD Codepipeline stack that was just walked through.  The idea is to share the CI/CD pipeline template, but not the pipeline.  Each service will have its own pipeline to build for a specific branch.
The Lambda function will be empty and just a shell to start using the information covered on the Transform function.

General Work:
* Run the Jest Tests
* Deploy the CI/CD Pipeline
* Validate the application was published to the SAR (Serverless Application Repository)

## Prerequisites
- Completion of previous labs 1 and 2 (infrastructure and account setup)
- AWS account and credentials
- GitHub Account and repository access
- Docker Lab Image Built and Running - See General ReadMe for instructions

## Lab Instructions

### 1. Deploy the Transform Serverless Application CI/CD to AWS

- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.
- Use the provided CloudFormation and Terraform templates to deploy the Transform Serverless Application to AWS Lambda via the CI/CD pipeline.
- The Transform function is a placeholder for future development and does not contain any logic at this time.
- The CI/CD pipeline is set up to build and deploy the Transform function from the `transform` folder in the root of the repository.

### 2. Test the Transform Function

To test the Transform function using Jest and the provided scripts, run the following commands in the terminal:
```bash
[node@lab8 src]$ cd services/transform-app
[node@lab8 transform-app]$ npm install
[node@lab8 transform-app]$ npm test

> cms-transform-app@2.0.0 test /src/cms-lab/services/transform-app
> NODE_ENV=test jest --no-cache --coverage

 PASS  src/__tests__/testExample.js
  Example Test:
    ✓ My Test (5 ms)

----------|---------|----------|---------|---------|-------------------
File      | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
----------|---------|----------|---------|---------|-------------------
All files |     100 |      100 |     100 |     100 |                   
 index.js |     100 |      100 |     100 |     100 |                   
----------|---------|----------|---------|---------|-------------------
Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
Snapshots:   0 total
Time:        6.258 s
Ran all test suites.
```

### 3. Validate the Transform Application was Published
- After deploying the CI/CD pipeline, you can validate that the Transform Serverless Application was published successfully by checking the AWS Lambda console.
- Navigate to the AWS Lambda console and verify that the Transform function appears in the list of functions.
- You can also check the CloudFormation console to see the status of the deployment and ensure that the pipeline was created successfully.

### 4. Review the IaC Code
- [buildspec-package.yml](../services/ci/buildspec-package.yml)
- [ci-pipeline.yaml](../services/ci/ci-pipeline.yaml)
- [template.yaml](../services/transform-app/template.yaml)
- [main.tf](../main.tf)

## New Artifacts Generated
- Transform Serverless Application CI/CD Pipeline
- Transform Serverless Application Published
- Transform Lambda Function (empty shell)
- Jest Tests for Transform Function

## Summary
Following the same principles as the previous labs, this lab sets up a CI/CD pipeline for the Transform Serverless Application. The Transform function is currently a placeholder, but it establishes the foundation for future development. The Jest tests confirm that the setup is functional and ready for further enhancements.

## Reference Documentation
- [AWS Lambda Documentation](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)
- [AWS Serverless Application Repository](https://aws.amazon.com/serverless/serverlessrepo/)
- [AWS CodePipeline Documentation](https://docs.aws.amazon.com/codepipeline/latest/userguide/welcome.html)

