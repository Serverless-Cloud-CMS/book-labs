locals {
  env          = terraform.workspace
  namespace    = "cms-${terraform.workspace}-website-pipeline"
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
  template_body = file("./website/ci/ci-pipeline.yaml")
  parameters = {
    Environment  = local.env
    PipelineName = "${local.namespace}-${var.branch}"
    Repository   = var.repository
    BranchName   = var.branch
  }
  tags = {
    Environment = local.env
    Usage       = "Static WebSite CI/CD Pipelines"
  }
  capabilities = ["CAPABILITY_NAMED_IAM"]
}