terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "region" {}

data "aws_caller_identity" "current" {}

data "aws_serverlessapplicationrepository_application" "indexer" {
  application_id = "arn:aws:serverlessrepo:${var.region}:${data.aws_caller_identity.current.account_id}:applications/cmslab-indexer-api"
}

data "aws_serverlessapplicationrepository_application" "transform" {
  application_id = "arn:aws:serverlessrepo:${var.region}:${data.aws_caller_identity.current.account_id}:applications/cmslab-transform"
}

data "aws_serverlessapplicationrepository_application" "workflow" {
  application_id = "arn:aws:serverlessrepo:${var.region}:${data.aws_caller_identity.current.account_id}:applications/cmslab-workflow-app"
  semantic_version = "5.1.0"
}


resource "local_file" "example" {
  content  = templatefile("${path.module}/template.tftpl", {
    IndexerAppId = data.aws_serverlessapplicationrepository_application.indexer.application_id,
    IndexerAppVersion = data.aws_serverlessapplicationrepository_application.indexer.semantic_version,
    TransformerAppId = data.aws_serverlessapplicationrepository_application.transform.application_id,
    TransformerAppVersion = data.aws_serverlessapplicationrepository_application.transform.semantic_version,
    WorkflowAppId = data.aws_serverlessapplicationrepository_application.workflow.application_id ,
    WorkflowAppVersion = data.aws_serverlessapplicationrepository_application.workflow.semantic_version
  })
  filename = "${path.module}/output-template.yaml"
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