#!/usr/bin/env bash
# Chapter 11. The crew on AWS ECS Fargate, with Express Mode. Read the chapter first: it costs money.
# Express Mode makes the Fargate service, a load balancer with HTTPS, and an address for you.
# You need two IAM roles (the chapter explains them) and secrets in Secrets Manager.
set -euo pipefail

ACCOUNT=123456789012
REGION=us-east-1
IMAGE=docker.io/yourname/crew:1.0
SECRET_ARN=arn:aws:secretsmanager:$REGION:$ACCOUNT:secret:crew/production-AbCdEf

aws ecs create-express-gateway-service --region "$REGION" \
  --execution-role-arn "arn:aws:iam::$ACCOUNT:role/ecsTaskExecutionRole" \
  --infrastructure-role-arn "arn:aws:iam::$ACCOUNT:role/ecsInfrastructureRoleForExpressServices" \
  --primary-container "image=$IMAGE,containerPort=8000,environment=[{name=MODEL,value=pretend}],secrets=[{name=CREW_API_KEYS,valueFrom=$SECRET_ARN:CREW_API_KEYS::},{name=DATABASE_URL,valueFrom=$SECRET_ARN:DATABASE_URL::},{name=REDIS_URL,valueFrom=$SECRET_ARN:REDIS_URL::}]" \
  --health-check-path /health \
  --scaling-target minTaskCount=1,maxTaskCount=3

# Express Mode uses the default VPC and its public subnets. To reach a private Redis
# (ElastiCache), add --network-configuration with your own subnets and security groups.
#
# The worker needs no load balancer, and every Express service gets one. So the worker is a
# plain ECS service on Fargate, made from a task definition that runs:
#   celery -A worker worker --loglevel=info
