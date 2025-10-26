
variable "repository" {}
variable "branch" {}
variable "app-key" {}
# Use a Random ID Generator to keep some things unique.
resource "random_id" "server" {
  keepers = {
    # Generate a new id each time we switch to a new AMI id
    workspace = terraform.workspace
  }
  byte_length = 2
}

locals {
  env = terraform.workspace
  namespace = "cms-${terraform.workspace}-services-pipeline"
  namespace-id = "cms-${terraform.workspace}-services-pipeline-${random_id.server.dec}"
}


# The actual CloudformationStack for the CI/CD Pipeline
resource "aws_cloudformation_stack" "svc-app" {
  name = "${local.namespace-id}-${var.app-key}"
  template_body = file("${path.module}/ci-pipeline.yaml")
  parameters = {
    PipelineName ="${local.namespace}-${var.app-key}-${var.branch}"
    Repository = var.repository
    BranchName = var.branch
    AppRoot = "services/${var.app-key}"
    Environment = local.env
  }
  tags = {
    Usage = "Manages CI Pipeline for the Transform App"
    Environment = local.env
  }
  capabilities = ["CAPABILITY_NAMED_IAM"]
}

