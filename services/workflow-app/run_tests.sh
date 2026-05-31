#!/usr/bin/env bash
. ./../shared/sam-tests/test_utils.sh WorkflowRole

# Build
python3 -m venv .venv
source .venv/bin/activate
rm -rf .aws-sam
cd ../../cms-helper
test_node cms-helper
npm run build
cp -r node_modules ../services/shared/dist/node_modules
cp package.json ../services/shared/dist/package.json
cd ../services/workflow-app
test_node workflow-app

#Run Sam template check and build
sam validate
sam build

# Test Bucket Checks
BUCKET=$(cat ../shared/sam-tests/local.json | python -c 'import json,sys;x=json.load(sys.stdin);t=x["publishcontent"]["WORKFLOW_PUBLISH_BUCKET"];print(json.dumps(t))' | tr -d '"')
echo ${BUCKET}

# Test Preview Ticket
cp ../shared/events/cms_workflow_event.json put_event.json
lambda_exec publishcontent

# Test Release Ticket
cp ../shared/events/cms_workflow_release_event.json put_event.json
lambda_exec publishcontent

## Test Create Ticket
BUCKET=$(cat ../shared/sam-tests/local.json | python -c 'import json,sys;x=json.load(sys.stdin);t=x["ticket"]["RELEASE_PUBLISH_BUCKET"];print(json.dumps(t))' | tr -d '"')
echo ${BUCKET}

## Set Testfile for tests - Depends on previous test
MAIN_TEST_FILE="./test-data/basic_post_transformed.json"
EDITOR_TEST_FILE="./test-data/basic_post.json"
EDITOR_FILE="basic_post.json"
UPDATED_TEST_FILE="./test-data/basic_post_transformed_updated.json"
TEST_FILE_NAME="basic_post_transformed.json"
TEST_RELEASE_FILE_NAME="basic_post_transformed.json"
UPDATED_TEST_FILE_NAME="basic_post_transformed_updated.json"
#META_TEST_FILE_NAME="metadata.json"
#META_TEST_KEY_NAME="metadata.json"

aws s3 ls ${BUCKET}/metadata/

#### Copy the Test file to S3 like a trigger
aws s3 cp $EDITOR_TEST_FILE s3://$BUCKET/stage/${EDITOR_FILE}
echo Using Editor Test File ${BUCKET}/stage/${EDITOR_FILE}
aws s3 cp $MAIN_TEST_FILE s3://$BUCKET/ready-to-publish/${TEST_FILE_NAME}
echo Using Test File ${BUCKET}/ready-to-publish/${TEST_FILE_NAME}
aws s3 cp $UPDATED_TEST_FILE s3://$BUCKET/ready-to-publish/${UPDATED_TEST_FILE_NAME}
echo Using Updated Test File ${BUCKET}/ready-to-publish/${UPDATED_TEST_FILE_NAME}
aws s3 cp $MAIN_TEST_FILE s3://$BUCKET/released/${TEST_RELEASE_FILE_NAME}
echo Using Test File 2 ${BUCKET}/released/${TEST_RELEASE_FILE_NAME}

# The files above contain IDs that are used as Keys to get MetaData that is generated in the above "publishcontent" tests.

cp ../shared/events/ticket_create_event.json put_event.json
lambda_exec ticket
# Step 3 - Update Rejected
cp ../shared/events/reject_event.json put_event.json
lambda_exec rejected
## Test Create Ticket
cp ../shared/events/ticket_check_event.json put_event.json
lambda_exec ticket
cat lambda.log
## Approve Content
cp ../shared/events/ticket_check_event.json put_event.json
lambda_exec approved

echo Async Test of Lambda  Complete

cleanup ${BUCKET}