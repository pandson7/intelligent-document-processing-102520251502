# Technical Design Document

## Architecture Overview

The Intelligent Document Processing application follows a serverless architecture using AWS services with a React frontend and Node.js backend. The system processes documents through a sequential pipeline using AWS Bedrock with Claude Sonnet 3.5 for AI-powered tasks.

## System Components

### Frontend Layer
- **Technology**: React.js (no Tailwind, hosted locally)
- **Purpose**: Simple document upload interface and results display
- **Components**:
  - Upload component for file selection
  - Progress indicator for processing status
  - Results display component for OCR, classification, and summary

### Backend Layer
- **Technology**: Node.js runtime with Express.js
- **Purpose**: API endpoints for document processing and results retrieval
- **Components**:
  - Upload handler for S3 storage
  - IDP pipeline orchestrator
  - Results API endpoints

### Storage Layer
- **Document Storage**: Amazon S3 bucket for uploaded files
- **Results Storage**: Amazon DynamoDB for processing results and metadata
- **Schema Design**:
  ```
  DynamoDB Table: idp-results
  - Partition Key: documentId (String)
  - Attributes:
    - fileName (String)
    - uploadTimestamp (Number)
    - processingStatus (String) // pending, processing, completed, failed
    - ocrResults (Map) // JSON key-value pairs
    - classification (String) // document category
    - summary (String) // generated summary
    - createdAt (Number)
    - updatedAt (Number)
  ```

### AI Processing Layer
- **Service**: AWS Bedrock with Claude Sonnet 3.5
- **Tasks**:
  1. OCR: Extract text and key-value pairs from images/PDFs
  2. Classification: Categorize into predefined types
  3. Summarization: Generate content summaries

## Data Flow Architecture

```
User Upload → S3 Storage → Lambda Trigger → IDP Pipeline
                                              ↓
OCR (Bedrock) → Classification (Bedrock) → Summarization (Bedrock)
                                              ↓
                                        DynamoDB Storage
                                              ↓
                                        Frontend Display
```

## API Design

### REST Endpoints

#### POST /api/upload
- **Purpose**: Upload document and initiate processing
- **Request**: Multipart form data with file
- **Response**: `{ documentId, status, message }`

#### GET /api/results/:documentId
- **Purpose**: Retrieve processing results
- **Response**: 
```json
{
  "documentId": "string",
  "fileName": "string",
  "processingStatus": "string",
  "ocrResults": {},
  "classification": "string",
  "summary": "string",
  "timestamps": {}
}
```

#### GET /api/status/:documentId
- **Purpose**: Check processing status
- **Response**: `{ documentId, status, progress }`

## IDP Pipeline Design

### Sequential Processing Flow

1. **Document Upload**
   - Validate file type (JPEG, PNG, PDF)
   - Generate unique document ID
   - Store in S3 with metadata
   - Initialize DynamoDB record

2. **OCR Processing**
   - Retrieve document from S3
   - Send to Bedrock Claude Sonnet 3.5 with OCR prompt
   - Parse JSON response (handle markdown wrapping)
   - Store key-value pairs in DynamoDB

3. **Classification Processing**
   - Use OCR results as input
   - Send to Bedrock with classification prompt
   - Categories: Dietary Supplement, Stationery, Kitchen Supplies, Medicine, Driver License, Invoice, W2, Other
   - Store classification result in DynamoDB

4. **Summarization Processing**
   - Use OCR results as input
   - Send to Bedrock with summarization prompt
   - Generate concise summary
   - Store summary in DynamoDB
   - Update overall status to "completed"

## Bedrock Integration Design

### Model Configuration
- **Model**: Claude Sonnet 3.5 (anthropic.claude-3-5-sonnet-20241022-v2:0)
- **Region**: us-east-1
- **Max Tokens**: 4000
- **Temperature**: 0.1 for consistency

### Prompt Templates

#### OCR Prompt
```
Extract all text content from this document and return key-value pairs in JSON format. 
Focus on important information like names, dates, amounts, addresses, etc.
Return only valid JSON without markdown formatting.
```

#### Classification Prompt
```
Classify this document into one of these categories:
- Dietary Supplement
- Stationery  
- Kitchen Supplies
- Medicine
- Driver License
- Invoice
- W2
- Other

Based on the content: {ocrResults}
Return only the category name.
```

#### Summarization Prompt
```
Generate a concise summary of this document content in 2-3 sentences.
Focus on the most important information.
Content: {ocrResults}
```

## Infrastructure Design

### AWS CDK Stack Components

1. **S3 Bucket**
   - Bucket for document storage
   - Lifecycle policies for cleanup
   - CORS configuration for frontend access

2. **DynamoDB Table**
   - Single table design for results storage
   - On-demand billing mode
   - Point-in-time recovery enabled

3. **Lambda Functions**
   - Document processor function
   - API Gateway integration
   - Bedrock permissions

4. **IAM Roles**
   - Lambda execution role with Bedrock access
   - S3 read/write permissions
   - DynamoDB read/write permissions

## Security Considerations

- **Authentication**: None required (prototype)
- **File Validation**: Strict file type checking
- **Input Sanitization**: Validate all user inputs
- **Error Handling**: Comprehensive error logging
- **Resource Limits**: File size limits (10MB max)

## Error Handling Strategy

1. **Upload Errors**: Validate file types and sizes
2. **Processing Errors**: Retry logic with exponential backoff
3. **Bedrock Errors**: Fallback responses and error logging
4. **Storage Errors**: Retry mechanisms for DynamoDB operations
5. **Frontend Errors**: User-friendly error messages

## Performance Optimization

- **Concurrent Processing**: Parallel execution where possible
- **Caching**: Cache Bedrock responses for identical content
- **Resource Management**: Appropriate Lambda memory allocation
- **Database Optimization**: Efficient DynamoDB queries

## Testing Strategy

- **Unit Tests**: Individual component testing
- **Integration Tests**: End-to-end pipeline testing
- **Sample Data**: Use ~/ea_sample_docs/images for testing
- **Performance Tests**: Load testing with multiple documents

## Deployment Architecture

- **Local Development**: React dev server + Node.js backend
- **AWS Deployment**: CDK-based infrastructure deployment
- **Environment Variables**: Configuration management
- **Monitoring**: CloudWatch logs and metrics
