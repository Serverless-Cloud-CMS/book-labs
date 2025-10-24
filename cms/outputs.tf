output "code-bucket-export-name" {
  value = aws_cloudformation_stack.shared-resources.outputs["CodePipelineBucket"]
}

output "sns-topic-export-name" {
  value = aws_cloudformation_stack.shared-resources.outputs["SNSSharedTopicArn"]
}

output "shared-cfn-role-export-name" {
  value = aws_cloudformation_stack.shared-resources.outputs["CFNRoleShared"]
}