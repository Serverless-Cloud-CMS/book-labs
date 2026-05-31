# Lab 15 - DynamodDB + API Gateway Service
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->
## Overview
Dynamodb and API Gateway Service to replace S3 Indexer in the final Lab.

The Lab provides the testing and CI/CD for the new DynamoDb and API Gateway service.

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

### 1. Run the Init Script
The local environment must be initialized to run the DynamoDB + API Gateway application.  This will install the necessary dependencies and set up the local environment for testing.  It will also validate the required pre-requisites are met for the Terraform to run successfully.
To initialize the local environment, run the following command in the terminal:
```bash
[node@lab15 src]$ . ./init.sh
```

You can also, just re-run the docker-run.sh script that will re-execute the init.sh script and start the Docker Lab Image.  This will ensure the local environment is set up correctly and all dependencies are installed.

### 2. Run the updated Jest Tests
To test the DynamoDB + API Gateway function using Jest and the provided scripts, run the following commands in the terminal:
```
[node@lab15 src]$ cd services/dynamodb-app
[node@lab15 dynamodb-app]$ npm install
[node@lab15 dynamodb-app]$ npm test
```

### 3. Deploy the Root Terraform Template
This will publish the DynamoDB + API Serverless Application updates and branch details.  The DynamoDB + API Gateway application will be published to the Serverless Application Repository (SAR) and the CI/CD pipeline will be updated to use the new version of the DynamoDB + API Gateway application.

The Terraform will run the shared SAM testing resources and will generate anew local.json file used by the following SAM tests.

- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.

The DynamoDB + API Gateway CI/CD will now stay locked on this branch and any updates will need to be done on this lab branch,  The DynamoDB + API Gateway Application version has been incremented to a major version.


```json
{
    "CMSDBIndexFunction" : {
    "TABLE_NAME" : "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "SITE_BUCKET" : "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PUBLISH_BUCKET" : "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "DYNAMODBHOST" : "http://dynamodb:8000",
    "LIBRARY_LOCATION" : "/opt/nodejs",
    "INDEX_NOTIFICATION_SOURCE" : "testing",
    "INDEX_NOTIFICATION_BUS" : "${aws_cloudformation_stack.test-resources.outputs["TestBridge"]}"
    },
    "CMSCatalogAPIFunction" : {
    "TABLE_NAME" : "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "DYNAMODBHOST" : "http://dynamodb:8000",
    "LIBRARY_LOCATION" : "/opt/nodejs"
    }
}
```
### 4. Run the SAM Tests
Running SAM tests requires SAM access to Docker to run local containers.  This means the Docker Lab Image must be running and the user must have access to the Docker socket.  Otherwise, run the test locally on your machine with the SAM CLI installed.

To test the DynamoDB + API Gateway function using SAM and the provided scripts, run the following commands in the terminal:
```bash
[node@lab15 src]$ cd services/dynamodb-app
[node@lab15 dynamodb-app]$ ./run_tests.sh
```
The script sets up a Docker Network and runs a local DynamoDB container. It also sets up the necessary tables for testing.
```bash
## Invoke the Actual Test
docker network create dyno-net
docker run -p 8000:8000 --network dyno-net --name dynamodb -d amazon/dynamodb-local
# Setup the tables
dynamodbSetup $BUCKET
```

This creates a local Docker network and runs the DynamoDB container.  The dynamodbSetup script will create the tables needed for the service.

```bash
function dynamodbSetup() {

  TABLENAME=$1
  aws dynamodb list-tables --endpoint-url http://localhost:8000
  aws dynamodb create-table --endpoint-url http://localhost:8000 \
      --table-name $TABLENAME \
      --attribute-definitions \
          AttributeName=Id,AttributeType=S \
          AttributeName=Category,AttributeType=S \
          AttributeName=PostDate,AttributeType=N \
      --key-schema AttributeName=Id,KeyType=HASH \
      --global-secondary-indexes "IndexName=GSTypeIndex,KeySchema=[{AttributeName=Category,KeyType=HASH},{AttributeName=PostDate,KeyType=RANGE}],Projection={ProjectionType=ALL},ProvisionedThroughput={ReadCapacityUnits=5,WriteCapacityUnits=5}" \
      --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
  aws dynamodb list-tables --endpoint-url http://localhost:8000
  aws dynamodb put-item --endpoint-url http://localhost:8000 \
    --table-name $TABLENAME  \
    --item \
        '{"Id": {"S": "keyTestMeasd33dd"},"Category":{"S":"blog"},"Content": {"S": "Something Here"}}' \
    --return-consumed-capacity TOTAL
  aws dynamodb scan --endpoint-url http://localhost:8000 --table-name $TABLENAME

}

```

This script will run the SAM local invoke command to test the DynamoDB + API Gateway function locally using the provided event JSON files.

### 5. Review the IaC templates
- [template.yaml](../services/dynamodb-app/template.yaml)
- [run_tests.sh](../services/dynamodb-app/run_tests.sh)
- [main.tf](../main.tf)

## New Artifacts Generated
- SAM Testing Resources
    - S3 Buckets
    - Test Event Bridge
    - local.json file with updated local values
- DynamoDB + API Gateway Serverless Application CI/CD Pipeline Updates
- DynamoDB + API Gateway Serverless Application Published to SAR (Serverless Application Repository)

## Summary
Following our Development flow, the CMS Application has evolved to the next stage using DynamoDB and API Gateway to replace the S3 Indexer. The new DynamoDB + API Gateway service provides a more efficient and scalable solution for indexing and serving content. The CI/CD pipeline has been updated to include testing and deployment of the new service, ensuring that it meets the requirements of the CMS Application.

The next and final stage is to integrate the DynamoDB + API Gateway service with the CMS Application and test it end-to-end.

## Reference Documentation
- SAM CLI Documentation: [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference.html)
- DynamoDB Documentation: [AWS DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html)
- API Gateway Documentation: [AWS API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html)
- Jest Documentation: [Jest](https://jestjs.io/docs/getting-started)