variable "kms_id" {
    description = "KMS Key ID for encrypting Jira credentials"
    type        = string
}

data "aws_ssm_parameter" "jira-domain" {
  name = "${terraform.workspace}.website.jira-domain"
}

data "aws_ssm_parameter" "jira-token" {
  name = "${terraform.workspace}.website.jira-token"
}

data "aws_ssm_parameter" "jira-projectid" {
  name = "${terraform.workspace}.website.jira-projectid"
}

data "aws_ssm_parameter" "jira-issueid" {
  name = "${terraform.workspace}.website.jira-issueid"
}

data "aws_ssm_parameter" "jira-username" {
  name = "${terraform.workspace}.website.jira-username"
}



resource "random_id" "server" {
  keepers = {
    # Generate a new id each time we switch to a new AMI id
    workspace = terraform.workspace
  }
  byte_length = 3
}

locals {
  stack-name = "cms-managed-${terraform.workspace}-samlocal-${random_id.server.dec}"
}

data "aws_cloudformation_export" "cfn_role" {
  name = "${terraform.workspace}-ci-cfn-role-arn"
}

resource "aws_cloudformation_stack" "test-resources" {
  name = "${local.stack-name}"
  template_body = file("${path.module}/test-template.yaml")
  iam_role_arn = data.aws_cloudformation_export.cfn_role.value

  parameters = {
    TestPrefix = "${local.stack-name}"
    KMSKeyID      = var.kms_id
  }
  capabilities = ["CAPABILITY_NAMED_IAM"]

}

resource "local_file" "test-env" {
  content     = <<-EOT
{
  "CMSContentTransformFunction": {
    "PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "STAGE_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "LIBRARY_LOCATION": "/opt/nodejs",
    "NOTIFICATION_EVENT_SOURCE": "testing",
    "NOTIFICATION_ENDPOINT": "${aws_cloudformation_stack.test-resources.outputs["TestBridge"]}"
  },
  "indexer": {
    "PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "SITE_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "LIBRARY_LOCATION": "/opt/nodejs",
    "INDEX_NOTIFICATION_SOURCE": "testing",
    "INDEX_NOTIFICATION_BUS": "${aws_cloudformation_stack.test-resources.outputs["TestBridge"]}"
  },
 "CMSContentAvailableFunction": {
    "STEPFUNCTIONID": ""
  },
  "ticket": {
    "JIRA_USER": "${data.aws_ssm_parameter.jira-username.value}",
    "JIRA_DOMAIN": "${data.aws_ssm_parameter.jira-domain.value}",
    "JIRA_TOKEN": "${data.aws_ssm_parameter.jira-token.value}",
    "JIRA_PROJECTID": "${data.aws_ssm_parameter.jira-projectid.value}",
    "JIRA_ISSUEID": "${data.aws_ssm_parameter.jira-issueid.value}",
    "WORKFLOW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PREVIEW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "RELEASE_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "WORKFLOW_PUBLISH_BUCKET_PREFIX": "metadata/"
  },
  "approved": {
    "NOTIFICATION_ENDPOINT": "${aws_cloudformation_stack.test-resources.outputs["TestBridge"]}",
    "NOTIFICATION_EVENT_NAME": "approved"
  },
  "release": {
    "WORKFLOW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PREVIEW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "RELEASE_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "WORKFLOW_PUBLISH_BUCKET_PREFIX": "metadata/"
  },
  "publishcontent": {
    "WORKFLOW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PREVIEW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "RELEASE_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "WORKFLOW_PUBLISH_BUCKET_PREFIX": "metadata/"
  },
  "TestRoles": {
    "TransformRole": "${aws_cloudformation_stack.test-resources.outputs["TestRole"]}",
    "IndexerRole": "${aws_cloudformation_stack.test-resources.outputs["TestIndexerRole"]}",
    "WorkflowRole": "${aws_cloudformation_stack.test-resources.outputs["TestWorkflowRole"]}"
  },
  "CMSDBIndexFunction": {
    "TABLE_NAME": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "SITE_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "DYNAMODBHOST": "http://dynamodb:8000",
    "LIBRARY_LOCATION": "/opt/nodejs",
    "INDEX_NOTIFICATION_SOURCE": "testing",
    "INDEX_NOTIFICATION_BUS": "${aws_cloudformation_stack.test-resources.outputs["TestBridge"]}"
  },
  "CMSDBCatalogUpdate": {
    "TABLE_NAME": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "SITE_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "DYNAMODBHOST": "http://dynamodb:8000"
  },
  "CMSDBCatalogAPIFunction" : {
    "TABLE_NAME": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "DYNAMODBHOST": "http://dynamodb:8000",
    "LIBRARY_LOCATION": "/opt/nodejs",
    "LOCAL_DB" : "true"
  },
}
EOT
  filename = "${path.module}/local.json"
  depends_on = [aws_cloudformation_stack.test-resources]
}

output "test-bucket" {
  value = "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}"
}

output "test-role" {
  value = "${aws_cloudformation_stack.test-resources.outputs["TestRole"]}"
}

output "test-bridge" {
  value = "${aws_cloudformation_stack.test-resources.outputs["TestBridge"]}"
}
