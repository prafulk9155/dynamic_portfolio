#!/usr/bin/env bash
# Installs or updates the contact form's email function. Run it in AWS CloudShell, region ap-south-1.
# It reuses the Gmail sender and app password of the taskflow-mailer stack, and changes nothing in that stack.
#   bash deploy.sh [recipient@example.com]
set -euo pipefail
export AWS_REGION=ap-south-1 AWS_DEFAULT_REGION=ap-south-1 AWS_PAGER=""
STACK=portfolio-contact; PARAM=/taskflow-mailer/smtp-password
cd "$(dirname "$0")"

SENDER=$(aws cloudformation describe-stacks --stack-name taskflow-mailer \
  --query 'Stacks[0].Parameters[?ParameterKey==`Sender`].ParameterValue' --output text)
aws ssm get-parameter --name "$PARAM" --query Parameter.Name --output text >/dev/null
RECIPIENT=${1:-$SENDER}
[[ "$SENDER" == *@*.* && "$RECIPIENT" == *@*.* ]] || { echo "Sender or recipient is not an email address."; exit 1; }

aws cloudformation deploy --stack-name "$STACK" --template-file template.yaml --capabilities CAPABILITY_IAM \
  --no-fail-on-empty-changeset --parameter-overrides "Sender=$SENDER" "Recipient=$RECIPIENT"
echo; echo "Messages go to $RECIPIENT. Contact URL:"
aws cloudformation describe-stacks --stack-name "$STACK" --query 'Stacks[0].Outputs[?OutputKey==`ContactUrl`].OutputValue' --output text
