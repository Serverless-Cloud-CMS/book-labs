# Lab 6
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->

## Overview

This lab implements the Blog Website using the React Framework and Vite for application management. The website is a Single Page Application (SPA) deployed to AWS using the CI/CD pipeline created in the previous lab. The lab covers deploying, configuring, building, and testing the React website, as well as reviewing the CI/CD pipeline and infrastructure.

## Prerequisites

- Completion of previous labs (infrastructure and pipeline setup)
- AWS account and credentials
- Docker installed
- Terraform installed (via Docker container or locally)
- Node.js and npm installed (for local testing)
- Source code repository for the React website

## Lab Instructions

### 1. Deploy the React Website to AWS

- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.
- Use the provided CloudFormation and Terraform templates to deploy the React website to AWS S3 and CloudFront via the CI/CD pipeline.

### 2. Run the React Website Locally

To run the React website locally:
```bash
cd website
npm install
npm run dev
```
Access the website at `http://localhost:3000`.

### 3. Test the React Website

To test the React website using Jest and the provided scripts:
```bash
cd website
npm run test
```

### 4. Configure Environment Variables

The site content and catalog are configured using these environment variables:
```
VITE_APIURL=""
VITE_CONTENT_URL=""
```
If no values are provided, the app defaults to local development values.

### 5. Website Host Endpoint

To get the website domain after deployment:
```bash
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

### 6. Review IaC (Infrastructure as Code) Templates

- [buildspec.yml](../website/buildspec.yml): AWS CodeBuild build specification file for the CMS application.
- [vite.config.js](../website/vite.config.js): Vite configuration file for the CMS application.
- [ci-pipeline.yaml](../cms/ci/ci-pipeline.yaml): CMS Application CI/CD Pipeline CloudFormation template.
- [main.tf](../cms/main.tf): Terraform configuration file for the CMS application CI/CD pipeline and test pipeline.

## New Artifacts Generated

- AWS CodePipeline: CMS Application CI/CD Pipeline for the website
- AWS S3: Backing store for website artifacts
- AWS CloudFront: CMS website distribution

## Summary

The React website has been deployed and can be verified at the same URLs used in previous exercises. The site supports configuration via environment variables for content and catalog. React's build process embeds these values, supporting both local development and AWS deployment. The CI/CD pipeline automates deployment of new updates on code changes.

## Reference Documentation

- [Material UI](https://mui.com/material-ui)
- [React](https://react.dev/)
- [Vite](https://vite.dev/)
