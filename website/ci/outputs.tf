output "website-address" {
  value = "http://${local.namespace-id}-staticsite.s3-website.${var.region}.amazonaws.com"
}

output "website-bucket" {
  value = "${local.namespace-id}-staticsite"
}
