# Lab 5
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->

## Overview

This lab implements the main CMS Application CI/CD pipeline using AWS CodePipeline and AWS CloudFront to deploy a simple web page. The pipeline is set up to automatically deploy changes to the web page when updates are made to the source code repository. The first service for our CMS application is a Static Website hosted on AWS CloudFront.

## Prerequisites

- Completion of previous labs (infrastructure and pipeline setup)
- AWS account and credentials
- Docker installed
- Terraform installed (via Docker container or locally)
- Source code repository for the CMS application

## Lab Instructions

1. **Deploy the Lab Artifacts to AWS**

   - See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.
   - Use the provided CloudFormation and Terraform templates to deploy the CloudFront distribution and CI/CD pipeline.

2. **Website Host Endpoint**

   - To get the website domain, use the following AWS CLI command:
     ```
     aws cloudformation describe-stacks --query "Stacks[?Tags[?Key=='Environment' && Value=='Production']]".Outputs
     ```
     Example output:
     ```
     [
         [
             {
                 "OutputKey": "ProductionWebSite",
                 "OutputValue": "d1qsdfsdfsd.cloudfront.net",
                 "Description": "CloudFront Distro"
             }
         ]
     ]
     ```

3. **Review IaC (Infrastructure as Code) Templates**

   - [template.yaml](../infra/templates/cloudfront/template.yaml): CloudFormation template for the CloudFront distribution.
   - [ci-pipeline.yaml](../cms/ci/ci-pipeline.yaml): CMS Application CI/CD Pipeline CloudFormation template.
   - [main.tf](../cms/main.tf): Terraform configuration file for the CMS application CI/CD pipeline and test pipeline.

## New Artifacts Generated

- AWS CodePipeline: CMS Application CI/CD Pipeline for the website
- AWS S3: Backing store for artifacts
- AWS CloudFront: CMS website distribution

## Summary

At the end of this lab, you will have deployed the CloudFront version of the simple web page and established a test and production CI/CD deployment pipeline. Using AWS CloudFormation templates and Terraform, you manage infrastructure as code, enabling consistent and repeatable deployments. This allows you to focus on CMS application development while ensuring robust infrastructure management.

The rest of Part 2 will focus on building the site further, including adding a site for content editing before moving to Serverless Lambda concepts.

## Reference Documentation

- [AWS CodePipeline Concepts](https://docs.aws.amazon.com/dtconsole/latest/userguide/concepts.html#events-ref-pipeline)
- [Amazon CloudFront Developer Guide](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html)
