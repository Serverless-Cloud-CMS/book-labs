# Lab 4
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->

## Overview

This lab focuses on deploying an AWS S3 static website using CloudFormation and Terraform. The website is a simple HTML document to demonstrate the CI/CD pipeline and supporting infrastructure.

**Note:** S3 static sites do not support SSL as a primary feature, so browsers may display a warning.

## Prerequisites

- Completion of previous labs (CI/CD pipeline and infrastructure in place)
- AWS account and credentials
- Docker installed
- Terraform installed (via Docker container or locally)

## Lab Instructions

1. **Deploy the Static Website**

    - Use Terraform to deploy the S3 static website and supporting infrastructure.
    - The website address will be output by Terraform after deployment.
    - See the General [ReadMe](./../Readme.md) for General Terraform Instructions and Docker Setup.
    - 
      Example Terraform output:
    ```hcl
    output "website-address" {
      value = "http://${local.namespace-id}-staticsite.s3-website.${var.region}.amazonaws.com"
    }
    ```

2. **View the Website**

    - After deployment, view the website URL in the Terraform outputs.

3. **Try CNAME or Alternate Templates (Optional)**

    - To use a CNAME or alternate template, change the Terraform template parameter to the desired CloudFormation template.
    - Redeploy the pipeline and trigger a deployment.

4. **Branch Deployments (Optional)**

    - To deploy another branch as a test site, change the branch name in Terraform and create a new Terraform workspace.

5. **Teardown**

    - Use the provided teardown scripts to remove all resources when finished.

## New Artifacts Generated

- AWS CodePipeline (CI/CD pipeline for the website)
- AWS CodeBuild (build and test)
- AWS CloudFormation stacks (shared resources, pipeline, website)
- AWS CloudWatch (monitoring and logging)
- AWS SNS (notifications)
- AWS S3 (website and artifact storage)
- AWS IAM (roles and policies)
- AWS S3 Static Website

## Summary

You have deployed a static website to AWS S3 using a CI/CD pipeline and infrastructure-as-code best practices:
- Configuration-based deployments
- CI/CD deployment from the first line of code
- Template-based infrastructure

All infrastructure is deployed as configuration and can be easily deleted.

## Reference Documentation

- [AWS CodeBuild Docker Images](https://github.com/aws/aws-codebuild-docker-images/releases)
- [AWS CodePipeline Console](https://us-east-2.console.aws.amazon.com/codesuite/codepipelinepipelines)
- [Amazon S3 Static Website Hosting](https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html)
- [outputs.tf](../website/ci/outputs.tf)
