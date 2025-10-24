# Lab 3
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->

## Overview

This lab focuses on deploying an AWS CodePipeline configuration using CloudFormation and Terraform. It introduces Terraform and scripts for managing lab infrastructure, and demonstrates how to deploy the initial CI/CD pipeline and supporting AWS resources.

### New Root Terraform Config
Terraform has the concept of modules which allow configurations to reference other configurations from local files to GitHub source.  For the book examples, a Terraform wrapper configuration will be used to simplify deployment.  Following Terraform best practices, four files are used to define the infrastructure deployment:
* [main.tf](./../main.tf) - Primary Infrastructure Resource definitions and configuration.
* [providers.tf](./../providers.tf)- Terraform Provider configuration and remote state.
* [outputs.tf](./../outputs.tf) - Outputs from the Terraform managed infrastructure.
* [variables.tf](./../variables.tf) - The required Variables for the Terraform configuration.

## Prerequisites

- Docker installed
- AWS account and credentials (DevOps user from previous labs)
- S3 bucket created in Lab 2 for Terraform state
- GitHub account and repository for code

## Lab Instructions

### 1. Prepare Environment

- Ensure you are on the correct branch:
    ```shell
    git checkout lab3
    ```

- Run the Docker container with the helper script:
    ```shell
    . ./docker-run.sh --mount-source
    ```
  The script will prompt for:
    - AWS region (e.g., us-east-1)
    - Email for build notifications
    - GitHub repo path (e.g., your-repo/cms-examples)
    - Branch (lab3)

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

## New Artifacts Generated

- AWS CodePipeline (CI/CD pipeline for the website)
- AWS CodeBuild (build and test)
- AWS CloudFormation stacks (shared resources and pipeline)
- AWS CloudWatch (monitoring and logging)
- AWS SNS (notifications)
- AWS IAM roles and policies for CI/CD
- CodeBuild artifacts in S3

## Summary

You have deployed the initial CI/CD pipeline and supporting AWS infrastructure using Terraform and CloudFormation. This lab establishes the foundation for automated website deployment and testing.

## Reference Documentation

- [Terraform AWS Provider](https://registry.terraform.io/providers/hashicorp/aws/latest)
- [Terraform Documentation](https://terraform.io)
- [Terraform CLI Run](https://developer.hashicorp.com/terraform/cli/run)
- [AWS CloudFormation User Guide](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html)
