#!/bin/bash
# check for a flag using --prefix or a flag using --bucket
# if --prefix is used, then the script will delete all buckets with the prefix
# if --bucket is used, then the script will delete the bucket provided
# if no flag is used, then the script will delete the bucket provided as an argument
# Usage: ./delete_s3.sh --prefix <bucket_prefix>
# Usage: ./delete_s3.sh --prefix <bucket_prefix> --dry-run
# Usage: ./delete_s3.sh --bucket <bucket_name>
# Usage: ./delete_s3.sh --bucket <bucket_name> --dry-run

function delete_bucket() {
  # Check if the bucket name is provided
  if [ -z "$1" ]; then
      echo "Please provide the bucket name"
      exit 1
  fi

  BUCKET_NAME=$1
  # Check for a dry run parameter
  if [ "$2" = "--dry-run" ]; then
      echo "Dry run - Would be deleting the bucket $BUCKET_NAME"
      return
  fi

  echo "Deleting the bucket $BUCKET_NAME"

  # Check if the bucket has versioning configured
  versioning_status=$(aws s3api get-bucket-versioning --bucket "$BUCKET_NAME" --query 'Status' --output text)
  if [ "$versioning_status" != "Enabled" ]; then
      echo "Bucket versioning is not enabled or not configured"
      VERSION_CLEANUP_REQUIRED=false
  else
      VERSION_CLEANUP_REQUIRED=true
  fi

  if [ "$VERSION_CLEANUP_REQUIRED" = true ]; then
      # Delete all versions of all objects in the bucket
      versions=$(aws s3api list-object-versions --bucket "$BUCKET_NAME" --query 'Versions[].[Key,VersionId]' --output text)
      if [ -n "$versions" ]; then
          echo "$versions" | while read -r key version_id; do
              aws s3api delete-object --bucket "$BUCKET_NAME" --key "$key" --version-id "$version_id"
          done
      fi

      # Delete all delete markers in the bucket
      delete_markers=$(aws s3api list-object-versions --bucket "$BUCKET_NAME" --query 'DeleteMarkers[].[Key,VersionId]' --output text)
      if [ -n "$delete_markers" ]; then
          echo "$delete_markers" | while read -r key version_id; do
              aws s3api delete-object --bucket "$BUCKET_NAME" --key "$key" --version-id "$version_id"
          done
      fi
  fi

  # Delete all objects in the bucket
  aws s3 rm "s3://$BUCKET_NAME" --recursive

  # Delete the bucket itself
  aws s3api delete-bucket --bucket "$BUCKET_NAME"

  # Check if the bucket is deleted
  if [ $? -eq 0 ]; then
      echo "Bucket $BUCKET_NAME is deleted"
  else
      echo "Failed to delete the bucket $BUCKET_NAME"
  fi
}

# Check if the AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo "AWS CLI is not installed"
    exit 1
fi

# Check if the flag is provided
if [ -z "$1" ]; then
    echo "Please provide the flag --prefix or --bucket"
    exit 1
fi

# Check for a Dry Run Flag
if [ "$3" = "--dry-run" ]; then
    DRY_RUN="--dry-run"
else
    DRY_RUN=""
fi

# Check if the flag is --prefix
if [ "$1" = "--prefix" ]; then
    # Check if the prefix name is provided
    if [ -z "$2" ]; then
        echo "Please provide the bucket prefix name"
        exit 1
    fi

    BUCKET_PREFIX=$2
    for bucket in $(aws s3api list-buckets --query "Buckets[?starts_with(Name, '$BUCKET_PREFIX')].Name" --output text); do delete_bucket $bucket $DRY_RUN; done
fi

# Check if the flag is --bucket
if [ "$1" = "--bucket" ]; then
    delete_bucket $2 $DRY_RUN
fi

# End of the script