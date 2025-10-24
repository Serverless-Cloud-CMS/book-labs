# This is the main file that will be used to create the infrastructure

# Shared Infrastructure for the website
module "shared-infra" {
  source = "./cms"
  email  = var.email
  region = var.region
}

# Create the CI/CD pipeline for the website
module "web-ci" {
  depends_on = [module.shared-infra]
  source     = "./website/ci"
  repository = var.repository
  branch     = var.branch
}

