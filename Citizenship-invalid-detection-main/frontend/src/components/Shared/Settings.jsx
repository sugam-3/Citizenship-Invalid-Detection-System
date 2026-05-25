import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUser, FaLock, FaBell, FaArrowLeft, FaShieldAlt, FaCheckCircle } from 'react-icons/fa';
import authService from '../../services/auth';
import toast from 'react-hot-toast';
import Navbar from './Navbar';

const Settings = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(authService.getCurrentUser());
  const [activeTab, setActiveTab] = useState('account');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    notifications: true,
  });

  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        password: '',
        notifications: user.notifications !== undefined ? user.notifications : true,
      });
    }
  }, [user]);

  const getDashboardLink = () => {
    const routes = {
      customer: '/customer/dashboard',
      sales_rep: '/sales/dashboard',
      finance_manager: '/finance/dashboard',
      admin: '/admin/dashboard',
    };
    return routes[user?.user_type] || '/';
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const dataToUpdate = { ...formData };
      if (!dataToUpdate.password) delete dataToUpdate.password;
      
      const updatedUser = await authService.updateProfile(dataToUpdate);
      setUser(updatedUser);
      toast.success('Settings updated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update settings.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <div className="max-w-5xl mx-auto p-6 lg:p-12 animate-fadeIn">
        <button
          onClick={() => navigate(getDashboardLink())}
          className="flex items-center gap-2 mb-8 text-slate-500 hover:text-indigo-600 transition-all font-bold text-sm"
        >
          <FaArrowLeft />
          Back to Dashboard
        </button>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <div className="w-full lg:w-64 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm p-4 border border-slate-200">
                <h2 className="text-lg font-bold text-slate-900 mb-4 px-2">Settings</h2>
                <ul className="space-y-1">
                  {[
                    { id: 'account', label: 'Account', icon: <FaUser /> },
                    { id: 'security', label: 'Security', icon: <FaLock /> },
                    { id: 'notifications', label: 'Notifications', icon: <FaBell /> }
                  ].map((tab) => (
                    <li
                      key={tab.id}
                      className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all font-bold text-sm ${
                        activeTab === tab.id 
                          ? 'bg-indigo-600 text-white shadow-md' 
                          : 'text-slate-500 hover:bg-slate-50'
                        }`}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      {tab.icon}
                      {tab.label}
                    </li>
                  ))}
                </ul>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
               <h4 className="font-bold text-sm text-slate-800 mb-2">Security Tip</h4>
               <p className="text-xs text-slate-500 leading-relaxed">Regularly update your password to maintain account security.</p>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 p-8 lg:p-10">
            {/* Account Tab */}
            {activeTab === 'account' && (
              <form onSubmit={handleSubmit} className="space-y-8 animate-fadeIn">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">Account Information</h3>
                  <p className="text-slate-500 text-sm">Update your personal account details.</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-slate-700">First Name</label>
                    <input
                      type="text"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleChange}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl p-3 outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-slate-700">Last Name</label>
                    <input
                      type="text"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleChange}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl p-3 outline-none transition-all"
                      required
                    />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <label className="block text-sm font-bold text-slate-700">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl p-3 outline-none transition-all"
                      required
                    />
                  </div>
                </div>
                
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <form onSubmit={handleSubmit} className="space-y-8 animate-fadeIn">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">Security Settings</h3>
                  <p className="text-slate-500 text-sm">Manage your password and authentication.</p>
                </div>
                
                <div className="space-y-2 max-w-md">
                  <label className="block text-sm font-bold text-slate-700">New Password</label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl p-3 outline-none transition-all"
                    placeholder="Enter new password"
                  />
                  <p className="text-xs text-slate-400 mt-1 italic italic">Leave blank to keep current password.</p>
                </div>
                
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <form onSubmit={handleSubmit} className="space-y-8 animate-fadeIn">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">Notifications</h3>
                  <p className="text-slate-500 text-sm">Control how you receive system alerts.</p>
                </div>
                
                <div className="bg-slate-50 p-6 rounded-xl flex items-center justify-between border border-slate-200">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-white rounded-xl text-indigo-600 shadow-sm">
                        <FaBell />
                    </div>
                    <div>
                        <p className="font-bold text-slate-800">Email Notifications</p>
                        <p className="text-xs text-slate-500">Receive alerts about account activity</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="notifications"
                      checked={formData.notifications}
                      onChange={handleChange}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
                
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Save Preferences'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
