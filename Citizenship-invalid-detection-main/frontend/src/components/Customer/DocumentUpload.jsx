import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaFileUpload, FaCheckCircle, FaTimesCircle, FaClock, FaCloudUploadAlt, FaTrash } from 'react-icons/fa';
import toast from 'react-hot-toast';
import Navbar from '../Shared/Navbar';
import loanService from '../../services/loans';
import { DOCUMENT_TYPES } from '../../utils/constants';
import getErrorMessage from '../../utils/errorHelper';

const DocumentUpload = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [verificationResults, setVerificationResults] = useState({});
  const [viewerDoc, setViewerDoc] = useState(null);

  const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

  const getFileUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${API_BASE_URL}${url}`;
  };

  useEffect(() => {
    loadApplication();
  }, [id]);

  const loadApplication = async () => {
    try {
      const data = await loanService.getById(id);
      setApplication(data);
      setDocuments(data.documents || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
      navigate('/customer/dashboard');
    }
  };

  const handleFileUpload = async (documentType, file) => {
    if (!file) return;

    if (file.size > 5242880) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setUploading(prev => ({ ...prev, [documentType]: true }));
    try {
      const response = await loanService.uploadDocument(id, {
        document_type: documentType,
        file: file,
      });

      if (documentType === 'citizenship' && response.confidence !== undefined) {
        const confidence = response.confidence;
        const displayConfidence = ` (${(confidence * 100).toFixed(1)}%)`;
        setVerificationResults(prev => ({
          ...prev,
          [documentType]: { status: 'genuine', message: `Verified as Genuine${displayConfidence} ✓` }
        }));
      }

      toast.success(`${DOCUMENT_TYPES.find(t => t.value === documentType)?.label} uploaded successfully`);

      // GET UPDATED DATA
      const updatedApp = await loanService.getById(id);
      setApplication(updatedApp);
      setDocuments(updatedApp.documents || []);

      // Document has been uploaded and state is saved
    } catch (error) {
      const errMsg = getErrorMessage(error);
      if (errMsg && (errMsg.includes('FRAUD') || errMsg.includes('Invalid Document'))) {
        const confidence = error.response?.data?.confidence;
        const displayConfidence = confidence !== undefined ? ` (${((1 - confidence) * 100).toFixed(1)}%)` : '';

        setVerificationResults(prev => ({
          ...prev,
          [documentType]: { status: 'fraud', message: `Invalid Document${displayConfidence} ⚠️` }
        }));
      }
      toast.error(errMsg || 'An error occurred during upload');
    } finally {
      setUploading(prev => ({ ...prev, [documentType]: false }));
    }
  };

  const handleSubmitLoan = async () => {
    setSubmitting(true);
    try {
      await loanService.submitLoan(id);
      toast.success('Loan application submitted successfully!');
      navigate('/customer/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDocument = async (documentId, documentLabel) => {
    if (!window.confirm(`Are you sure you want to delete ${documentLabel}?`)) {
      return;
    }

    try {
      await loanService.deleteDocument(documentId);
      toast.success('Document deleted successfully');
      setVerificationResults(prev => {
        const newRes = { ...prev };
        delete newRes[documentLabel.toLowerCase().includes('citizenship') ? 'citizenship' : ''];
        return newRes;
      });
      loadApplication();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const getDocumentStatus = (documentType) => {
    return documents.find(d => d.document_type === documentType);
  };

  const isDocumentUploaded = (documentType) => {
    return documents.some(d => d.document_type === documentType);
  };

  const allMandatoryDocsUploaded = () => {
    const mandatoryTypes = DOCUMENT_TYPES.filter(t => t.mandatory).map(t => t.value);
    const uploadedTypes = documents.map(d => d.document_type);

    // Also check if any of them are currently marked as "fraud" locally
    const hasFraud = Object.values(verificationResults).some(r => r.status === 'fraud');
    if (hasFraud) return false;

    return mandatoryTypes.every(type => uploadedTypes.includes(type));
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
        return <FaCheckCircle className="text-green-500 text-2xl" />;
      case 'rejected':
        return <FaTimesCircle className="text-red-500 text-2xl" />;
      default:
        return <FaClock className="text-yellow-500 text-2xl" />;
    }
  };

  if (!application) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  const mandatoryDocs = DOCUMENT_TYPES.filter(t => t.mandatory);

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Upload Required Documents</h1>
          <p className="text-gray-600 mt-2">
            Application Number: <span className="font-semibold">{application.application_number}</span>
            <span className={`ml-4 px-3 py-1 rounded-full text-sm font-medium ${application.status === 'draft' ? 'bg-gray-100 text-gray-800' :
              application.status === 'submitted' ? 'bg-blue-100 text-blue-800' :
                'bg-green-100 text-green-800'
              }`}>
              {application.status.toUpperCase()}
            </span>
          </p>
        </div>

        {/* Mandatory Documents */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Required Documents <span className="text-red-600">*</span>
          </h2>
          <div className="grid grid-cols-1 max-w-3xl mx-auto gap-8">
            {mandatoryDocs.map((docType) => {
              const uploadedDoc = getDocumentStatus(docType.value);
              const isUploaded = isDocumentUploaded(docType.value);
              const isUploading = uploading[docType.value];

              return (
                <div
                  key={docType.value}
                  className={`bg-white rounded-lg shadow-md p-6 border-2 transition-all relative ${isUploaded ? 'border-green-500' : 'border-gray-200 hover:border-blue-400'
                    }`}
                >
                  {isUploaded && (
                    <button
                      onClick={() => handleDeleteDocument(uploadedDoc.id, docType.label)}
                      className="absolute top-3 right-3 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition-colors shadow-md z-10"
                      title="Delete document"
                    >
                      <FaTrash className="text-sm" />
                    </button>
                  )}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg text-gray-800">{docType.label}</h3>
                      <p className="text-sm text-red-600 font-medium">Required</p>
                    </div>
                    {uploadedDoc && getStatusIcon(uploadedDoc.status)}
                  </div>

                  {isUploaded ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium mb-1 w-max ${uploadedDoc.status === 'verified' ? 'bg-green-100 text-green-800' :
                            uploadedDoc.status === 'rejected' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                            {uploadedDoc.status.toUpperCase()}
                          </span>
                          <span className="text-sm text-gray-500">
                            Uploaded on {new Date(uploadedDoc.uploaded_at).toLocaleDateString()}
                          </span>
                        </div>
                        {uploadedDoc.verification_notes && (
                          <p className="text-xs text-red-500 italic max-w-[50%] text-right">
                            {uploadedDoc.verification_notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 relative group">
                        <div
                          className="rounded-xl border border-gray-200 bg-gray-50 relative transition-all duration-300 cursor-pointer shadow-sm overflow-hidden"
                          style={{ height: '480px' }}
                          onClick={() => {
                            const url = getFileUrl(uploadedDoc.file);
                            if (url) {
                              setViewerDoc(url);
                            } else {
                              toast.error("File URL not found. Try refreshing.");
                            }
                          }}
                        >
                          {/* Professional Label */}
                          <div className="absolute top-3 left-3 bg-white/95 px-3 py-1.5 rounded-lg text-[11px] font-bold text-gray-600 shadow-sm z-10 flex items-center border border-gray-100 uppercase tracking-wider">
                            <FaFileAlt className="mr-2 text-primary-500" />
                            Uploaded Proof
                          </div>

                          {uploadedDoc.file && (uploadedDoc.file.toLowerCase().match(/\.(jpeg|jpg|png|gif|webp)$/i) != null || !uploadedDoc.file.toLowerCase().endsWith('.pdf')) ? (
                            <img
                              src={getFileUrl(uploadedDoc.file)}
                              alt="Document Preview"
                              className="w-full h-full object-contain block group-hover:scale-[1.01] transition-transform duration-500"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center p-6 text-center h-full">
                              <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100 mb-4">
                                <FaFileAlt size={28} className="text-gray-400" />
                              </div>
                              <span className="font-semibold text-gray-700">Document Uploaded</span>
                              <p className="text-xs text-gray-500 mt-2">Click below to view the full file</p>
                            </div>
                          )}
                        </div>

                        {/* Professional View Button Overlay */}
                        <div 
                          className="absolute bottom-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0"
                          onClick={(e) => {
                             e.stopPropagation();
                             const url = getFileUrl(uploadedDoc.file);
                             if (url) setViewerDoc(url);
                          }}
                        >
                          <button className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-full shadow-2xl flex items-center text-sm font-bold uppercase tracking-widest">
                            <FaFileUpload className="mr-2" /> View Full Document
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="cursor-pointer">
                        <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${isUploading ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                          }`}>
                          <FaCloudUploadAlt className="text-4xl text-gray-400 mx-auto mb-2" />
                          <p className="text-sm font-medium text-gray-700">
                            {isUploading ? 'Uploading...' : 'Click to upload'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">PDF, JPG, PNG (Max 5MB)</p>
                        </div>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => handleFileUpload(docType.value, e.target.files[0])}
                          disabled={isUploading}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {verificationResults[docType.value] && (
                    <div className={`mt-4 p-3 rounded-xl text-sm font-semibold flex items-center shadow-sm ${verificationResults[docType.value].status === 'genuine'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800 animate-pulse'
                      }`}>
                      {verificationResults[docType.value].message}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>



        {/* Action Buttons */}
        <div className="flex justify-between items-center bg-white rounded-lg shadow-md p-6">
          <button
            onClick={() => navigate('/customer/dashboard')}
            className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium"
          >
            Back to Dashboard
          </button>

          {application.status === 'draft' && (
            <button
              onClick={handleSubmitLoan}
              disabled={submitting || !allMandatoryDocsUploaded()}
              className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center"
            >
              {submitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting...
                </>
              ) : (
                <>
                  <FaCheckCircle className="mr-2" />
                  Submit Loan Application
                </>
              )}
            </button>
          )}

          {!allMandatoryDocsUploaded() && documents.length === 0 && application.status === 'draft' && (
            <div className="text-orange-600 font-medium flex items-center">
              <FaClock className="mr-2" />
              Upload all required documents to submit
            </div>
          )}
          {!allMandatoryDocsUploaded() && documents.length > 0 && application.status === 'draft' && (
            <div className="text-red-500 font-medium flex items-center ml-4">
              <FaTimesCircle className="mr-2" />
              Cannot submit with invalid or fake documents
            </div>
          )}

          {application.status === 'submitted' && (
            <div className="text-green-600 font-medium flex items-center">
              <FaCheckCircle className="mr-2" />
              Application submitted successfully!
            </div>
          )}
        </div>
      </div>

      {/* Full-screen Document Viewer Modal - Moved to root level with highest z-index */}
      {viewerDoc && (
        <div 
          className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center backdrop-blur-md"
          onClick={() => setViewerDoc(null)}
        >
          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center bg-white/5 border-b border-white/10">
            <div className="flex items-center text-white ml-2">
              <FaFileAlt className="mr-3 text-primary-400" />
              <span className="font-semibold tracking-wide uppercase text-sm">Previewing citizenship</span>
            </div>
            <button 
              className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2 rounded-lg transition-all text-xs tracking-widest shadow-lg"
              onClick={(e) => { e.stopPropagation(); setViewerDoc(null); }}
            >
              EXIT VIEWER
            </button>
          </div>
          
          <div 
            className="w-full h-full flex items-center justify-center p-8 pt-24"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={viewerDoc} 
              alt="Full Size Document" 
              className="max-w-full max-h-full object-contain shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/20 select-none bg-white/5"
              style={{ display: 'block' }}
            />
          </div>
          
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50 text-[10px] uppercase tracking-[0.2em]">
            Click outside to close
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentUpload;
