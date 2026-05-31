#!/usr/bin/env bash
. ./../shared/sam-tests/test_utils.sh IndexerRole

cd ../../cms-helper
test_node cms-helper
npm run build
cp -r node_modules ../services/shared/dist/node_modules
cp package.json ../services/shared/dist/package.json
cd ../services/dynamodb-app
test_node dynamodb-app


function cleanup_dyn() {
  docker stop dynamodb && docker rm dynamodb && docker network rm dyno-net
  cleanup ${BUCKET}
}

trap cleanup_dyn EXIT SIGINT

function dynamodbSetup() {

  TABLENAME=$1
  aws dynamodb list-tables --endpoint-url http://localhost:8000
  aws dynamodb create-table --endpoint-url http://localhost:8000 \
      --table-name $TABLENAME \
      --attribute-definitions \
          AttributeName=Id,AttributeType=S \
          AttributeName=Category,AttributeType=S \
          AttributeName=PostDate,AttributeType=N \
      --key-schema AttributeName=Id,KeyType=HASH \
      --global-secondary-indexes "IndexName=GSTypeIndex,KeySchema=[{AttributeName=Category,KeyType=HASH},{AttributeName=PostDate,KeyType=RANGE}],Projection={ProjectionType=ALL},ProvisionedThroughput={ReadCapacityUnits=5,WriteCapacityUnits=5}" \
      --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5
  aws dynamodb list-tables --endpoint-url http://localhost:8000
  aws dynamodb put-item --endpoint-url http://localhost:8000 \
    --table-name $TABLENAME  \
    --item \
        '{"Id": {"S": "keyTestMeasd33dd"},"Category":{"S":"blog"},"Content": {"S": "Something Here"}}' \
    --return-consumed-capacity TOTAL
  aws dynamodb scan --endpoint-url http://localhost:8000 --table-name $TABLENAME

}

sam validate
sam build

BUCKET=$(cat ../shared/sam-tests/local.json | python -c 'import json,sys;x=json.load(sys.stdin);t=x["CMSDBIndexFunction"]["PUBLISH_BUCKET"];print(json.dumps(t))' | tr -d '"')
echo ${BUCKET}
MAIN_TEST_FILE="../shared/test-data/basic_post_transformed.json"
TEST_FILE_NAME="basic_post_transformed.json"
aws s3 cp $MAIN_TEST_FILE s3://$BUCKET/ready-to-publish/${TEST_FILE_NAME}

#setup Event
VER=$(cat ../shared/events/event-bridge.json | python -c 'import json,sys;x=json.load(sys.stdin);x["detail"]["transform"]["post"]["bucket"]="'$BUCKET'";x["detail"]["transform"]["post"]["key"]="'ready-to-publish/$TEST_FILE_NAME'";print(json.dumps(x))')
echo ${VER} > event.json
#
## Invoke the Actual Test
docker network create dyno-net
docker run -p 8000:8000 --network dyno-net --name dynamodb -d amazon/dynamodb-local
# Setup the tables
dynamodbSetup $BUCKET

echo "Testing Catalog Updates function which provides catalog for next set of tests..."
aws s3 cp ../shared/test-data/west-thin.jpg s3://$BUCKET/workflow/catalog/images/image.jpg
aws s3 cp ../shared/test-data/catalog-update.json s3://$BUCKET/workflow/catalog/1828dndn-12b0-4129-940d-77ee4008339c

cp src/__tests__/catalog_index_event.json catalog_event.json

sam local invoke --env-vars ../shared/sam-tests/local.json --event catalog_event.json --docker-network dyno-net CMSDBCatalogUpdate

sam local invoke --env-vars ../shared/sam-tests/local.json --event event.json --docker-network dyno-net CMSDBIndexFunction

# Test Catalog Indexer
echo "Testing Catalog Indexer function..."
#
aws dynamodb scan --endpoint-url http://localhost:8000 --table-name $BUCKET
#

##echo Starting API with Data
sam local start-api  --env-vars ../shared/sam-tests/local.json --docker-network dyno-net -p 3001
#Clean up
cleanup_dyn
#docker stop dynamodb && docker rm dynamodb && docker network rm dyno-net
echo "Async Test of Lambda  Complete"
