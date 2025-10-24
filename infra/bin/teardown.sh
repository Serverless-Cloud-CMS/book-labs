#!/bin/bash
# Tear Down Script
# Description: This script is used to teardown the environment
# Check for a Dry Run Flag
if [ "$1" = "--dry-run" ]; then
    DRY_RUN="--dry-run"
else
    DRY_RUN=""
fi
. init.sh
terraform init
# Run Terraform to get output variables for Deployment Proefix and store in bash variable
DEPLOYMENT_PREFIX=$(terraform output deployment-prefix)
echo Starting Tear Down $DEPLOYMENT_PREFIX

if [ -z "$DEPLOYMENT_PREFIX" ]; then
  echo "Deployment Prefix is not set"
  exit 1
fi

## Run the S3 cleanup Script in infra/bin using the Deployment Prefix

# Get the current AWS Account using aws cli
AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
echo "AWS Account: $AWS_ACCOUNT"
# Get the current Terraform Workspace
WORKSPACE=$(terraform workspace show)
echo "Current Workspace: $WORKSPACE"
. ./infra/bin/cleanup_s3.sh --prefix cms-$WORKSPACE-website-pipeline $DRY_RUN
. ./infra/bin/cleanup_s3.sh --prefix cms-$WORKSPACE-app-pipeline $DRY_RUN
. ./infra/bin/cleanup_s3.sh --prefix cms-artifacts-$WORKSPACE-$AWS_ACCOUNT-$AWS_REGION $DRY_RUN
. ./infra/bin/cleanup_s3.sh --prefix $DEPLOYMENT_PREFIX $DRY_RUN

STACKS=$(aws cloudformation list-stacks --query "StackSummaries[?starts_with(StackName, \`${DEPLOYMENT_PREFIX}\`) && StackStatus != 'DELETE_COMPLETE'].StackName" --output text)

for STACK_NAME in $STACKS; do
  # Tear Down the Deployed CloudFormation Stacks using DeploymentPrefix

  if [ "$DRY_RUN" == "--dry-run" ]; then
    echo "Dry Run: Skipping Deletion of Stack: $STACK_NAME"
    continue
  fi
  echo "Deleting Stack: $STACK_NAME"
#  aws cloudformation delete-stack --stack-name $STACK_NAME
  # Wait for the CloudFormation Stack to be deleted
#  aws cloudformation wait stack-delete-complete --stack-name $STACK_NAME
done

# Plan Tear Down the Terraform Environment
terraform plan --out plan.out --destroy

if [ "$DRY_RUN" == "--dry-run" ]; then
  echo "Dry Run: Skipping Terraform Destroy"
  exit 0
fi

# Insert a prompt that wants a yes or no to continue
read -p "Do you want to continue? (yes/no) " answer
if [ "$answer" != "yes" ]; then
  echo "Exiting"
  exit 1
fi
echo "Continuing with Terraform Destroy"
terraform apply plan.out

