# Serverless CMS Book Labs
This repository contains the labs for the Serverless CMS Book.

The labs are designed to help you learn and practice serverless CMS concepts using AWS services. Each lab has its own LAB README file that provides detailed instructions on how to set up and run the lab.

## Labs Table of Contents
Each Lab Link takes you to the documentation for that lab and the lab branch.

| Lab Branch | Readme and Branch Path                                                                              | Lab Description                                              |
|------------------|-----------------------------------------------------------------------------------------------------|--------------------------------------------------------------|
| Lab 1            | [docs/Lab1-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab1/docs/Lab1-Readme.md)    | Docker environment setup and cleanup scripts                 |
| Lab 2            | [docs/Lab2-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab2/docs/Lab2-Readme.md)    | AWS account, DevOps user, GitHub integration                 |
| Lab 3            | [docs/Lab3-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab3/docs/Lab3-Readme.md)    | Deploy CI/CD pipeline with Terraform                         |
| Lab 4            | [docs/Lab4-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab4/docs/Lab4-Readme.md)    | Deploy S3 static website with CI/CD                          |
| Lab 5            | [docs/Lab5-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab5/docs/Lab5-Readme.md)    | CMS CI/CD pipeline and CloudFront                            |
| Lab 6            | [docs/Lab6-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab6/docs/Lab6-Readme.md)    | React SPA deployment with Vite and CI/CD                     |
| Lab 7            | [docs/Lab7-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab7/docs/Lab7-Readme.md)    | Editor SPA with AWS Cognito                                  |
| Lab 8            | [docs/Lab8-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab8/docs/Lab8-Readme.md)    | Transform Lambda CI/CD pipeline                              |
| Lab 9            | [docs/Lab9-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab9/docs/Lab9-Readme.md)    | Transform Lambda source, tests, and SAM                      |
| Lab 10           | [docs/Lab10-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab10/docs/Lab10-Readme.md) | Indexer Serverless Application CI/CD pipeline                |
| Lab 11           | [docs/Lab11-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab11/docs/Lab11-Readme.md) | Workflow Serverless Application CI/CD pipeline               |
| Lab 12           | [docs/Lab12-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab12/docs/Lab12-Readme.md) | CMS Application deployment and static websites               |
| Lab 13           | [docs/Lab13-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab13/docs/Lab13-Readme.md) | Workflow Serverless Application with Step Functions and JIRA |
| Lab 14           | [docs/Lab14-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab14/docs/Lab14-Readme.md) | Workflow + JIRA + Step Functions Deployment and Integration  |
| Lab 15           | [docs/Lab15-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab15/docs/Lab15-Readme.md) | DynamoDB + API Gateway Service                               |
| Lab 16           | [docs/Lab16-Readme.md](https://github.com/Serverless-Cloud-CMS/book-labs/blob/lab16/docs/Lab16-Readme.md) | DynamoDB + API Gateway Integration in CMS Workflow           |

## General Lab Terraform and Docker Instructions
Each lab has its own set of Terraform templates and Dockerfiles. The general instructions for deploying the labs are as follows:

### 1. Prepare Environment

- Ensure you are on the correct branch:
    ```shell
    git checkout lab##
    ```

- Run the Docker container with the helper script:
    ```shell
    . ./docker-run.sh --mount-source
    ```
  The script will prompt for:
    - AWS region (e.g., us-east-1)
    - Email for build notifications
    - GitHub repo path (e.g., your-repo/book-labs)
    - Other Parameters as needed

  This creates a `.local` file with required Terraform variables.

### 2. Initialize Terraform

- Initialize Terraform and configure the backend:
    ```shell
    terraform init
    ```
  Enter the S3 bucket name created in Lab 2 when prompted.

### 3. Create or Select Workspace

- Create/select the test workspace and validate configuration:
    ```shell
    terraform workspace select -or-create test
    terraform validate
    ```

### 4. Plan and Apply Deployment

- Plan the deployment:
    ```shell
    terraform plan --out plan.out
    ```
- Apply the plan:
    ```shell
    terraform apply plan.out
    ```

### 5. Tear Down the Lab

- Use the teardown script to delete resources and empty the S3 bucket:
    ```shell
    . ./infra/bin/teardown.sh --dry-run
    . ./infra/bin/teardown.sh
    ```
