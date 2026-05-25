import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUser, FaEnvelope, FaPhone, FaIdCard, FaArrowLeft, FaEdit, FaSave, FaTimes, FaShieldAlt } from 'react-icons/fa';
import authService from '../../services/auth';
import toast from 'react-hot-toast';
import Navbar from '../Shared/Navbar';

const AdminProfile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(authService.getCurrentUser());
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const getDashboardLink = () => {
    const routes = {
      customer: '/customer/dashboard',
      sales_rep: '/sales/dashboard',
      finance_manager: '/finance/dashboard',
      admin: '/admin/dashboard',
    };
    return routes[user?.user_type] || '/';
  };
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const updatedUser = await authService.updateProfile(formData);
      setUser(updatedUser);
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Update error:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">User not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto p-6 lg:p-12 animate-fadeIn">
        {/* Main Profile Card */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
          
          {/* Header/Cover Section */}
          <div className="h-40 bg-indigo-600"></div>
          
          <div className="px-10 pb-12 -mt-16">
            <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
              <div className="flex items-end space-x-6">
                {/* Avatar with Ring */}
                <div className="w-40 h-40 bg-white rounded-2xl shadow-xl flex items-center justify-center text-indigo-600 text-6xl font-black border-4 border-white">
                  {user.first_name?.charAt(0).toUpperCase() || user.username?.charAt(0).toUpperCase()}
                </div>

                <div className="pb-4">
                  <h1 className="text-3xl font-bold text-slate-900">
                    {user.first_name} {user.last_name}
                  </h1>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold uppercase tracking-wider">
                      {user.user_type.replace(/_/g, ' ')}
                    </span>
                    <span className="text-slate-400 text-sm font-medium italic">
                        {user.user_type === 'admin' ? 'System Administrator' : 'Staff Member'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 w-full md:w-auto">
                <button
                  onClick={() => navigate(getDashboardLink())}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-all active:scale-95"
                >
                  <FaArrowLeft className="text-sm" />
                  Back
                </button>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all active:scale-95"
                  >
                    <FaEdit className="text-sm" />
                    Edit Profile
                  </button>
                ) : (
                  <button
                    onClick={() => setIsEditing(false)}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-rose-50 text-rose-600 rounded-xl font-bold hover:bg-rose-100 transition-all active:scale-95 border border-rose-100"
                  >
                    <FaTimes className="text-sm" />
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit} className="space-y-8 animate-fadeIn max-w-3xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-700 ml-1">First Name</label>
                      <input
                        type="text"
                        name="first_name"
                        value={formData.first_name}
                        onChange={handleChange}
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-700 ml-1">Last Name</label>
                      <input
                        type="text"
                        name="last_name"
                        value={formData.last_name}
                        onChange={handleChange}
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-700 ml-1">Email Address</label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-700 ml-1">Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="md:col-span-2 space-y-2">
                      <label className="block text-sm font-bold text-slate-700 ml-1">Office Address</label>
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl outline-none transition-all"
                        placeholder="Office address details"
                      />
                    </div>
                </div>

                <div className="flex pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-10 py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading ? 'Saving...' : (
                      <>
                        <FaSave />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-100 transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-white rounded-xl shadow-sm text-indigo-600">
                        <FaUser />
                      </div>
                      <div>
                        <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest">Username</p>
                        <p className="text-lg font-bold text-slate-800">{user.username}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-100 transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-white rounded-xl shadow-sm text-indigo-600">
                        <FaEnvelope />
                      </div>
                      <div>
                        <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest">Email Address</p>
                        <p className="text-lg font-bold text-slate-800">{user.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-100 transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-white rounded-xl shadow-sm text-indigo-600">
                        <FaPhone />
                      </div>
                      <div>
                        <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest">Phone Number</p>
                        <p className="text-lg font-bold text-slate-800">{user.phone}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-100 transition-all group">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-white rounded-xl shadow-sm text-indigo-600">
                        <FaIdCard />
                      </div>
                      <div>
                        <p className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest">Office Address</p>
                        <p className="text-lg font-bold text-slate-800 truncate">{user.address || 'Not assigned'}</p>
                      </div>
                    </div>
                  </div>
              </div>
            )}
          </div>
        </div>

        {/* Status Info */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 px-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h4 className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest mb-2">Account Status</h4>
            <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                <p className="text-sm font-bold text-slate-800 uppercase">ACTIVE & VERIFIED</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h4 className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest mb-2">Auth Level</h4>
            <p className="text-sm font-bold text-indigo-600 uppercase tracking-tight">Full Permissions</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h4 className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest mb-2">Security Audit</h4>
            <p className="text-sm font-bold text-emerald-600 uppercase tracking-tight">Completed Today</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfile;
