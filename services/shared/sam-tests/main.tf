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
  "release": {
    "WORKFLOW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PREVIEW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "RELEASE_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "WORKFLOW_PUBLISH_BUCKET_PREFIX": "metadata/"
  },
  "content": {
    "WORKFLOW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "PREVIEW_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "RELEASE_PUBLISH_BUCKET": "${aws_cloudformation_stack.test-resources.outputs["TestBucket"]}",
    "WORKFLOW_PUBLISH_BUCKET_PREFIX": "metadata/"
  },
  "TestRoles": {
    "TransformRole": "${aws_cloudformation_stack.test-resources.outputs["TestRole"]}",
    "IndexerRole": "${aws_cloudformation_stack.test-resources.outputs["TestIndexerRole"]}",
    "WorkflowRole": "${aws_cloudformation_stack.test-resources.outputs["TestWorkflowRole"]}"
  }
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
