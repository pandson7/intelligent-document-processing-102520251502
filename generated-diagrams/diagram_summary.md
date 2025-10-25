# AWS Architecture Diagrams - Intelligent Document Processing Application

## Generated Diagrams

### 1. High-Level Architecture Diagram
**File:** `/home/pandson/echo-architect-artifacts/intelligent-document-processing-102520251502/generated-diagrams/high_level_architecture.png`

**Description:** Shows the overall system components and data flow from user interaction through the React frontend, Node.js backend, to AWS services including S3, DynamoDB, Lambda, and Bedrock.

**Key Components:**
- User interface layer
- React Frontend (local development)
- Node.js Backend with Express.js
- AWS S3 for document storage
- AWS Bedrock with Claude Sonnet 3.5 for AI processing
- DynamoDB for results storage
- Lambda function for pipeline orchestration

### 2. IDP Pipeline Flow Diagram
**File:** `/home/pandson/echo-architect-artifacts/intelligent-document-processing-102520251502/generated-diagrams/idp_pipeline_flow.png`

**Description:** Illustrates the sequential processing workflow showing the three-step IDP pipeline: OCR → Classification → Summarization.

**Processing Steps:**
1. **Document Upload:** User uploads JPEG/PNG/PDF files
2. **Storage:** Documents stored in S3, record initialized in DynamoDB
3. **OCR Processing:** Extract text and key-value pairs using Bedrock
4. **Classification:** Categorize documents into predefined types
5. **Summarization:** Generate concise content summaries
6. **Results Storage:** Final results stored in DynamoDB
7. **Display:** Results shown in frontend interface

### 3. AWS Services Integration Diagram
**File:** `/home/pandson/echo-architect-artifacts/intelligent-document-processing-102520251502/generated-diagrams/aws_services_integration.png`

**Description:** Detailed view of AWS services integration showing API endpoints, security roles, and service interactions.

**Architecture Layers:**
- **Client Layer:** User interface and React application
- **Backend Layer:** Express.js server with REST API endpoints
- **Storage Layer:** S3 bucket and DynamoDB table
- **Compute Layer:** Lambda function for processing
- **AI/ML Layer:** Bedrock with Claude Sonnet 3.5
- **Security Layer:** IAM roles and permissions

## Technical Implementation Details

### API Endpoints
- `POST /api/upload` - Document upload and processing initiation
- `GET /api/results/:documentId` - Retrieve processing results
- `GET /api/status/:documentId` - Check processing status

### DynamoDB Schema
```
Table: idp-results
- Partition Key: documentId (String)
- Attributes: fileName, uploadTimestamp, processingStatus, ocrResults, classification, summary, createdAt, updatedAt
```

### Bedrock Configuration
- **Model:** Claude Sonnet 3.5 (anthropic.claude-3-5-sonnet-20241022-v2:0)
- **Region:** us-east-1
- **Max Tokens:** 4000
- **Temperature:** 0.1

### Document Categories
- Dietary Supplement
- Stationery
- Kitchen Supplies
- Medicine
- Driver License
- Invoice
- W2
- Other

## Security & Performance
- IAM roles with least privilege access
- File type validation (JPEG, PNG, PDF)
- 10MB file size limit
- Error handling with retry logic
- CloudWatch monitoring and logging

## Generated Files Location
All diagrams are saved in: `/home/pandson/echo-architect-artifacts/intelligent-document-processing-102520251502/generated-diagrams/`

## Diagram Generation Completed
✅ High-Level Architecture Diagram
✅ IDP Pipeline Flow Diagram  
✅ AWS Services Integration Diagram
✅ Documentation Summary
