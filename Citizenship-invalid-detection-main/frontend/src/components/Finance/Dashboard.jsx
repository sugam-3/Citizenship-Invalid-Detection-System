import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaCheckCircle, FaTimesCircle, FaClock, FaChartBar, FaAngleRight, FaRegIdCard } from 'react-icons/fa';
import Navbar from '../Shared/Navbar';
import loanService from '../../services/loans';
import dashboardService from '../../services/dashboard';

const FinanceDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({});
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsData, verifiedLoans, reviewLoans] = await Promise.all([
        dashboardService.getStats(),
        loanService.getAll({ status: 'documents_verified' }),
        loanService.getAll({ status: 'under_review' })
      ]);
      setStats(statsData);
      
      const allPending = [
          ...(verifiedLoans.results || verifiedLoans),
          ...(reviewLoans.results || reviewLoans)
      ];
      setApplications(allPending);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCreditScoreDetails = (score) => {
    if (score >= 750) return { color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200', text: 'Excellent' };
    if (score >= 600) return { color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'Good' };
    return { color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', text: 'Fair' };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500 font-medium tracking-wide">Loading workspace...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
              Finance Approval Console
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Review and authorize pending loan applications
            </p>
          </div>
          <button 
            onClick={() => navigate('/finance/profile')}
            className="text-sm text-gray-600 hover:text-gray-900 font-medium flex items-center gap-2 border border-gray-300 bg-white px-4 py-2 rounded shadow-sm hover:bg-gray-50 transition-colors"
          >
            <FaRegIdCard className="text-gray-400" />
            My Profile
          </button>
        </div>

        {/* Minimalist Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white border border-gray-200 rounded p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <FaClock className="text-gray-400" />
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pending Approval</h3>
            </div>
            <p className="text-3xl font-light text-gray-900">{applications.length}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <FaCheckCircle className="text-gray-400" />
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Approved Today</h3>
            </div>
            <p className="text-3xl font-light text-gray-900">{stats.approved_today || 0}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <FaTimesCircle className="text-gray-400" />
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Rejected</h3>
            </div>
            <p className="text-3xl font-light text-gray-900">{stats.rejected_count || 0}</p>
          </div>

          <div className="bg-white border border-gray-200 rounded p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <FaChartBar className="text-gray-400" />
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Volume</h3>
            </div>
            <p className="text-3xl font-light text-gray-900">{stats.total_applications || 0}</p>
          </div>
        </div>

        {/* Main Work Area */}
        <div className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
            <h2 className="text-base font-semibold text-gray-900">
              Action Required Queue
            </h2>
            <span className="text-xs font-medium bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full">
              {applications.length} Pending
            </span>
          </div>
          
          {applications.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-gray-400 text-sm">The queue is currently empty.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {applications.map((loan) => {
                const scoreInfo = getCreditScoreDetails(loan.credit_score || 0);
                const emiRatio = ((loan.monthly_emi / loan.monthly_income) * 100).toFixed(1);
                
                return (
                  <div key={loan.id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      
                      {/* Column 1: Applicant Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="text-sm font-semibold text-gray-900 uppercase">
                            {loan.application_number}
                          </h3>
                          <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded border ${
                            loan.fraud_risk_level === 'high' ? 'bg-red-50 text-red-700 border-red-200' :
                            loan.fraud_risk_level === 'medium' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                            'bg-green-50 text-green-700 border-green-200'
                          }`}>
                            Risk: {loan.fraud_risk_level || 'N/A'}
                          </span>
                        </div>
                        <p className="text-sm text-gray-900 font-medium">{loan.customer_name}</p>
                        <p className="text-xs text-gray-500 mt-1">{loan.vehicle_name}</p>
                      </div>

                      {/* Column 2: Financials */}
                      <div className="flex-1 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">Loan Amount</p>
                          <p className="font-medium text-gray-900">NPR {loan.loan_amount?.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">Monthly EMI</p>
                          <p className="font-medium text-gray-900">NPR {loan.monthly_emi?.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">Monthly Income</p>
                          <p className="font-medium text-gray-900">NPR {loan.monthly_income?.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-0.5">EMI/Income</p>
                          <p className={`font-medium ${emiRatio > 50 ? 'text-red-600' : 'text-gray-900'}`}>
                            {emiRatio}%
                          </p>
                        </div>
                      </div>

                      {/* Column 3: AI Score & Action */}
                      <div className="flex items-center justify-between md:flex-col md:items-end md:justify-center gap-4 border-t md:border-t-0 md:border-l border-gray-200 pt-4 md:pt-0 md:pl-6">
                        {loan.credit_score && (
                          <div className={`text-right px-3 py-1.5 rounded border ${scoreInfo.bg} ${scoreInfo.border}`}>
                            <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-0.5">AI Score</p>
                            <div className="flex items-baseline gap-1.5 justify-end">
                              <span className={`text-lg font-bold ${scoreInfo.color}`}>{loan.credit_score}</span>
                            </div>
                          </div>
                        )}
                        <Link
                          to={`/finance/approve/${loan.id}`}
                          className="bg-gray-900 text-white text-sm font-medium px-5 py-2 rounded hover:bg-gray-800 transition-colors inline-flex items-center gap-2"
                        >
                          Review <FaAngleRight className="text-gray-400" />
                        </Link>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FinanceDashboard;