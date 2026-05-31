#!/usr/bin/env bash

# Add Utils Library - See
. ./../shared/sam-tests/test_utils.sh TransformRole

# Build
python3 -m venv .venv
source .venv/bin/activate
rm -rf .aws-sam
cd ../../cms-helper
test_node cms-helper
npm run build
cp -r node_modules ../services/shared/dist/node_modules
cp package.json ../services/shared/dist/package.json
cd ../services/transform-app
test_node transform-app

# Make sure to run the Terraform main.tf in the sam-tests for test setup
sam build

# Validate the SAM Template in the local directory
sam validate

BUCKET=$(cat ../shared/sam-tests/local.json | python -c 'import json,sys;x=json.load(sys.stdin);t=x["CMSContentTransformFunction"]["PUBLISH_BUCKET"];print(json.dumps(t))' | tr -d '"')
echo ${BUCKET}

## Set Testfile for tests
MAIN_TEST_FILE="../shared/test-data/basic_post.json"
TEST_FILE_NAME="basic_post.json"

#### Copy the Test file to S3 like a trigger
aws s3 cp $MAIN_TEST_FILE s3://$BUCKET/stage/${TEST_FILE_NAME}
echo Using Test File ${BUCKET}/stage/${TEST_FILE_NAME}
##
### Get the Version of the File and Create Event with Bucket, Key and Version
echo Generating Event for ${BUCKET}/stage/${TEST_FILE_NAME}
generate_event "stage/$TEST_FILE_NAME" $BUCKET
##
### Invoke the Actual Test
lambda_exec CMSContentTransformFunction

## Set Testfile for Media tests
MAIN_TEST_FILE="../shared/test-data/basic_media_post.json"
TEST_FILE_NAME="basic_media_post.json"
MEDIA_FILE="../shared/test-data/boats.jpg"
MEDIA_FILE_NAME="boats.jpg"

#### Copy the Test file to S3 like a trigger
aws s3 cp $MAIN_TEST_FILE s3://$BUCKET/stage/${TEST_FILE_NAME}
aws s3 cp $MEDIA_FILE s3://$BUCKET/media/${MEDIA_FILE_NAME}
echo Using Test File ${BUCKET}/stage/${TEST_FILE_NAME}
##
### Get the Version of the File and Create Event with Bucket, Key and Version
echo Generating Event for ${BUCKET}/stage/${TEST_FILE_NAME}
generate_event  "stage/$TEST_FILE_NAME" $BUCKET

lambda_exec CMSContentTransformFunction

cleanup $BUCKET
