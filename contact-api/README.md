# Contact form email

A small AWS Lambda function that emails contact form messages to one fixed address. The site calls it from the browser,
so there is no key to hide. Replying to the email answers the visitor.

- **Abuse limits:** only calls from prafulstack.online, 5 messages an hour per visitor, 40 a day in total, and a hidden field for bots.
- **Privacy:** message text and visitor addresses are not logged or stored. Only a hash of the IP address is kept, for about two hours.
- **Cost:** inside the always-free limits of Lambda and DynamoDB.

**Deploy or update** (AWS CloudShell, region ap-south-1): `bash deploy.sh`, then put the URL it prints in
`contactApi` in `src/data/profile.json`. While `contactApi` is empty, the form opens the visitor's email app instead.

**Test:** `pip install pytest pyyaml "moto[dynamodb,ssm]" && pytest contact-api`

**Remove:** `aws cloudformation delete-stack --stack-name portfolio-contact`
