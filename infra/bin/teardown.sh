#!/bin/bash
# Tear Down Script
# Description: This script is used to teardown the environment

# Run Terraform to get output variables for Deployment Proefix and store in bash variable
#DEPLOYMENT_PREFIX=$(terraform output deployment-prefix)
#echo Starting Tear Down $DEPLOYMENT_PREFIX
## Run the S3 cleanup Script in infra/bin using the Deployment Prefix

# Get the current AWS Account using aws cli
AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
echo "AWS Account: $AWS_ACCOUNT"
# Get the current Terraform Workspace
. init.sh
WORKSPACE=$(terraform workspace show)
echo "Current Workspace: $WORKSPACE"
. ./infra/bin/cleanup_s3.sh --prefix cms-$WORKSPACE-website-pipeline --dry-run
. ./infra/bin/cleanup_s3.sh --prefix cms-artifacts-$WORKSPACE-$AWS_ACCOUNT-$AWS_REGION --dry-run

# Plan Tear Down the Terraform Environment
terraform plan --out plan.out --destroy

# Insert a prompt that wants a yes or no to continue
read -p "Do you want to continue? (yes/no) " answer
if [ "$answer" != "yes" ]; then
  echo "Exiting"
  exit 1
fi
echo "Continuing with Terraform Destroy"
terraform apply plan.out

