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

data "aws_caller_identity" "current" {}

data "aws_serverlessapplicationrepository_application" "indexer" {
  application_id = "arn:aws:serverlessrepo:${var.region}:${data.aws_caller_identity.current.account_id}:applications/cmslab-indexer-api"
}

data "aws_serverlessapplicationrepository_application" "transform" {
  application_id = "arn:aws:serverlessrepo:${var.region}:${data.aws_caller_identity.current.account_id}:applications/cmslab-transform"
}

data "aws_serverlessapplicationrepository_application" "workflow" {
  application_id = "arn:aws:serverlessrepo:${var.region}:${data.aws_caller_identity.current.account_id}:applications/cmslab-workflow-app"
}

# Use a Random ID Generator to keep some things unique.
resource "random_id" "server" {
  keepers = {
    # Generate a new id each time we switch to a new AMI id
    workspace = terraform.workspace
  }
  byte_length = 3
}

resource "aws_cloudformation_stack" "kms" {
  name = "${local.namespace-id}-kms"
  template_body = file("./infra/kms/template.yaml")
  parameters = {
    Environment = terraform.workspace
    DevOpsUserName = "cms-devops"
  }
  capabilities = ["CAPABILITY_IAM","CAPABILITY_AUTO_EXPAND"]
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
  name = local.namespace-id
  template_body = file("./cms/ci/ci-pipeline.yaml")
  parameters = {
    Environment = local.env
    PipelineName = "${local.namespace}-${var.branch}"
    Repository = var.repository
    BranchName = var.branch
    TemplateFile = "cms/template.yaml"
    TemplateConfigFile="cms/template_config.json"
    WebSiteBucketPrefix = "${local.namespace-id}"
    WebStackName = "${local.namespace-id}-staticsite"
    EditorStackName = "${local.namespace-id}-editor"
    EditorTemplateFile = "infra/templates/protected-site/template.yaml"
    AuthDomain = local.auth-namespace-id
    PublishBucketName = "${local.namespace-id}-transform"
    IdentityStackName = aws_cloudformation_stack.auth.name
    EditorWebSiteBucketName ="${local.namespace-id}-editorsite"
    DeploymentPrefix = "${local.namespace-id}"
    MetaDataBucket = "${local.namespace-id}-workflow"
    MetaDataPrefix = "metadata/"
  }
  tags = {
    Environment = local.env
    Usage       = "Primary CMS Services CI/CD Pipelines"
  }
  capabilities = ["CAPABILITY_NAMED_IAM"]
}

output "Transformer_APP_Map" {
  value = {
    application_id   = data.aws_serverlessapplicationrepository_application.transform.application_id
    semantic_version = data.aws_serverlessapplicationrepository_application.transform.semantic_version
  }
}
output "Indexer_APP_Map" {
  value = {
    application_id   = data.aws_serverlessapplicationrepository_application.indexer.application_id
    semantic_version = data.aws_serverlessapplicationrepository_application.indexer.semantic_version
  }
}

output "Workflow_APP_Map" {
  value = {
    application_id   = data.aws_serverlessapplicationrepository_application.workflow.application_id
    semantic_version = data.aws_serverlessapplicationrepository_application.workflow.semantic_version
  }
}

output "kms-id" {
  value = aws_cloudformation_stack.kms.outputs["KMSKeyId"]
}

output "kms-alias" {
  value = aws_cloudformation_stack.kms.outputs["KMSAliasName"]

}

output "deployment-prefix" {
  value = "${local.namespace-id}"
}