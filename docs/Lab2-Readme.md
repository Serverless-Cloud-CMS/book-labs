# Lab 2
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->

## Overview

This lab covers setting up your AWS account, creating a DevOps user using CloudFormation, and integrating AWS CodeCommit with GitHub via AWS Developer Tools. These steps are foundational for provisioning AWS infrastructure and enabling CI/CD workflows.

## Prerequisites

- Access to the AWS Console ([AWS Free Tier](https://aws.amazon.com/free))
- GitHub account

## Lab Instructions

### 1. Create or Log into your AWS Account

- If you do not have an AWS account, sign up at [https://aws.amazon.com/free](https://aws.amazon.com/free).
- It is recommended to set up a separate user for console access. The labs use only the DevOps user keys for automation.

### 2. Setup DevOps User using CloudFormation

- Use the provided CloudFormation template to create a DevOps user with the necessary permissions.
    1. Navigate to the AWS CloudFormation console.
    2. Click "Create stack" and select "With new resources (standard)".
    3. Upload the template file: [`infra/devops-user/devops-user-template.yaml`](../infra/devops-user/devops-user-template.yaml).
    4. Follow the prompts and provide a unique stack name.
    5. After stack creation, verify the user in the IAM console.
    6. Create access and secret keys for the DevOps user for programmatic access.
    7. Store these keys securely for use in future labs.

### 3. Setup Code Commit Integration using GitHub Apps

- Integrate AWS CodeCommit with GitHub by creating a GitHub Connection in the AWS Developer Tools console.
    1. Navigate to AWS CodePipeline or Developer Console.
    2. Click "Connections" in the sidebar.
    3. Click on the pending connection.
    4. Follow the prompts to log in to GitHub and authorize AWS Developer Tools.
    5. Once established, the connection will be listed in the AWS Developer Tools console.

- The DevOps user stack outputs the AWS Resource ID for the connection, which is used by CodePipeline.

#### Referencing the GitHub Connection in CodePipeline

```yaml
ConnectionArn: !ImportValue 'global-github-connection-arn'
```

This is enabled by CloudFormation outputting values as Exports for other stacks to consume.

## New Artifacts Generated

- AWS account (if new)
- DevOps IAM user and associated access keys
- CloudFormation stack for DevOps user
- GitHub Connection in AWS Developer Tools

## Summary

You have completed the AWS account setup, created a DevOps user for infrastructure provisioning, and established integration between AWS DevOps tools and GitHub. This foundational setup enables you to proceed with building and deploying your application using AWS services.

## Reference Documentation

- [AWS Free Tier](https://aws.amazon.com/free)
- [CloudFormation Connections Update](https://docs.aws.amazon.com/dtconsole/latest/userguide/connections-update.html)
- [CloudFormation Connections Create GitHub](https://docs.aws.amazon.com/dtconsole/latest/userguide/connections-create-github.html)
