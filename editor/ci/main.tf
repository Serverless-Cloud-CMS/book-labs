variable "repository" {}
variable "branch" {}

# Use a Random ID Generator to keep some things unique.
resource "random_id" "server" {
  keepers = {
    # Generate a new id each time we switch to a new AMI id
    workspace = terraform.workspace
  }
  byte_length = 3
}

locals {
  env               = terraform.workspace
  namespace         = "cms-${terraform.workspace}-editor-pipeline"
  auth-namespace    = "cms-${terraform.workspace}-local-auth-resources"
  namespace-id      = "${local.namespace}-${random_id.server.hex}"
  auth-namespace-id = "${local.auth-namespace}-${random_id.server.hex}"
}

# The Cognito Stack
resource "aws_cloudformation_stack" "auth" {
  name          = local.auth-namespace
  template_body = file("./infra/templates/cognito/cognito-template.yaml")
  parameters = {
    Environment  = local.env
    UserPoolName = "${upper(local.env)}_CMS_Local_Auth"
    SubDomain    = local.auth-namespace-id
  }
  tags = {
    Environment = local.env
    Usage         = "Local Testing Authentication/Cognito Services"
  }
  capabilities = ["CAPABILITY_NAMED_IAM", "CAPABILITY_AUTO_EXPAND"]
}

# The actual CloudformationStack for the CI/CD Pipeline
resource "aws_cloudformation_stack" "editor" {
  name          = local.namespace-id
  template_body = file("./editor/ci/ci-codepipeline.yaml")
  parameters = {
    PipelineName            = "${local.namespace}-${var.branch}"
    Repository              = var.repository
    BranchName              = var.branch
    EditorStackName         = "${local.namespace-id}-staticsite"
    EditorTemplateFile      = "infra/templates/protected-site/template.yaml"
    AuthDomain              = local.auth-namespace-id
    PublishBucketName       = "${local.namespace-id}-staticsite"
    IdentityStackName       = aws_cloudformation_stack.auth.name
    EditorWebSiteBucketName = "${local.namespace-id}-staticsite"
    NamePrefix              = aws_cloudformation_stack.auth.parameters.UserPoolName
    Environment             = local.env
    ReleaseWebSite          = "http://localhost:3000"

  }
  tags = {
    Environment = local.env
    Usage         = "Local Testing Editor CI/CD Pipelines"
  }
  capabilities = ["CAPABILITY_NAMED_IAM", "CAPABILITY_AUTO_EXPAND"]
  depends_on   = [aws_cloudformation_stack.auth]
}

output "auth-subdomain" {
  value = local.auth-namespace-id
}

output "editor-prefix" {
  value = local.namespace-id
}
