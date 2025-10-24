# Code Bucket Export Name
output "code-bucket-export-name" {
  value = module.shared-infra.code-bucket-export-name
}

# Code Pipeline SNS Topic Export Name
output "sns-topic-export-name" {
  value = module.shared-infra.sns-topic-export-name
}

output "deployment-prefix" {
  value = module.cms-ci.deployment-prefix
}