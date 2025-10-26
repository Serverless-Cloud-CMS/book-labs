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
BUCKET=$(cat ../shared/sam-tests/local.json | python -c 'import json,sys;x=json.load(sys.stdin);t=x["content"]["WORKFLOW_PUBLISH_BUCKET"];print(json.dumps(t))' | tr -d '"')
echo ${BUCKET}

# Test Preview Ticket
cp src/__tests__/cms_workflow_event.json put_event.json
lambda_exec content

aws s3 ls ${BUCKET}/metadata/

# Test Release Ticket
cp src/__tests__/cms_workflow_release_event.json put_event.json
lambda_exec content

echo Async Test of Lambda  Complete

cleanup ${BUCKET}