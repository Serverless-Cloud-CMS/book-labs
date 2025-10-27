# This is the main file that will be used to create the infrastructure

# Shared Infrastructure for the website
module "shared-infra" {
  source = "./cms"
  email  = var.email
  region = var.region
}

# Create the CI/CD pipeline for the website
module "web-ci" {
  source     = "./website/ci"
  repository = var.repository
  branch     = "lab6"
  region     = var.region
  depends_on = [module.shared-infra]
}

# Create the CI/CD pipeline for the CMS
module "cms-ci" {
  source     = "./cms/ci"
  repository = var.repository
  branch     = "lab16"
  region     = var.region
  depends_on = [module.shared-infra]
}

# Create the CI/CD pipeline for the Editor
module "editor-local-ci" {
  source     = "./editor/ci"
  repository = var.repository
  branch     = "lab7"
  depends_on = [module.shared-infra]
}

# Create the CI/CD pipeline for the Lambda Services
module "services-ci" {
  for_each = {
    transform-app = "lab9"
    indexer-api = "lab10"
    workflow-app = "lab13"
    dynamodb-app = "lab15"
  }
  source = "./services/ci"
  repository = var.repository
  depends_on = [module.shared-infra]
  app-key = each.key
  branch = each.value
}

// Added in Lab 9 for Lambda Local Testing Setup
module "services-shared-testing" {
  source = "./services/shared/sam-tests"
  kms_id = module.cms-ci.kms-id
  depends_on = [module.shared-infra, module.ssm-services]
}

module "ssm-services" {
  source = "./cms/ssm"
  jira-kms-id = module.cms-ci.kms-id
  jira-domain = var.jira_domain
  jira-issueid = var.jira_issueid
  jira-projectid = var.jira_projectid
  jira_token = var.jira_token
  jira-username = var.jira_username
  depends_on = [module.shared-infra, module.cms-ci]
}

