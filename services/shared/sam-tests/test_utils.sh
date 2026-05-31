#!/usr/bin/env bash

function cleanup() {
  echo "Cleaning up..."

  #  Safely remove the .aws-sam directory if it exists
  if [ -d ".aws-sam" ]; then
    rm -rf .aws-sam
    echo "Removed existing .aws-sam directory."
  fi

  # Remove temporary files
  rm -f put_event.json lambda_output.txt lambda.log
  echo "Removed temporary files."

  # Remove S3 test files if BUCKET is set
  if [ -n "$1" ]; then
    . ./../../infra/bin/cleanup_s3.sh --bucket $1
     echo "Cleaned up S3 test files in bucket $1."
  fi

  # Reset AWS Environment Variables to avoid conflicts
  unset AWS_ACCESS_KEY_ID
  unset AWS_SECRET_ACCESS_KEY
  unset AWS_SESSION_TOKEN

  # Deactivate the virtual environment
  deactivate
  # Remove the .venv directory
  rm -rf .venv
  echo "Removed .venv directory."
}

function lambda_exec() {
  ### Invoke the Actual Test
  echo "Testing $1 function"
  # Invoke the Lambda Function with the Event and capture output in a file
  echo Invoking Lambda Function $1 Function >> lambda_output.txt
  ## Note: --debug-port 5890 can be used to attach a debugger
  ## sam local invoke --debug-port 5890 --env-vars ../shared/sam-tests/local.json --event put_event.json CMSContentTransformFunction
  sam local invoke --env-vars ../shared/sam-tests/local.json --event put_event.json -l lambda.log $1  >> lambda_output.txt 2>&1
  if [ $? -ne 0 ]; then
    echo "Lambda invocation failed. Check lambda_output.txt for details."
    exit 1
  fi
  echo Lambda Function Complete, checking results

  # Cat the output file for ERROR and exit if found
  grep -i error lambda.log | grep -v "NotFound: UnknownError\|de_CommandError" && { echo "Errors found in Lambda output. Exiting."; exit 1; }
  echo No Errors in Lambda Output
  ##
  echo Async Test of Lambda  Complete and Published files
}

function test_node() {
  npm install
  # Run npm test and exit on failure
  npm test || { echo "Tests failed! Exiting."; exit 1; }
  echo "Tests passed in ${1}."
}

function handle_exit() {
  echo "Script interrupted. Not Performing cleanup for review..."
  exit 1
}

function generate_event() {
  VERSION=$(aws s3api head-object --bucket ${2} --key ${1} --query VersionId --output text)
  sam local generate-event s3 put --bucket ${2} --key ${1} > put_event.json
  VER=$(cat put_event.json | python -c 'import json,sys;x=json.load(sys.stdin);x["Records"][0]["s3"]["object"]["versionId"]="'$VERSION'";print(json.dumps(x))')
  echo ${VER} > put_event.json
}

# Trap to handle script interruptions
trap handle_exit INT TERM
cleanup
echo "Starting tests..." > lambda_output.txt
echo "" > lambda.log

# Ensure $1 is not empty
if [ -z "$1" ]; then
  echo "Error: Please provide the role key from local.json as the first argument."
  exit 1
fi

# Init Python Virtual Environment for JSON parsing
python3 -m venv .venv && source .venv/bin/activate

# Get Role from Terraform output

ROLE=$(cat ../shared/sam-tests/local.json | python -c 'import json,sys;x=json.load(sys.stdin);t=x["TestRoles"]["'$1'"];print(json.dumps(t))' | tr -d '"')

# Capture the AWS Session details and export as env variables
read AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN <<<$(aws sts assume-role --role-arn "${ROLE}" --role-session-name "TransformTestSession" --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken]' --output text)
export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN
echo "Assumed Role ${ROLE} and exported temporary credentials."


