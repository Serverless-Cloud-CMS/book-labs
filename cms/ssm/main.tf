variable "jira_token" {
  sensitive = true
}
variable "jira-domain" {}
variable "jira-projectid" {}
variable "jira-issueid" {}
variable "jira-kms-id" {}
variable "jira-username" {}

data "aws_kms_key" "by_alias" {
  key_id = "alias/cms-key-${terraform.workspace}"
}

data "aws_kms_ciphertext" "token" {
  key_id = var.jira-kms-id
  plaintext = var.jira_token
}

resource "aws_ssm_parameter" "jira-token" {
  name = "${terraform.workspace}.website.jira-token"
  type = "String"
  value = data.aws_kms_ciphertext.token.ciphertext_blob
}

resource "aws_ssm_parameter" "jira-username" {
  name = "${terraform.workspace}.website.jira-username"
  type = "String"
  value = var.jira-username
}

resource "aws_ssm_parameter" "jira-domain" {
  name = "${terraform.workspace}.website.jira-domain"
  type = "String"
  value = var.jira-domain
}

resource "aws_ssm_parameter" "jira-projectid" {
  name = "${terraform.workspace}.website.jira-projectid"
  type = "String"
  value = var.jira-projectid
}

resource "aws_ssm_parameter" "jira-issueid" {
  name = "${terraform.workspace}.website.jira-issueid"
  type = "String"
  value = var.jira-issueid
}


resource "aws_ssm_parameter" "jira-kms-id" {
  name = "${terraform.workspace}.website.kms-id"
  type = "String"
  value = var.jira-kms-id
}