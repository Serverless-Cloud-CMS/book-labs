# Lab 1
<!-- TOC -->
* [Overview](#overview)
* [Prerequisites](#prerequisites)
* [Lab Instructions](#lab-instructions)
* [New Artifacts Generated](#new-artifacts-generated)
* [Summary](#summary)
* [Reference Documentation](#reference-documentation)
<!-- TOC -->

## Overview

This lab sets up the Dockerfile and Docker environment for the CMS Serverless DevOps tutorial. It provides scripts for cleaning up AWS S3 buckets and running the development environment in Docker. The lab demonstrates how to build and run the Docker image, either manually or using helper scripts.

## Prerequisites

- Docker installed ([Docker Community Edition](https://docs.docker.com/get-docker/))
- Basic familiarity with command-line tools

## Lab Instructions

### 1. Clean Up Scripts

- Cleanup scripts are available in the [infra/bin](infra/bin) directory to empty AWS S3 buckets for teardown.

### 2. Docker Helper Run Script

- Use the [docker-run.sh](docker-run.sh) script from the root of the repository to run the Docker container with the necessary tools and environment variables.

#### Manual Docker Setup

1. **Install Docker**: Ensure Docker is installed on your machine.
2. **Build the Docker Image**:
    ```bash
    docker build -t local/cms-bastion:[lab#] -f infra/docker/Dockerfile .
    ```
3. **Run the Docker Container**:
    ```bash
    docker run -it local/cms-bastion:latest /bin/bash
    ```
    Example output:
    ```
    Terraform version:
    Terraform v1.11.4
    on linux_arm64

    Your version of Terraform is out of date! The latest version
    is 1.12.1. You can update by downloading from https://developer.hashicorp.com/terraform/install

    AWS CLI version:
    aws-cli/2.26.7 Python/3.13.2 Linux/6.10.14-linuxkit exe/aarch64.debian.12

    Python version:
    Python 3.11.2

    Git branch:
    lab1

    Node.js version:
    v20.19.2
    [node@lab1 src]$
    ```

#### Docker Setup Script with Mounting (Recommended)

- Run with mounting to keep state on your local machine:
    ```
    . ./docker-run.sh --mount-source
    ```
    Example output is similar to above.

#### Docker Setup Script Embedding

- Run with embedding to copy the branch to the container (state is kept in the container):
    ```
    . ./docker-run.sh --build-with-source
    ```

## New Artifacts Generated

- Docker image for CMS application
- Scripts for AWS S3 cleanup in `infra/bin`
- Helper script: `docker-run.sh`

## Summary

This lab prepares your environment for the CMS Serverless DevOps tutorial by providing Docker setup instructions and cleanup scripts. It enables a consistent development environment using Docker.

## Reference Documentation

- [Docker Community Edition](https://docs.docker.com/get-docker/)
- [Terraform Install Guide](https://developer.hashicorp.com/terraform/install)
