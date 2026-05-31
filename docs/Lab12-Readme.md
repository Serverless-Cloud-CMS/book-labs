# Lab 12 - CMS Application Deployment
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->
## Overview
This lab will take the three serverless applications and use a new CloudFormation template to deploy the application.  The deployment also includes three static websites.  One for preview mode, one for the Editor, and one for the Production site.

Since this is a major amount of changes in the CI/CD pipeline, we will not be using the existing pipeline.  Instead, we will create a new pipeline that will deploy the new CloudFormation template.  

The CI/CD pipeline builds a compiled Infrastrture template that includes the three serverless applications and the three static websites.  The pipeline will also deploy the compiled template to the AWS CloudFormation service.  The pipeline will also deploy the static websites to S3 buckets.

The build step uses Terraform to look up the latest version of the serverless applications to deploy.  Originally this worked without this build step, but something has changed in CloudFormation that requires the latest version of the serverless applications to be declared and not a Parameter.  The build step will also compile the CloudFormation template that includes the three serverless applications and the three static websites.

## Prerequisites
- Completion of previous labs 1 and 2 (infrastructure and account setup)
- AWS account and credentials
- GitHub Account and repository access
- Docker Lab Image Built and Running - See General ReadMe for instructions
- [Lab 9](../Lab09-Readme.md) completed to create the CMS Editor and User

## Lab Instructions

### 1. Review the New IaC templates
- [template.yaml](../cms/template.yaml)
- [main.tf](../infra/templates/cms/main.tf)
- [buildspec-infra.yml](../cms/buildspec-infra.yml)
- [template.tftpl](../infra/templates/cms/template.tftpl)

### 2. Deploy the Root Terraform Template
Deploys the CMS Application updates and branch details.
- See the root [ReadMe](./../Readme.md) for general lab deployment instructions and Docker usage.

### 3. Test the CMS Application End to End

1. Login into the AWS Console to see some of the components trigger.
2. Navigate to the Editor from the previous lab
3. Login with the user created in the previous lab 9
3. Create a new Post
4. Save the Post
5. Publish the Post
   - This will trigger the Workflow to update the Post and Meta Data.
   - The Post will be updated with the publish state and the Meta Data will be updated with the publish state.
   - The Post will be indexed in the Preview Indexer Application.
6. Reload the Post and the Meta Data will be updated for the publish state.
7. Navigate to the website and wait a few minutes to see the post.
8. Navigate back to the Editor and select Release Post
9. This will trigger the Workflow to update the Post and Meta Data.
10. The Post will be updated with the release state and the Meta Data will be updated with the release state.
11. The Post will be indexed in the Production Indexer Application.
12. Reload the Post and the Meta Data will be updated for the release state.
13. Navigate to the website and wait a few minutes to see the post in the Production site.

### 4. Trouble Shooting
If you run into issues, check the following:
- Ensure the Docker Lab Image is running and you have access to the Docker socket.
- Check the CloudFormation stack in the AWS Console to see if there are any errors.
- Check the CloudWatch logs for the Lambda functions to see if there are any errors.

Each Serverless Application has its own CloudWatch log group.  The log group name is the same as the Serverless Application name.  You can find the log group in the AWS Console under CloudWatch > Log Groups.

## New Artifacts Generated
- CMS Serverless Application CI/CD Pipeline Updates
- Transformer Application Deployed
- Preview Indexer Application Deployed
- Production Indexer Application Deployed
- Workflow Application Deployed
- Static Websites Deployed
  - Preview Website
  - Editor Website
  - Production Website

You can see these in the main [template.yaml](../cms/template.yaml) .

## Summary
At this time, the CMS system promised has been delivered. The next add-ons will enhance the system and provide other approaches and technologies to try different things.  Take some time to look at the full system and think about the various things to add.

One easy idea would be to add an image resizing tool or better yet, an API endpoint that delivers images as the proper type for the view; such as mobile etc..

The transformer already knows what are images.  The only requirements would be to deploy the image API endpoint as a serverless application.  The next part is how to serve the images.  The transform function could be updated to add the image API end point to each image transform.  We could add it to the website, but if we created some mobile app, then it would need to be maintained there, etc.

## Reference Documentation
- SAM CLI Documentation: [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference.html)
- Jest Documentation: [Jest](https://jestjs.io/docs/getting-started)
- AWS Lambda Documentation: [AWS Lambda](https://docs.aws.amazon.com/lambda/latest/dg/welcome.html)
- Terraform Documentation: [Terraform](https://www.terraform.io/docs/index.html)
- AWS CloudFormation Documentation: [AWS CloudFormation](https://docs.aws.amazon.com/cloudformation/index.html)
- Cloudwatch Documentation: [Amazon CloudWatch](https://docs.aws.amazon.com/cloudwatch/index.html)