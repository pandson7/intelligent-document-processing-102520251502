const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { v4: uuidv4 } = require('uuid');
const mime = require('mime-types');

const app = express();
const port = 3001;

// AWS clients
const s3Client = new S3Client({ region: 'us-east-1' });
const dynamoClient = new DynamoDBClient({ region: 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const bedrockClient = new BedrockRuntimeClient({ region: 'us-east-1' });

// Configuration
const BUCKET_NAME = 'idp-documents-102520251502';
const TABLE_NAME = 'idp-results-102520251502';
const MODEL_ID = 'global.anthropic.claude-sonnet-4-20250514-v1:0';

// Middleware
app.use(cors());
app.use(express.json());

// Multer configuration for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and PDF are allowed.'));
    }
  },
});

// Helper function to invoke Bedrock
async function invokeBedrock(prompt, imageData = null) {
  try {
    let body;
    
    if (imageData) {
      // For image processing
      body = JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 4000,
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: imageData.mimeType,
                  data: imageData.base64
                }
              },
              {
                type: "text",
                text: prompt
              }
            ]
          }
        ]
      });
    } else {
      // For text-only processing
      body = JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 4000,
        temperature: 0.1,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      });
    }

    const command = new InvokeModelCommand({
      modelId: MODEL_ID,
      body: body,
      contentType: 'application/json',
    });

    const response = await bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    return responseBody.content[0].text;
  } catch (error) {
    console.error('Bedrock invocation error:', error);
    throw error;
  }
}

// Helper function to extract JSON from markdown
function extractJsonFromMarkdown(text) {
  try {
    // First try to parse as direct JSON
    return JSON.parse(text);
  } catch {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch {
        // If that fails, try without the code block
        const cleanText = text.replace(/```(?:json)?\s*|\s*```/g, '').trim();
        return JSON.parse(cleanText);
      }
    }
    
    // Last resort: try to find JSON-like content
    const jsonLikeMatch = text.match(/\{[\s\S]*\}/);
    if (jsonLikeMatch) {
      return JSON.parse(jsonLikeMatch[0]);
    }
    
    throw new Error('No valid JSON found in response');
  }
}

// OCR processing function
async function processOCR(documentId, s3Key, mimeType) {
  try {
    console.log(`Starting OCR for document ${documentId}`);
    
    // Get document from S3
    const getCommand = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: s3Key,
    });
    
    const s3Response = await s3Client.send(getCommand);
    const imageBuffer = await streamToBuffer(s3Response.Body);
    const base64Image = imageBuffer.toString('base64');
    
    const prompt = `Extract all text content from this document and return key-value pairs in JSON format. 
Focus on important information like names, dates, amounts, addresses, product details, etc.
Return only valid JSON without markdown formatting.
Example format: {"name": "John Doe", "date": "2024-01-01", "amount": "$100"}`;

    const ocrResult = await invokeBedrock(prompt, {
      base64: base64Image,
      mimeType: mimeType
    });
    
    console.log('Raw OCR result:', ocrResult);
    
    // Parse JSON from response
    const ocrData = extractJsonFromMarkdown(ocrResult);
    
    // Update DynamoDB with OCR results
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET ocrResults = :ocr, processingStatus = :status, updatedAt = :updated',
      ExpressionAttributeValues: {
        ':ocr': ocrData,
        ':status': 'ocr_complete',
        ':updated': Date.now(),
      },
    }));
    
    console.log(`OCR completed for document ${documentId}`);
    return ocrData;
  } catch (error) {
    console.error(`OCR failed for document ${documentId}:`, error);
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET processingStatus = :status, updatedAt = :updated',
      ExpressionAttributeValues: {
        ':status': 'ocr_failed',
        ':updated': Date.now(),
      },
    }));
    throw error;
  }
}

// Classification processing function
async function processClassification(documentId, ocrResults) {
  try {
    console.log(`Starting classification for document ${documentId}`);
    
    const categories = [
      'Dietary Supplement',
      'Stationery',
      'Kitchen Supplies',
      'Medicine',
      'Driver License',
      'Invoice',
      'W2',
      'Other'
    ];
    
    const prompt = `Classify this document into one of these categories:
${categories.map(cat => `- ${cat}`).join('\n')}

Based on the extracted content: ${JSON.stringify(ocrResults)}

Return only the category name, nothing else.`;

    const classificationResult = await invokeBedrock(prompt);
    const classification = classificationResult.trim();
    
    // Validate classification
    const validClassification = categories.includes(classification) ? classification : 'Other';
    
    // Update DynamoDB with classification
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET classification = :class, processingStatus = :status, updatedAt = :updated',
      ExpressionAttributeValues: {
        ':class': validClassification,
        ':status': 'classification_complete',
        ':updated': Date.now(),
      },
    }));
    
    console.log(`Classification completed for document ${documentId}: ${validClassification}`);
    return validClassification;
  } catch (error) {
    console.error(`Classification failed for document ${documentId}:`, error);
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET classification = :class, processingStatus = :status, updatedAt = :updated',
      ExpressionAttributeValues: {
        ':class': 'Other',
        ':status': 'classification_failed',
        ':updated': Date.now(),
      },
    }));
    return 'Other';
  }
}

// Summarization processing function
async function processSummarization(documentId, ocrResults) {
  try {
    console.log(`Starting summarization for document ${documentId}`);
    
    const prompt = `Generate a concise summary of this document content in 2-3 sentences.
Focus on the most important information.
Content: ${JSON.stringify(ocrResults)}`;

    const summaryResult = await invokeBedrock(prompt);
    const summary = summaryResult.trim();
    
    // Update DynamoDB with summary and mark as complete
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET summary = :summary, processingStatus = :status, updatedAt = :updated',
      ExpressionAttributeValues: {
        ':summary': summary,
        ':status': 'completed',
        ':updated': Date.now(),
      },
    }));
    
    console.log(`Summarization completed for document ${documentId}`);
    return summary;
  } catch (error) {
    console.error(`Summarization failed for document ${documentId}:`, error);
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET summary = :summary, processingStatus = :status, updatedAt = :updated',
      ExpressionAttributeValues: {
        ':summary': '',
        ':status': 'summarization_failed',
        ':updated': Date.now(),
      },
    }));
    return '';
  }
}

// Helper function to convert stream to buffer
async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// IDP Pipeline orchestrator
async function runIdpPipeline(documentId, s3Key, mimeType) {
  try {
    console.log(`Starting IDP pipeline for document ${documentId}`);
    
    // Step 1: OCR
    const ocrResults = await processOCR(documentId, s3Key, mimeType);
    
    // Step 2: Classification
    const classification = await processClassification(documentId, ocrResults);
    
    // Step 3: Summarization
    const summary = await processSummarization(documentId, ocrResults);
    
    console.log(`IDP pipeline completed for document ${documentId}`);
    return { ocrResults, classification, summary };
  } catch (error) {
    console.error(`IDP pipeline failed for document ${documentId}:`, error);
    await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
      UpdateExpression: 'SET processingStatus = :status, updatedAt = :updated',
      ExpressionAttributeValues: {
        ':status': 'failed',
        ':updated': Date.now(),
      },
    }));
    throw error;
  }
}

// Routes

// Upload endpoint
app.post('/api/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const documentId = uuidv4();
    const fileExtension = mime.extension(req.file.mimetype);
    const s3Key = `documents/${documentId}.${fileExtension}`;
    
    // Upload to S3
    const putCommand = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: s3Key,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    });
    
    await s3Client.send(putCommand);
    
    // Create initial DynamoDB record
    await docClient.send(new PutCommand({
      Item: {
        documentId,
        fileName: req.file.originalname,
        s3Key,
        mimeType: req.file.mimetype,
        uploadTimestamp: Date.now(),
        processingStatus: 'pending',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      TableName: TABLE_NAME,
    }));
    
    // Start IDP pipeline asynchronously
    setImmediate(() => {
      runIdpPipeline(documentId, s3Key, req.file.mimetype).catch(console.error);
    });
    
    res.json({
      documentId,
      status: 'uploaded',
      message: 'Document uploaded successfully. Processing started.',
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Get results endpoint
app.get('/api/results/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const response = await docClient.send(new GetCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
    }));
    
    if (!response.Item) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    res.json(response.Item);
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({ error: 'Failed to get results' });
  }
});

// Get status endpoint
app.get('/api/status/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const response = await docClient.send(new GetCommand({
      TableName: TABLE_NAME,
      Key: { documentId },
    }));
    
    if (!response.Item) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    res.json({
      documentId,
      status: response.Item.processingStatus,
      progress: getProgressFromStatus(response.Item.processingStatus),
    });
  } catch (error) {
    console.error('Get status error:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

// Helper function to calculate progress
function getProgressFromStatus(status) {
  const progressMap = {
    'pending': 0,
    'processing': 10,
    'ocr_complete': 33,
    'classification_complete': 66,
    'completed': 100,
    'failed': 0,
    'ocr_failed': 0,
    'classification_failed': 33,
    'summarization_failed': 66,
  };
  return progressMap[status] || 0;
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Start server
app.listen(port, () => {
  console.log(`IDP Backend server running on port ${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
});
