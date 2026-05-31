FROM node:22-bookworm

# Set environment variables
ENV VIRTUAL_ENV=/opt/venv
ENV PATH="$VIRTUAL_ENV/bin:$PATH"
ENV TERRAFORM_VERSION="1.11.4"
ENV AWS_CLI_VERSION="2.26.7"
ENV SAM_CLI_VERSION="v1.137.1"


# Install dependencies and tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-venv \
    build-essential \
    wget \
    curl \
    less \
    gnupg \
    unzip && \
    curl "https://awscli.amazonaws.com/awscli-exe-linux-$(uname -m)-$AWS_CLI_VERSION.zip" -o "awscliv2.zip" && \
    unzip awscliv2.zip && \
    ./aws/install && \
    rm -rf awscliv2.zip aws

# Install Terraform
RUN ARCH=$(uname -m) && \
    if [ "$ARCH" = "x86_64" ]; then ARCH="amd64"; fi && \
    if [ "$ARCH" = "aarch64" ]; then ARCH="arm64"; fi && \
    wget -O terraform.zip "https://releases.hashicorp.com/terraform/$TERRAFORM_VERSION/terraform_${TERRAFORM_VERSION}_linux_${ARCH}.zip" && \
    unzip terraform.zip -d /usr/local/bin && \
    rm -f terraform.zip

# Install AWS SAM CLI
RUN ARCH=$(uname -m) && \
    if [ "$ARCH" = "x86_64" ]; then ARCH="x86_64"; fi && \
    if [ "$ARCH" = "aarch64" ]; then ARCH="arm64"; fi && \
    echo "ARCH is $ARCH" && \
    curl -Lo sam-installation.zip "https://github.com/aws/aws-sam-cli/releases/download/$SAM_CLI_VERSION/aws-sam-cli-linux-$ARCH.zip" && \
    unzip sam-installation.zip -d sam-installation && \
    ./sam-installation/install && \
    rm -rf sam-installation.zip sam-installation

# Install Docker CLI
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    gnupg && \
    install -m 0755 -d /etc/apt/keyrings && \
    curl -fsSL https://download.docker.com/linux/debian/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg && \
    chmod a+r /etc/apt/keyrings/docker.gpg && \
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/debian bookworm stable" > /etc/apt/sources.list.d/docker.list && \
    apt-get update && apt-get install -y --no-install-recommends docker-ce-cli && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

# Clean up
RUN apt-get clean && rm -rf /var/lib/apt/lists/*

# Set permissions for the node user to access aws and sam
RUN chown -R node:node /usr/local/aws-cli /usr/local/bin/sam

# Accept build argument for project root
ARG PROJECT_ROOT=.

# Copy project source if provided
COPY $PROJECT_ROOT /src

# Accept build argument for project root
ARG SCRIPTS_ROOT=./infra/bin

# Copy project source if provided
COPY $SCRIPTS_ROOT /usr/local/bin

RUN chmod +x /usr/local/bin/*

# Set the working directory
WORKDIR /src

# Expose the application port
EXPOSE 3000

# Use a non-root user
USER node

# Set the entrypoint to print-versions.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
