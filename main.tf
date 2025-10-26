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
  branch     = "lab7-cms-workflow"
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
    workflow-app = "lab11"
  }
  source = "./services/ci"
  repository = var.repository
  branch = each.value
  app-key = each.key
  depends_on = [module.shared-infra]
}

// Added in Lab 9 for Lambda Local Testing Setup
module "services-shared-testing" {
  source = "./services/shared/sam-tests"
  depends_on = [module.shared-infra]
}


