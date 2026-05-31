# Setup Function for Default Terraform and AWS
function setup() {
  echo "Enter Region for CMS Labs: (us-east-1, us-west-2, etc)"
  read n
  REGION=$n
  echo "Enter Email for CMS Labs for Build Notices:"
  read n
  EMAIL=$n
  echo "Enter Git Repo path ([YourGitAccountName]/[REPONAME]) for CMS Labs:"
  read n
  REPO=$n
  echo "Enter JIRA CLOUD DOMAIN (ex: [DOMAIN].atlassian.net.  Do not add the HTTPS protocol!) for CMS Labs:"
  read n
  JIRA_DOMAIN=$n
  echo "Enter JIRA PROJECT ID (ex: 102020) for CMS Labs:"
  read n
  JIRA_PROJECTID=$n
  echo "Enter JIRA ISSUE ID (ex: 102020) for CMS Labs:"
  read n
  JIRA_ISSUEID=$n
  echo "Enter JIRA USERNAME for CMS Labs:"
  read n
  JIRA_USERNAME=$n
  echo "Enter JIRA TOKEN for CMS Labs:"
  read n
  JIRA_TOKEN=$n
  echo "#Init" > .local
  chmod +x .local
  echo "export TF_VAR_region=$REGION" >> .local
  echo "export TF_VAR_email=$EMAIL" >> .local
  echo "export TF_VAR_repository=$REPO" >> .local
  echo "export AWS_REGION=$REGION" >> .local
  echo "export AWS_DEFAULT_REGION=$REGION" >> .local
  echo "export TF_VAR_jira_domain =$JIRA_DOMAIN" >> .local
  echo "export TF_VAR_jira_projectid =$JIRA_PROJECTID" >> .local
  echo "export TF_VAR_jira_issueid =$JIRA_ISSUEID" >> .local
  echo "export TF_VAR_jira_username =$JIRA_USERNAME" >> .local
  echo "export TF_VAR_jira_token =$JIRA_TOKEN" >> .local

}

# Check for .local, otherwise run setup
if [[ ! -a ".local" ]];then
    setup
else
  echo "Found a .local file and will use it!  Delete .local to re-create settings for labs."
fi

. .local
export TF_VAR_branch=$(git branch |grep "*"| awk '{print $2}')
WRKSPC=$(terraform workspace list|grep "*"| awk '{print $2}')
echo "Using Terraform Workspace ${WRKSPC}"
echo "Using Branch ${TF_VAR_branch}"
echo "Init Configuration Setup in .local file.  Run terraform init to use the configuration.  Only the Bucket for state is required!"