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
The following lab will be implementing the Editor with AWS Cognito. The steps will be to deploy a new CloudFormation Stack for the Editor.

The Editor is deployed to the `editor` folder in the root of the repository. The Editor uses AWS Cognito for authentication and authorization. The Editor website is a Single Page Application (SPA) deployed to AWS using the CI/CD pipeline created in the previous lab. The lab covers deploying, configuring, building, and testing the React website, as well as reviewing the CI/CD pipeline and infrastructure.

At this point, we are starting to need shared testing resources and other infrastructure that is required.  We can build everything isolated, which is the main practice we have been practicing.  Cognito is an identity system and for this lab we will use a shared Cognito for both local and test environment.  The reason is to reduce some setup overhead and allow a set of users be used for both environments for testing.  

It is an easy step to add in the Cognito User Pool with the main deployment for local to be fully isolated.

The Lab7 is a special lab since it also has an additional branch `lab7-cms-workflow` that has the additional resources to provide the Editor a Save -> Publish -> Release CMS workflow.  The branch has added the following resources:
- New Preview Configuration in the Editor React Website
- Adding a Preview Bucket and Preview Static Website Hosting
- Additional Configuration for the Preview and Release EndPoints

## Prerequisites
- Completion of previous labs 1 and 2 (infrastructure and account setup)
- AWS account and credentials
- GitHub Account and repository access
- Docker Lab Image Built and Running - See General ReadMe for instructions

## Lab Instructions

### 1. Update the DevOps User Permissions
The template in the infra/devops folder has been updated to add cognate permissions.
‘cognito-idp:*
This is required to allow the DevOps user to create and manage Cognito User Pools and Identity Pools.

- Navigate to the AWS Console as your elevated user setup in the first part of the book.
- Go to the CloudFormation Global Stack created in Lab2
- Update the Stack with the new template in the `infra/devops` folder.

### 2. Deploy the React Editor CI/CD Test and Production to AWS

- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.
- Use the provided CloudFormation and Terraform templates to deploy the React website to AWS S3 and CloudFront via the CI/CD pipeline.

### 3. Test the Editor Website

To test the React website using Jest and the provided scripts:
```bash
cd editor
npm install
npm run test
```

### 4. Create a AWS Cognito User
To create a user in the shared Cognito User Pool, you can use the AWS Management Console or the AWS CLI. Here is an example using the AWS CLI:

```bash
aws cognito-idp admin-create-user \
  --user-pool-id <your-user-pool-id> \
  --username <your-username> \
  --user-attributes Name=email,Value=<your-email> Name=phone_number,Value=<your-phone-number> \
  --temporary-password <your-temporary-password>
```
Replace `<your-user-pool-id>`, `<your-username>`, `<your-email>`, `<your-phone-number>`, and `<your-temporary-password>` with your values.

Steps for using the AWS Management Console:
1. Log into the Console with the AWS Management Account.
2. Go to the Cognito User Pools in the AWS Management Console.
2. Select the User Pool you created.
3. Click on "Users and groups" in the left sidebar.
4. Click on "Create user".
5. Fill in the user details, including username, email, phone number, and temporary password.

### 5. Run the React Website Locally

Prerequisites: Running the local testing Terraform which sets up shared infra for testing.
```hcl
cd editor/local
terraform init
terraform plan --out=plan.out
var.cms_state_bucket
  Enter a value: [LAB 2 Bucket]
terraform apply "plan.out"
```

To run the Editor website locally:
```bash
cd editor
npm install
npm run dev
```
Access the Editor at `http://localhost:3000`.

### 6. Add a Preview and Workflow for the Editor
Checkout the lab7-cms-workwlow branch in the repository.  The branch has added the following resourcers to provide the Editor a Save -> Publish -> Release CMS workflow.
- New Preview Coniguration in the Editor React Website
- Adding a Preview Bucket and Preview Static Website Hosting

Additional Configuration, the rest is boiler plate AWS CloudFormation.
```javascript
const endpoints = {
  Preview : {
    Name: "Preview",
    StateName: "preview",
    Bucket: import.meta.env.VITE_PUBLISHBUCKET,
    Type: "publish", // "notification" or "publish"
    PublishFrom: "Editor", // "Editor" or "Preview" - Some Other EndPoint
    AIEnabled: true,
    Prefix: "published/transformed/", // Prefix for EndPoint NameSpacing
    EventBusName: "Not Used",
    EventSource: "Not Used",
    URL: import.meta.env.VITE_PREVIEWURL,
    Transform: true,
    CatalogEndPoints: {
      SiteLayoutKey: "preview/data/catalog/site-data",
      CatalogPrefix: "preview/data/catalog",
      Bucket: import.meta.env.VITE_PUBLISHBUCKET,
      Enabled: true
    }
  },
  Release : {
    Name: "Release",
    StateName: "released",
    Bucket: import.meta.env.VITE_PUBLISHBUCKET,
    Type: "release", // "notification" or "publish"
    PublishFrom: "Preview", // "Editor" or "Preview" - Some Other EndPoint
    AIEnabled: false,
    Prefix:"published/transformed/",
    EventBusName: "Not Used",
    EventSource: "Not Used",
    URL: import.meta.env.VITE_RELEASEURL,
    Transform: false, // Transform the content before publishing
    CatalogEndPoints: {
      SiteLayoutKey: "data/catalog/site-data",
      CatalogPrefix: "data/catalog",
      Bucket: import.meta.env.VITE_PUBLISHBUCKET,
      Enabled: true
    }
  }
}



export default endpoints;
```


### 6. Review IaC (Infrastructure as Code) Template Updates
- [cognito-template.yaml](../infra/templates/cognito/cognito-template.yaml)
- [main.tf](../editor/local/main.tf)
- [template.yaml](../editor/local/template.yaml)
- [template.yaml](../infra/templates/protected-site/template.yaml)
- [devops-user-template.yaml](../infra/devops-user/devops-user-template.yaml)

## New Artifacts Generated
- Editor CI/CD CodePipeline
- Editor React Website Infrastructure
  - AWS Cognito User Pool and Identity Pool
  - Editor User Pool Client
  - Editor User with Email and Password
  - AWS IAM Roles for Editor Access
- AWS Bedrock AI Models (if applicable)
- Editor React Website S3 Bucket
- Editor React Website CloudFront Distribution

## Additional Artifacts for Preview and Release Branch
- Preview React Website S3 Bucket
- Preview React Website CloudFront Distribution

## Summary
As the last lab in Part 2 we have set up a full end to end CMS system for creating simple content and showing it on another web site.  The Editor is managing all the content publishing end to end, as a single process.  We will look at better ways to manage content and adding other services to help manage the content published by any source, including the Editor.
- The Editor is deployed to AWS using the CI/CD pipeline.
- The Editor uses AWS Cognito for authentication and authorization.
- The Editor website is a Single Page Application (SPA) deployed to AWS using the CI/CD pipeline created in the previous lab.
- Created a shared Cognito User Pool for both local and test environments to reduce setup overhead.
- The Editor website is built and tested using Jest.
- The Editor website is configured with environment variables for API and content URLs.
- The Editor website is accessible at `http://localhost:3000` when run locally.

## Reference Documentation
* https://us-east-1.console.aws.amazon.com/cognito/users?region=us-east-1
* https://lexical.dev/