# Terraform Provider and Backend setup for storing state.
variable "region" {}
variable "repository" {}
variable "branch" {}

# terraform {
#   backend "s3" {
#     key = "cms-app/terraform.tfstate"
#     encrypt = true
#   }
# }

locals {
  env          = terraform.workspace
  namespace    = "cms-${terraform.workspace}-app-pipeline"
  namespace-id = "${local.namespace}-${random_id.server.hex}"
}

# Use a Random ID Generator to keep some things unique.
resource "random_id" "server" {
  keepers = {
    # Generate a new id each time we switch to a new AMI id
    workspace = terraform.workspace
  }
  byte_length = 3
}

# The actual CloudformationStack for the CI/CD Pipeline
resource "aws_cloudformation_stack" "website" {
  name          = local.namespace-id
  template_body = file("./cms/ci/ci-pipeline.yaml")
  parameters = {
    Environment        = local.env
    PipelineName       = "${local.namespace}-${var.branch}"
    Repository         = var.repository
    BranchName         = var.branch
    TemplateFile       = "infra/templates/cloudfront/template.yaml"
    TemplateConfigFile = "infra/templates/cloudfront/template_config.json"
    WebSiteBucketName  = "${local.namespace-id}-staticsite"
    WebStackName       = "${local.namespace-id}-staticsite"
  }
  tags = {
    Environment = local.env
    Usage       = "Primary CMS Services CI/CD Pipelines"
  }
  capabilities = ["CAPABILITY_IAM"]
}

output "deployment-prefix" {
  value = "${local.namespace-id}-staticsite"
}