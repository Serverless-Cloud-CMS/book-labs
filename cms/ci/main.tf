# Terraform Provider and Backend setup for storing state.
variable "region" {}
variable "repository" {}
variable "branch" {}

locals {
  env               = terraform.workspace
  namespace         = "cms-${terraform.workspace}-app-pipeline"
  namespace-id      = "${local.namespace}-${random_id.server.hex}"
  auth-namespace    = "cms-${terraform.workspace}-auth"
  auth-namespace-id = "${local.auth-namespace}-${random_id.server.dec}"
}

# Use a Random ID Generator to keep some things unique.
resource "random_id" "server" {
  keepers = {
    # Generate a new id each time we switch to a new AMI id
    workspace = terraform.workspace
  }
  byte_length = 3
}

# The Cognito Stack
resource "aws_cloudformation_stack" "auth" {
  name          = local.auth-namespace
  template_body = file("./infra/templates/cognito/cognito-template.yaml")
  parameters = {
    Environment  = local.env
    UserPoolName = "${upper(local.env)}_CMS_Auth"
    SubDomain    = local.auth-namespace-id
  }
  tags = {
    Environment = local.env
    Usage         = "CMS Authentication/Cognito CI/CD Pipelines"
  }
  capabilities = ["CAPABILITY_NAMED_IAM", "CAPABILITY_AUTO_EXPAND"]
}


# The actual CloudformationStack for the CI/CD Pipeline
resource "aws_cloudformation_stack" "website" {
  name          = local.namespace-id
  template_body = file("./cms/ci/ci-pipeline.yaml")
  parameters = {
    Environment             = local.env
    PipelineName            = "${local.namespace}-${var.branch}"
    Repository              = var.repository
    BranchName              = var.branch
    TemplateFile            = "infra/templates/cloudfront/template.yaml"
    TemplateConfigFile      = "infra/templates/cloudfront/template_config.json"
    WebSiteBucketName       = "${local.namespace-id}-staticsite"
    WebStackName            = "${local.namespace-id}-staticsite"
    EditorStackName         = "${local.namespace-id}-editor"
    EditorTemplateFile      = "infra/templates/protected-site/template.yaml"
    AuthDomain              = local.auth-namespace-id
    PublishBucketName       = "${local.namespace-id}-staticsite"
    IdentityStackName       = aws_cloudformation_stack.auth.name
    EditorWebSiteBucketName = "${local.namespace-id}-editorsite"
    PreviewWebStackName     = "${local.namespace-id}-preview"
    PreviewWebSiteBucketName     = "${local.namespace-id}-preview"
    PreviewTemplateFile     = "infra/templates/static-site/s3-static-site-template.yaml"
    PreviewTemplateConfigFile = "infra/templates/static-site/template_config.json"
  }
  tags = {
    Environment = local.env
    Usage       = "Primary CMS Services CI/CD Pipelines"
  }
  capabilities = ["CAPABILITY_NAMED_IAM"]
}

output "deployment-prefix" {
  value = "${local.namespace-id}-staticsite"
}