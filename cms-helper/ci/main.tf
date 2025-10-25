# Terraform Provider and Backend setup for storing state.
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 3.0"
    }
  }

  backend "s3" {
    key = "data-layer/terraform.tfstate"
    encrypt = true
  }
}


variable "region" {}
variable "repository" {}
variable "branch" {}

# Configure the AWS Provider
provider "aws" {
  region = var.region
}

# Use a Random ID Generator to keep some things unique.
resource "random_id" "server" {
  keepers = {
    # Generate a new id each time we switch to a new AMI id
    workspace = terraform.workspace
  }

  byte_length = 3
}

# Local Variables are internal variables that can be re-used
locals {
  env = terraform.workspace
  namespace = "ci-${terraform.workspace}-datalayer"
  namespace-id = "${local.namespace}-${random_id.server.hex}"
}

# The actual CloudformationStack for the CI/CD Pipeline

resource "aws_cloudformation_stack" "data-layer" {
  name = local.namespace-id
  template_body = file("./ci-pipeline.yaml")
  parameters = {
    Environment = local.env
    PipelineName ="${local.namespace}-${var.branch}"
    Repository = var.repository
    BranchName = var.branch
    LayerName = "data-layer-${terraform.workspace}"
  }

  capabilities = ["CAPABILITY_IAM"]

}

