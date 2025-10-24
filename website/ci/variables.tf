variable "branch" {
  type        = string
  description = "The branch of the repository to deploy"
  validation {
    condition     = length(var.branch) > 0
    error_message = "Branch name must not be empty"
  }
}

variable "repository" {
  type        = string
  description = "The repository URL for the source code"
}

