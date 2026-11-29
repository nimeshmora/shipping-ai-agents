# Chapter 10. The crew's server, written down. Terraform makes it, and can make it again.
#
#   cd deploy/terraform
#   terraform init
#   terraform plan  -var="my_ip=203.0.113.7/32"
#   terraform apply -var="my_ip=203.0.113.7/32"
#   terraform destroy   (when you've finished practising: the server costs money every hour)
#
# Everything here is what you clicked in the AWS console in Chapter 8.

terraform {
  required_version = ">= 1.9"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.region
}

variable "region" {
  default = "us-east-1"
}

variable "instance_type" {
  default = "t3.small" # 2 vCPUs and 2 GiB of memory
}

variable "my_ip" {
  description = "Your own IP address, like 203.0.113.7/32. Only this address may use SSH."
  type        = string
}

variable "public_key_path" {
  default = "~/.ssh/id_ed25519.pub"
}

# The newest Ubuntu 26.04 image, as published by Canonical.
data "aws_ssm_parameter" "ubuntu" {
  name = "/aws/service/canonical/ubuntu/server/26.04/stable/current/amd64/hvm/ebs-gp3/ami-id"
}

resource "aws_key_pair" "crew" {
  key_name   = "crew"
  public_key = file(pathexpand(var.public_key_path))
}

# The firewall: SSH from your address only, and the web from anywhere.
resource "aws_security_group" "crew" {
  name        = "crew"
  description = "Botley's crew"

  ingress {
    description = "SSH from my IP only"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.my_ip]
  }
  ingress {
    description = "HTTP (Certbot uses it, then it redirects to HTTPS)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    description = "The crew may call out to anywhere (the model API, Supabase, Docker Hub)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# A role the server uses to read its secrets. No AWS keys are stored on the server.
resource "aws_iam_role" "crew" {
  name = "crew-server"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "ec2.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "read_crew_secrets" {
  name = "read-crew-secrets"
  role = aws_iam_role.crew.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "secretsmanager:GetSecretValue"
      Resource = "arn:aws:secretsmanager:${var.region}:*:secret:crew/production-*"
    }]
  })
}

resource "aws_iam_instance_profile" "crew" {
  name = "crew-server"
  role = aws_iam_role.crew.name
}

resource "aws_instance" "crew" {
  ami                    = data.aws_ssm_parameter.ubuntu.value
  instance_type          = var.instance_type
  key_name               = aws_key_pair.crew.key_name
  vpc_security_group_ids = [aws_security_group.crew.id]
  iam_instance_profile   = aws_iam_instance_profile.crew.name

  root_block_device {
    volume_size = 20 # GiB. Docker images need room.
    volume_type = "gp3"
  }

  metadata_options {
    http_tokens = "required" # only the safer IMDSv2 way of asking for the role's credentials
  }

  tags = { Name = "crew" }
}

# An address that stays the same when the server is stopped and started.
resource "aws_eip" "crew" {
  instance = aws_instance.crew.id
  domain   = "vpc"
}

output "ip" {
  value = aws_eip.crew.public_ip
}

output "ssh" {
  value = "ssh ubuntu@${aws_eip.crew.public_ip}"
}
