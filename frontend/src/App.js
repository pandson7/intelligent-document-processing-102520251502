import React, { useState } from 'react';
import './App.css';

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [documentId, setDocumentId] = useState(null);
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      if (allowedTypes.includes(file.type)) {
        setSelectedFile(file);
        setError(null);
      } else {
        setError('Invalid file type. Please select JPEG, PNG, or PDF files only.');
        setSelectedFile(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file first.');
      return;
    }

    setUploading(true);
    setError(null);
    setResults(null);
    setStatus(null);

    try {
      const formData = new FormData();
      formData.append('document', selectedFile);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      setDocumentId(data.documentId);
      
      // Start polling for status
      pollStatus(data.documentId);
    } catch (err) {
      setError('Upload failed. Please try again.');
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
    }
  };

  const pollStatus = async (docId) => {
    try {
      const response = await fetch(`/api/status/${docId}`);
      if (!response.ok) {
        throw new Error('Failed to get status');
      }

      const statusData = await response.json();
      setStatus(statusData);

      if (statusData.status === 'completed') {
        // Get final results
        const resultsResponse = await fetch(`/api/results/${docId}`);
        if (resultsResponse.ok) {
          const resultsData = await resultsResponse.json();
          setResults(resultsData);
        }
      } else if (statusData.status === 'failed') {
        setError('Document processing failed. Please try again.');
      } else {
        // Continue polling
        setTimeout(() => pollStatus(docId), 2000);
      }
    } catch (err) {
      console.error('Status polling error:', err);
      setTimeout(() => pollStatus(docId), 5000); // Retry after 5 seconds
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setDocumentId(null);
    setResults(null);
    setStatus(null);
    setError(null);
    setUploading(false);
    document.getElementById('fileInput').value = '';
  };

  const formatJson = (obj) => {
    if (!obj) return 'No data';
    return JSON.stringify(obj, null, 2);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Intelligent Document Processing</h1>
        <p>Upload documents for automatic OCR, classification, and summarization</p>
      </header>

      <main className="App-main">
        <div className="upload-section">
          <h2>Upload Document</h2>
          <div className="file-input-container">
            <input
              id="fileInput"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileSelect}
              disabled={uploading || (status && status.status !== 'completed' && status.status !== 'failed')}
            />
            {selectedFile && (
              <div className="file-info">
                <p><strong>Selected:</strong> {selectedFile.name}</p>
                <p><strong>Size:</strong> {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <p><strong>Type:</strong> {selectedFile.type}</p>
              </div>
            )}
          </div>

          <div className="button-container">
            <button
              onClick={handleUpload}
              disabled={!selectedFile || uploading || (status && status.status !== 'completed' && status.status !== 'failed')}
              className="upload-btn"
            >
              {uploading ? 'Uploading...' : 'Upload & Process'}
            </button>
            
            {(results || error) && (
              <button onClick={resetForm} className="reset-btn">
                Upload Another Document
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="error-message">
            <h3>Error</h3>
            <p>{error}</p>
          </div>
        )}

        {status && !results && !error && (
          <div className="status-section">
            <h2>Processing Status</h2>
            <div className="progress-container">
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${status.progress}%` }}
                ></div>
              </div>
              <p className="status-text">
                Status: {status.status.replace(/_/g, ' ').toUpperCase()} ({status.progress}%)
              </p>
            </div>
            <div className="processing-steps">
              <div className={`step ${status.progress >= 33 ? 'completed' : 'pending'}`}>
                1. OCR Processing
              </div>
              <div className={`step ${status.progress >= 66 ? 'completed' : 'pending'}`}>
                2. Document Classification
              </div>
              <div className={`step ${status.progress >= 100 ? 'completed' : 'pending'}`}>
                3. Document Summarization
              </div>
            </div>
          </div>
        )}

        {results && (
          <div className="results-section">
            <h2>Processing Results</h2>
            
            <div className="result-card">
              <h3>Document Information</h3>
              <p><strong>File Name:</strong> {results.fileName}</p>
              <p><strong>Upload Time:</strong> {new Date(results.uploadTimestamp).toLocaleString()}</p>
              <p><strong>Processing Status:</strong> {results.processingStatus}</p>
            </div>

            <div className="result-card">
              <h3>OCR Results (Key-Value Pairs)</h3>
              <pre className="json-display">{formatJson(results.ocrResults)}</pre>
            </div>

            <div className="result-card">
              <h3>Document Classification</h3>
              <p className="classification-result">{results.classification || 'Not classified'}</p>
            </div>

            <div className="result-card">
              <h3>Document Summary</h3>
              <p className="summary-result">{results.summary || 'No summary available'}</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
