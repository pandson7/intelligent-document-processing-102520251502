# Intelligent Document Processing Application

A comprehensive AWS-based solution for intelligent document processing using OCR, text extraction, and AI-powered analysis.

## 🚀 Project Overview

This application provides end-to-end document processing capabilities including:
- Document upload and storage
- OCR text extraction using Amazon Textract
- AI-powered content analysis with Amazon Bedrock
- Real-time processing status tracking
- Comprehensive cost optimization

## 📋 Features

- **Multi-format Support**: Process images (PNG, JPG, JPEG) and PDFs
- **OCR Processing**: Extract text using Amazon Textract
- **AI Analysis**: Generate insights using Amazon Bedrock Claude models
- **Real-time Updates**: WebSocket-based status notifications
- **Cost Optimized**: $0.036 per document processing
- **Scalable Architecture**: Serverless AWS infrastructure

## 🏗️ Architecture

The application uses a modern serverless architecture:

- **Frontend**: React application with real-time updates
- **Backend**: Node.js Express API with WebSocket support
- **Storage**: Amazon S3 for document storage
- **Processing**: AWS Lambda functions for document processing
- **OCR**: Amazon Textract for text extraction
- **AI**: Amazon Bedrock for content analysis
- **Infrastructure**: AWS CDK for deployment

## 📊 Cost Analysis

- **Base Cost**: $0.036 per document
- **Textract**: $0.0015 per page
- **Bedrock**: $0.003 per 1K tokens
- **S3 Storage**: $0.023 per GB/month
- **Lambda**: $0.0000002 per request

See [pricing/pricing_analysis.md](pricing/pricing_analysis.md) for detailed cost breakdown.

## 🎯 Quick Start

### Prerequisites

- AWS CLI configured with appropriate permissions
- Node.js 18+ installed
- AWS CDK CLI installed

### Deployment

1. **Clone and Install**
   ```bash
   git clone <repository-url>
   cd intelligent-document-processing
   npm install
   ```

2. **Deploy Infrastructure**
   ```bash
   npx cdk deploy
   ```

3. **Start Application**
   ```bash
   ./start-app.sh
   ```

4. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001

### Testing

Run end-to-end tests:
```bash
./test-e2e.sh
```

## 📁 Project Structure

```
├── lib/                    # CDK infrastructure code
├── src/                    # Lambda function source code
├── frontend/               # React application
├── specs/                  # Requirements and design docs
├── generated-diagrams/     # Architecture diagrams
├── pricing/               # Cost analysis reports
├── tasks/                 # Implementation documentation
├── start-app.sh           # Application startup script
├── test-e2e.sh           # End-to-end testing script
└── README.md             # This file
```

## 📖 Documentation

- [Requirements](specs/requirements.md) - Detailed functional requirements
- [Design](specs/design.md) - Technical architecture design
- [Tasks](specs/tasks.md) - Implementation breakdown
- [Deployment Summary](DEPLOYMENT_SUMMARY.md) - Deployment details
- [Jira Stories](jira_stories_summary.md) - Project management documentation

## 🎨 Architecture Diagrams

The `generated-diagrams/` folder contains:
- High-level system architecture
- Document processing pipeline flow
- AWS services integration diagram

## 🔧 Configuration

Key configuration files:
- `cdk.json` - CDK configuration
- `package.json` - Dependencies and scripts
- `tsconfig.json` - TypeScript configuration

## 🧪 Testing

The application includes comprehensive testing:
- Unit tests for Lambda functions
- Integration tests for API endpoints
- End-to-end workflow testing
- Performance and cost validation

## 📈 Monitoring

Monitor application performance through:
- CloudWatch logs and metrics
- X-Ray tracing for distributed requests
- Custom metrics for processing times
- Cost tracking and optimization alerts

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For issues and questions:
1. Check the documentation in the `specs/` folder
2. Review the deployment summary
3. Check CloudWatch logs for runtime issues
4. Refer to the cost analysis for optimization tips

## 🎯 Status

- ✅ **Development**: Complete
- ✅ **Testing**: Passed all E2E tests
- ✅ **Deployment**: Successfully deployed to AWS
- ✅ **Documentation**: Comprehensive documentation provided
- ✅ **Cost Analysis**: Optimized for $0.036/document

**Application is fully operational and ready for production use.**
