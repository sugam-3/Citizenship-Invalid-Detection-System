import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaCheck, FaTimes, FaRobot, FaFingerprint, FaFileAlt, FaChartLine } from 'react-icons/fa';
import toast from 'react-hot-toast';
import Navbar from '../Shared/Navbar';
import loanService from '../../services/loans';
import getErrorMessage from '../../utils/errorHelper';

const LoanApproval = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [aiScore, setAiScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null); 

  useEffect(() => {
    loadApplication();
  }, [id]);

  const loadApplication = async () => {
    try {
      const data = await loanService.getById(id);
      setApplication(data);

      if (!data.credit_score) {
        const scoreData = await loanService.getAIScore(id);
        setAiScore(scoreData);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
      navigate('/finance/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setProcessing(true);
    try {
      await loanService.approve(id);
      toast.success('Loan approved successfully!');
      navigate('/finance/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    setProcessing(true);
    try {
      await loanService.reject(id, rejectionReason);
      toast.success('Loan request denied.');
      navigate('/finance/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setProcessing(false);
      setShowRejectModal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500 font-medium tracking-wide">Loading application details...</div>
      </div>
    );
  }

  if (!application) return null;

  const creditScore = application.credit_score || aiScore?.credit_score || 0;
  const riskLevel = application.fraud_risk_level || aiScore?.risk_level || 'medium';

  const getScoreColor = (score) => {
    if (score >= 750) return 'text-green-700 bg-green-50 border-green-200';
    if (score >= 600) return 'text-yellow-700 bg-yellow-50 border-yellow-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* Header Ribbon */}
        <div className="flex flex-col md:flex-row md:items-center justify-between bg-white border border-gray-200 rounded p-6 mb-6 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">Loan Verification</h1>
              <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold rounded uppercase tracking-wide">
                Under Review
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">Application ID: <span className="font-mono text-gray-900">{application.application_number}</span></p>
          </div>
          
          <div className="mt-4 md:mt-0 flex gap-3">
            <button
              onClick={() => navigate('/finance/dashboard')}
              className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded hover:bg-gray-50 transition-colors"
            >
              Back to Queue
            </button>
            <button
              onClick={() => setShowRejectModal(true)}
              disabled={processing}
              className="px-4 py-2 bg-white border border-red-300 text-red-700 hover:bg-red-50 text-sm font-medium rounded transition-colors flex items-center gap-2"
            >
              <FaTimes /> Deny
            </button>
            <button
              onClick={handleApprove}
              disabled={processing}
              className="px-5 py-2 bg-gray-900 text-white hover:bg-gray-800 text-sm font-medium rounded transition-colors flex items-center gap-2"
            >
              <FaCheck /> Authorize Loan
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Info Area */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Applicant Profile */}
            <div className="bg-white border border-gray-200 rounded shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                <h2 className="text-sm font-bold text-gray-800 uppercase tracking-widest flex items-center gap-2">
                  <FaFingerprint className="text-gray-400" /> Applicant Profile
                </h2>
              </div>
              <div className="p-6 grid grid-cols-2 gap-y-6 gap-x-8 text-sm">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Full Name</p>
                  <p className="font-medium text-gray-900">{application.customer_name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Monthly Income</p>
                  <p className="font-medium text-gray-900">NPR {application.monthly_income?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Employment</p>
                  <p className="font-medium text-gray-900">{application.employment_type}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Employer Name</p>
                  <p className="font-medium text-gray-900">{application.employer_name || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Financial Details */}
            <div className="bg-white border border-gray-200 rounded shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                <h2 className="text-sm font-bold text-gray-800 uppercase tracking-widest flex items-center gap-2">
                  <FaChartLine className="text-gray-400" /> Financial Details
                </h2>
                {(() => {
                  const ratio = ((application.monthly_emi / application.monthly_income) * 100);
                  return (
                    <span className={`text-xs font-bold border px-2 py-0.5 rounded ${ratio > 50 ? 'bg-red-50 text-red-700 border-red-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                      EMI Ratio: {ratio.toFixed(1)}%
                    </span>
                  );
                })()}
              </div>
              <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-y-6 gap-x-8 text-sm">
                <div className="col-span-2 md:col-span-3">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Subject Vehicle</p>
                  <p className="font-medium text-gray-900">{application.vehicle_name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Loan Amount</p>
                  <p className="font-medium text-gray-900">NPR {application.loan_amount?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Down Payment</p>
                  <p className="font-medium text-gray-900">NPR {application.down_payment?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Interest Rate</p>
                  <p className="font-medium text-gray-900">{application.interest_rate}% p.a.</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Tenure</p>
                  <p className="font-medium text-gray-900">{application.tenure_months} months</p>
                </div>
                <div className="col-span-2 md:col-span-2 bg-gray-50 border border-gray-200 rounded p-3 text-right">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Calculated Monthly EMI</p>
                  <p className="font-bold text-xl text-gray-900">NPR {application.monthly_emi?.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Document Verification */}
            <div className="bg-white border border-gray-200 rounded shadow-sm">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                <h2 className="text-sm font-bold text-gray-800 uppercase tracking-widest flex items-center gap-2">
                  <FaFileAlt className="text-gray-400" /> Source Documents
                </h2>
              </div>
              <div className="p-0">
                {!application.documents || application.documents.length === 0 ? (
                  <p className="p-6 text-gray-500 text-sm text-center">No documents available.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {application.documents.map((doc) => {
                      const labelMap = {
                        citizenship: 'Citizenship Front',
                        license: 'Driving License',
                        bank_statement: 'Bank Statement',
                        salary_slip: 'Salary Slip',
                      };
                      return (
                        <li key={doc.id} className="flex items-center justify-between p-4 hover:bg-gray-50">
                          <div>
                            <p className="font-medium text-gray-900 text-sm">
                              {labelMap[doc.document_type] || doc.document_type}
                            </p>
                            <p className="text-[11px] text-gray-500 uppercase tracking-wider mt-0.5">
                              {new Date(doc.uploaded_at).toLocaleString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                              doc.status === 'verified' ? 'bg-green-50 text-green-700 border-green-200' :
                              doc.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                              'bg-yellow-50 text-yellow-700 border-yellow-200'
                            }`}>
                              {doc.status}
                            </span>
                            {doc.file && (
                              <button
                                onClick={() => setPreviewDoc(doc.file)}
                                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                              >
                                View
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

          </div>

          {/* Sidebar - AI Analysis */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
               <div className="px-5 py-4 border-b border-gray-200 bg-gray-900 flex items-center gap-2">
                <FaRobot className="text-blue-400" />
                <h2 className="text-sm font-bold text-white uppercase tracking-widest">
                  AI Risk Engine
                </h2>
              </div>
              
              <div className="p-5 border-b border-gray-100">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Confidence Score</p>
                <div className={`p-4 rounded border text-center ${getScoreColor(creditScore)}`}>
                  <p className="text-4xl font-light">{creditScore}</p>
                </div>
              </div>

              <div className="p-5 border-b border-gray-100">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Fraud Risk Assessment</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-900 capitalize">{riskLevel} Risk</span>
                  <div className={`h-2.5 w-24 rounded-full bg-gray-200 overflow-hidden`}>
                    <div className={`h-full rounded-full ${
                      riskLevel === 'high' ? 'bg-red-500 w-[95%]' : 
                      riskLevel === 'medium' ? 'bg-yellow-500 w-[50%]' : 'bg-green-500 w-[15%]'
                    }`}></div>
                  </div>
                </div>
              </div>

              {application.ai_recommendation && (
                <div className="p-5 bg-gray-50">
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">System Rationale</p>
                  <p className="text-sm text-gray-700 font-mono text-xs leading-relaxed">
                    {application.ai_recommendation}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded p-6 max-w-md w-full shadow-2xl">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Deny Application</h3>
              <p className="text-sm text-gray-500 mb-4">
                Please provide a formal reason for rejecting application {application.application_number}.
              </p>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows="4"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 mb-4"
                placeholder="Enter justification..."
              />
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={processing}
                  className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded hover:bg-red-700 transition-colors"
                >
                  Confirm Denial
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Document Preview Modal */}
        {previewDoc && (
          <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Document Viewer</h3>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="text-gray-500 hover:text-gray-900 text-sm font-medium transition-colors"
                >
                  Close Viewer
                </button>
              </div>
              <div className="flex-1 overflow-auto bg-gray-100 p-6 flex items-center justify-center">
                <img
                  src={previewDoc}
                  alt="Document Preview"
                  className="max-w-full max-h-[70vh] object-contain border border-gray-300 shadow-sm"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.parentElement.innerHTML = '<div class="text-center p-8"><p class="text-gray-500 mb-4">Format not supported in viewer.</p><a href="' + previewDoc + '" target="_blank" class="text-blue-600 hover:underline text-sm font-medium">Open Externally &rarr;</a></div>';
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoanApproval;