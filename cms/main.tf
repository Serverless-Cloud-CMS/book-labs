# Terraform for the CMS App Global Components
# These are ones that should NOT be torn down until all other stacks
# are deleted.
locals {
  env       = terraform.workspace
  namespace = "cms-${terraform.workspace}-shared-pipeline"
}

# The actual CloudformationStack for the CI/CD Pipeline
resource "aws_cloudformation_stack" "shared-resources" {
  name          = local.namespace
  template_body = file("./infra/ci-shared/template.yaml")
  capabilities  = ["CAPABILITY_NAMED_IAM"]
  parameters = {
    Environment = local.env
    Email       = var.email
  }
  tags = {
    Environment = local.env
    Usage       = "Shared Resources for CI/CD Pipelines"
  }
}


