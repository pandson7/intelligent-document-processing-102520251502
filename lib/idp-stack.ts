import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class IdpStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // S3 bucket for document storage
    const documentBucket = new s3.Bucket(this, 'DocumentBucket102520251502', {
      bucketName: `idp-documents-102520251502`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      cors: [
        {
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST, s3.HttpMethods.PUT],
          allowedOrigins: ['*'],
          allowedHeaders: ['*'],
          maxAge: 3000,
        },
      ],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // DynamoDB table for results storage
    const resultsTable = new dynamodb.Table(this, 'ResultsTable102520251502', {
      tableName: 'idp-results-102520251502',
      partitionKey: { name: 'documentId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Enable auto scaling
    resultsTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });

    resultsTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10,
    });

    // IAM role for backend services
    const backendRole = new iam.Role(this, 'BackendRole102520251502', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    // Add permissions for S3
    documentBucket.grantReadWrite(backendRole);

    // Add permissions for DynamoDB
    resultsTable.grantReadWriteData(backendRole);

    // Add permissions for Bedrock
    backendRole.addToPolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'bedrock:InvokeModel',
        'bedrock:InvokeModelWithResponseStream',
      ],
      resources: [
        'arn:aws:bedrock:*::foundation-model/anthropic.claude-3-5-sonnet-20241022-v2:0',
        'arn:aws:bedrock:*:*:inference-profile/global.anthropic.claude-sonnet-4-20250514-v1:0',
      ],
    }));

    // Output values
    new cdk.CfnOutput(this, 'BucketName', {
      value: documentBucket.bucketName,
      exportName: 'IdpBucketName102520251502',
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: resultsTable.tableName,
      exportName: 'IdpTableName102520251502',
    });

    new cdk.CfnOutput(this, 'RoleArn', {
      value: backendRole.roleArn,
      exportName: 'IdpRoleArn102520251502',
    });
  }
}
