# Code Bucket Export Name
output "code-bucket-export-name" {
  value = module.shared-infra.code-bucket-export-name
}

# Code Pipeline SNS Topic Export Name
output "sns-topic-export-name" {
  value = module.shared-infra.sns-topic-export-name
}

# Auth Subdomain
output "auth-subdomain" {
  value = module.editor-local-ci.auth-subdomain
}

output "deployment-prefix" {
  value = module.cms-ci.deployment-prefix
}

output "editor-prefix" {
  value = "${module.editor-local-ci.editor-prefix}-staticsite"
}

output "test-role-arn" {
  value = module.services-shared-testing.test-role
}