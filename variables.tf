
variable "branch" {
  type        = string
  description = "The branch of the repository to deploy"
  validation {
    condition     = length(var.branch) > 0
    error_message = "Branch name must not be empty"
  }
}

variable "region" {
  default = "us-east-1"
  type    = string
  validation {
    condition     = contains(["us-east-1", "us-west-2", "us-east-2", "us-west-1"], var.region)
    error_message = "Region must be one of us-east-1, us-west-2, or us-east-2, us-west-1"
  }
}

variable "repository" {
  type        = string
  description = "The repository URL for the source code"
}

variable "email" {
  type        = string
  description = "The email address for notifications"
  validation {
    condition     = can(regex("^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$", var.email))
    error_message = "Email must be a valid email address"
  }
}


variable "jira_token" {
  sensitive = true
}
variable "jira_domain" {}
variable "jira_projectid" {}
variable "jira_issueid" {}
variable "jira_username" {}

