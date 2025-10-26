#!/usr/bin/env bash

# Add Helper Utils for testing - Review the shared/sam-tests/test_utils.sh for functions being used.
. ./../shared/sam-tests/test_utils.sh IndexerRole

cd ../../cms-helper
test_node cms-helper
npm run build
cp -r node_modules ../services/shared/dist/node_modules
cp package.json ../services/shared/dist/package.json
cd ../services/indexer-api
test_node indexer-api

# Make sure to run the Terraform main.tf in the sam-tests for test setup
sam build
# Validate the SAM Template in the local directory
sam validate

BUCKET=$(cat ../shared/sam-tests/local.json | python -c 'import json,sys;x=json.load(sys.stdin);t=x["indexer"]["PUBLISH_BUCKET"];print(json.dumps(t))' | tr -d '"')
echo ${BUCKET}

### Set Testfile for tests
MAIN_TEST_FILE="../shared/test-data/basic_post_transformed.json"
TEST_FILE_NAME="basic_post_transformed.json"

#### Copy the Test file to S3 like a trigger
aws s3 cp $MAIN_TEST_FILE s3://$BUCKET/ready-to-publish/${TEST_FILE_NAME}

echo "Creating event for $TEST_FILE_NAME in bucket $BUCKET"
generate_event "ready-to-publish/$TEST_FILE_NAME" $BUCKET

###
## Invoke the Actual Test
lambda_exec indexer

### Set Testfile for MEdia tests
MAIN_TEST_FILE="../shared/test-data/basic_media_transformed.json"
TEST_FILE_NAME="basic_media_transformed.json"
MEDIA_FILE="../shared/test-data/boats.jpg"
MEDIA_FILE_NAME="boats.cpVEcy0efnpMtBrWb6wJx7_XIH4tu99T.jpg"

#### Copy the Test file to S3 like a trigger
aws s3 cp $MAIN_TEST_FILE s3://$BUCKET/ready-to-publish/${TEST_FILE_NAME}
aws s3 cp $MEDIA_FILE s3://$BUCKET/ready-to-publish/${MEDIA_FILE_NAME}

echo "Creating event for $TEST_FILE_NAME in bucket $BUCKET"
generate_event "ready-to-publish/$TEST_FILE_NAME" $BUCKET
###
## Invoke the Actual Test
lambda_exec indexer

# Catalog tests require uploading the test files to S3
# Test Catalog Updates
echo "Testing Catalog Updates function..."
aws s3 cp ../shared/test-data/west-thin.jpg s3://$BUCKET/workflow/catalog/images/image.jpg
aws s3 cp ../shared/test-data/catalog-update.json s3://$BUCKET/workflow/catalog/1828dndn-12b0-4129-940d-77ee4008339c

cp src/__tests__/catalog_index_event.json put_event.json

# Test Catalog Indexer
echo "Testing Catalog Indexer function..."
lambda exec catalogIndexer
echo Async Test of Lambda  Complete

cleanup $BUCKET