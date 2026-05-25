import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUser, FaHome, FaIdCard, FaFileUpload, FaCheckCircle, FaTimesCircle, FaArrowLeft, FaArrowRight, FaTrash } from 'react-icons/fa';
import toast from 'react-hot-toast';
import Navbar from '../Shared/Navbar';
import kycService from '../../services/kyc';
import authService from '../../services/auth';
import { getErrorMessage, getFieldErrors } from '../../utils/errorHelper';

const PROVINCES = [
    'Province 1', 'Madhesh Province', 'Bagmati Province', 'Gandaki Province',
    'Lumbini Province', 'Karnali Province', 'Sudurpashchim Province'
];

const DOCUMENT_TYPES = [
    { type: 'citizenship_front', label: 'Citizenship Certificate (Front)', required: true },
];

const KYCForm = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(parseInt(localStorage.getItem('kyc_step')) || 1);
    const [loading, setLoading] = useState(false);
    const [existingKYC, setExistingKYC] = useState(null);
    const [uploadedDocs, setUploadedDocs] = useState([]);
    const [sameAsPermanent, setSameAsPermanent] = useState(false);
    const [errors, setErrors] = useState({});
    const user = authService.getCurrentUser();

    const [formData, setFormData] = useState({
        // Personal Information
        full_name: user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : '',
        father_name: '',
        mother_name: '',
        grandfather_name: '',
        date_of_birth: '',
        gender: '',

        // Address Information
        permanent_address: '',
        permanent_district: '',
        permanent_province: '',
        temporary_address: '',
        temporary_district: '',
        temporary_province: '',

        // Contact Information
        phone: user?.phone || '',
        alternate_phone: '',
        email: user?.email || '',

        // Identification
        citizenship_number: '',
        citizenship_issue_date: '',
        citizenship_issue_district: '',
        pan_number: '',
        license_number: '',
        passport_number: '',

        // Occupation
        occupation: '',
        employer_name: '',
        annual_income: '',
    });

    const [documents, setDocuments] = useState({
        citizenship_front: null,
    });
    const [verificationResults, setVerificationResults] = useState({});
    const [viewerDoc, setViewerDoc] = useState(null);

    const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

    const getFileUrl = (url) => {
        if (!url) return null;
        if (typeof url !== 'string') return URL.createObjectURL(url);
        if (url.startsWith('http')) return url;
        return `${API_BASE_URL}${url}`;
    };

    useEffect(() => {
        loadExistingKYC();
    }, []);

    useEffect(() => {
        localStorage.setItem('kyc_step', step);
    }, [step]);

    const loadExistingKYC = async () => {
        try {
            const kyc = await kycService.getMyKYC();
            setExistingKYC(kyc);

            // Populate form with existing data
            setFormData({
                full_name: kyc.full_name || '',
                father_name: kyc.father_name || '',
                mother_name: kyc.mother_name || '',
                grandfather_name: kyc.grandfather_name || '',
                date_of_birth: kyc.date_of_birth || '',
                gender: kyc.gender || '',
                permanent_address: kyc.permanent_address || '',
                permanent_district: kyc.permanent_district || '',
                permanent_province: kyc.permanent_province || '',
                temporary_address: kyc.temporary_address || '',
                temporary_district: kyc.temporary_district || '',
                temporary_province: kyc.temporary_province || '',
                phone: kyc.phone || user?.phone || '',
                alternate_phone: kyc.alternate_phone || '',
                email: kyc.email || user?.email || '',
                citizenship_number: kyc.citizenship_number || '',
                citizenship_issue_date: kyc.citizenship_issue_date || '',
                citizenship_issue_district: kyc.citizenship_issue_district || '',
                pan_number: kyc.pan_number || '',
                license_number: kyc.license_number || '',
                passport_number: kyc.passport_number || '',
                occupation: kyc.occupation || '',
                employer_name: kyc.employer_name || '',
                annual_income: kyc.annual_income || '',
            });

            // Load existing documents
            const docs = await kycService.getDocuments();
            setUploadedDocs(docs.results || docs || []);
        } catch (error) {
            // No existing KYC, that's fine
            console.log('No existing KYC profile');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleSameAsPermanent = (e) => {
        const checked = e.target.checked;
        setSameAsPermanent(checked);

        if (checked) {
            // Copy permanent address to temporary address
            setFormData(prev => ({
                ...prev,
                temporary_address: prev.permanent_address,
                temporary_district: prev.permanent_district,
                temporary_province: prev.permanent_province,
            }));
            // Clear temporary address errors
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.temporary_address;
                delete newErrors.temporary_district;
                delete newErrors.temporary_province;
                return newErrors;
            });
        } else {
            // Clear temporary address fields
            setFormData(prev => ({
                ...prev,
                temporary_address: '',
                temporary_district: '',
                temporary_province: '',
            }));
        }
    };

    const validateStep = () => {
        const newErrors = {};
        if (step === 1) {
            if (!formData.full_name) newErrors.full_name = 'Full name is required';
            if (!formData.father_name) newErrors.father_name = 'Father name is required';
            if (!formData.mother_name) newErrors.mother_name = 'Mother name is required';
            if (!formData.grandfather_name) newErrors.grandfather_name = 'Grandfather name is required';
            if (!formData.date_of_birth) newErrors.date_of_birth = 'Date of birth is required';
            if (!formData.gender) newErrors.gender = 'Gender is required';

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                toast.error('Please fill all required personal information fields');
                return false;
            }
        } else if (step === 2) {
            if (!formData.permanent_address) newErrors.permanent_address = 'Permanent address is required';
            if (!formData.permanent_district) newErrors.permanent_district = 'Permanent district is required';
            if (!formData.permanent_province) newErrors.permanent_province = 'Permanent province is required';
            if (!formData.occupation) newErrors.occupation = 'Occupation is required';

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                toast.error('Please fill all required address and occupation fields');
                return false;
            }
        } else if (step === 3) {
            if (!formData.citizenship_number) newErrors.citizenship_number = 'Citizenship number is required';
            if (!formData.citizenship_issue_date) newErrors.citizenship_issue_date = 'Citizenship issue date is required';
            if (!formData.citizenship_issue_district) newErrors.citizenship_issue_district = 'Citizenship issue district is required';

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                toast.error('Please fill all required identification fields');
                return false;
            }
        }
        setErrors({});
        return true;
    };

    const saveProfile = async () => {
        try {
            let kycProfile;
            if (existingKYC) {
                kycProfile = await kycService.updateKYC(existingKYC.id, formData);
            } else {
                kycProfile = await kycService.createKYC(formData);
                setExistingKYC(kycProfile);
            }
            return kycProfile;
        } catch (err) {
            if (err.response?.status === 400) {
                const errorDetails = getFieldErrors(err);
                setErrors(errorDetails);
                toast.error(getErrorMessage(err));
            } else {
                toast.error(getErrorMessage(err));
            }
            throw err;
        }
    };

    const handleFileChange = async (docType, file) => {
        if (!file) return;
        setDocuments(prev => ({ ...prev, [docType]: file }));

        // Immediate check for citizenship front
        if (docType === 'citizenship_front') {
            setLoading(true);
            try {
                // Ensure profile exists first
                const profile = existingKYC || await saveProfile();
                if (profile) {
                    const response = await kycService.uploadDocument(docType, file);
                    const confidence = response.confidence;
                    const displayConfidence = confidence !== undefined ? ` (${(confidence * 100).toFixed(1)}%)` : '';
                    
                    setVerificationResults(prev => ({ 
                        ...prev, 
                        [docType]: { 
                            status: 'genuine', 
                            message: `Verified as Genuine${displayConfidence} ✓` 
                        } 
                    }));
                    toast.success('Citizenship front verified as genuine!');
                }
            } catch (err) {
                const errMsg = getErrorMessage(err);
                if (errMsg.includes('FRAUD') || err.response?.data?.is_fraud) {
                    const confidence = err.response?.data?.confidence;
                    const displayConfidence = confidence !== undefined ? ` (${( (1 - (confidence || 0)) * 100).toFixed(1)}%)` : '';
                    
                    alert(`${errMsg}${displayConfidence}`); // Prominent alert for fraud
                    toast.error(errMsg);
                    setVerificationResults(prev => ({ 
                        ...prev, 
                        [docType]: { 
                            status: 'fraud', 
                            message: `Fraud Detected!${displayConfidence} ⚠️` 
                        } 
                    }));
                    setDocuments(prev => ({ ...prev, [docType]: null })); // Clear the fraudulent file
                } else {
                    toast.error('Failed to process document. Please try again.');
                }
            } finally {
                setLoading(false);
            }
        }
    };

    const removeFile = async (docType) => {
        // Find if it was already on the server
        const docsArray = Array.isArray(uploadedDocs) ? uploadedDocs : (uploadedDocs?.results || []);
        const alreadyUploaded = docsArray.find(doc => doc.document_type === docType);

        if (alreadyUploaded) {
            if (!window.confirm(`Are you sure you want to remove the uploaded ${docType.replace('_', ' ')}?`)) return;
            
            setLoading(true);
            try {
                await kycService.deleteDocument(alreadyUploaded.id);
                setUploadedDocs(prev => {
                    const currentArr = Array.isArray(prev) ? prev : (prev?.results || []);
                    return currentArr.filter(d => d.id !== alreadyUploaded.id);
                });
                toast.success('Document removed from server');
            } catch (err) {
                toast.error('Failed to remove document from server');
            } finally {
                setLoading(false);
            }
        }

        setDocuments(prev => ({ ...prev, [docType]: null }));
        setVerificationResults(prev => ({ ...prev, [docType]: null }));
        // Also reset the file input manually
        const fileInput = document.querySelector(`input[name="${docType}"]`);
        if (fileInput) fileInput.value = "";
    };

    const handleNext = async () => {
        if (validateStep()) {
            if (step === 3) {
                setLoading(true);
                try {
                    await saveProfile();
                    setStep(step + 1);
                } catch (err) {
                    // Error handled in saveProfile
                } finally {
                    setLoading(false);
                }
            } else {
                setStep(step + 1);
            }
        }
    };

    const handleBack = () => {
        setStep(step - 1);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors({});

        try {
            // Step 1: Create or update KYC profile
            let kycProfile;
            try {
                if (existingKYC) {
                    kycProfile = await kycService.updateKYC(existingKYC.id, formData);
                    toast.success('KYC profile updated');
                } else {
                    kycProfile = await kycService.createKYC(formData);
                    toast.success('KYC profile created');
                    setExistingKYC(kycProfile);
                }
            } catch (err) {
                if (err.response?.status === 400) {
                    const errorDetails = getFieldErrors(err);
                    setErrors(errorDetails);

                    // Show a helpful toast message with all errors
                    toast.error(getErrorMessage(err));

                    // Automatically go back to the step with error
                    const fieldNames = Object.keys(errorDetails);
                    if (fieldNames.some(f => ['full_name', 'father_name', 'mother_name', 'grandfather_name', 'date_of_birth', 'gender'].includes(f))) {
                        setStep(1);
                    } else if (fieldNames.some(f => ['permanent_address', 'permanent_district', 'permanent_province', 'phone', 'email'].includes(f))) {
                        setStep(2);
                    } else if (fieldNames.some(f => ['citizenship_number', 'citizenship_issue_date', 'citizenship_issue_district', 'occupation', 'pan_number', 'license_number', 'passport_number', 'annual_income'].includes(f))) {
                        setStep(3);
                    }
                } else {
                    toast.error(getErrorMessage(err));
                }
                setLoading(false);
                return;
            }

            // Step 2: Upload documents
            const uploadPromises = [];
            for (const [docType, file] of Object.entries(documents)) {
                if (file) {
                    uploadPromises.push(kycService.uploadDocument(docType, file));
                }
            }

            if (uploadPromises.length > 0) {
                try {
                    await Promise.all(uploadPromises);
                    toast.success('Documents uploaded successfully');
                } catch (err) {
                    const errMsg = getErrorMessage(err);
                    if (errMsg.includes('FRAUD')) {
                        alert(errMsg); // Prominent alert for fraud
                        toast.error(errMsg);
                    } else {
                        toast.error('Some documents failed to upload. Please check your connection.');
                    }
                    setLoading(false);
                    return;
                }
            }

            // Step 3: Submit KYC for verification
            try {
                await kycService.submitKYC(kycProfile.id);
                toast.success('KYC submitted for verification!');
                localStorage.removeItem('kyc_step'); // Clear persisted step on success

                // Redirect to dashboard
                setTimeout(() => {
                    navigate('/customer/dashboard');
                }, 2000);
            } catch (err) {
                toast.error(getErrorMessage(err));
            }
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    const renderStepIndicator = () => (
        <div className="mb-8">
            <div className="flex items-center justify-between">
                {[1, 2, 3, 4].map((s) => (
                    <div key={s} className="flex items-center flex-1">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${step >= s ? 'bg-gradient-primary text-white shadow-glow' : 'bg-gray-300 text-gray-600'
                            }`}>
                            {s}
                        </div>
                        {s < 4 && (
                            <div className={`flex-1 h-1 mx-2 transition-all ${step > s ? 'bg-gradient-primary' : 'bg-gray-300'
                                }`} />
                        )}
                    </div>
                ))}
            </div>
            <div className="flex justify-between mt-2 text-sm text-gray-500">
                <span className={step >= 1 ? 'text-primary-600 font-medium' : ''}>Personal</span>
                <span className={step >= 2 ? 'text-primary-600 font-medium' : ''}>Address</span>
                <span className={step >= 3 ? 'text-primary-600 font-medium' : ''}>ID Info</span>
                <span className={step >= 4 ? 'text-primary-600 font-medium' : ''}>Upload</span>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 text-gray-800">
            <Navbar />

            <div className="max-w-4xl mx-auto p-4 md:p-6 pb-20">
                {/* Header */}
                <div className="bg-gradient-primary rounded-2xl p-6 text-white shadow-xl mb-6">
                    <h1 className="text-3xl font-bold mb-2">Complete Your KYC</h1>
                    <p className="text-white/90">
                        Please provide accurate information for verification. This is required before you can apply for loans.
                    </p>
                </div>

                {/* Progress Indicator */}
                {renderStepIndicator()}

                {/* Form */}
                <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8">
                    <form onSubmit={handleSubmit}>
                        {/* Step 1: Personal Information */}
                        {step === 1 && (
                            <div className="space-y-6">
                                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                                    <FaUser className="mr-3 text-primary-600" />
                                    Personal Information
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Full Name (as per citizenship) *
                                        </label>
                                        <input
                                            type="text"
                                            name="full_name"
                                            value={formData.full_name}
                                            onChange={handleChange}
                                            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 transition-all ${errors.full_name ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                                            required
                                        />
                                        {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Father's Name *
                                        </label>
                                        <input
                                            type="text"
                                            name="father_name"
                                            value={formData.father_name}
                                            onChange={handleChange}
                                            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 transition-all ${errors.father_name ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Mother's Name *
                                        </label>
                                        <input
                                            type="text"
                                            name="mother_name"
                                            value={formData.mother_name}
                                            onChange={handleChange}
                                            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 transition-all ${errors.mother_name ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Grandfather's Name *
                                        </label>
                                        <input
                                            type="text"
                                            name="grandfather_name"
                                            value={formData.grandfather_name}
                                            onChange={handleChange}
                                            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 transition-all ${errors.grandfather_name ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Date of Birth *
                                        </label>
                                        <input
                                            type="date"
                                            name="date_of_birth"
                                            value={formData.date_of_birth}
                                            onChange={handleChange}
                                            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 transition-all ${errors.date_of_birth ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Gender *
                                        </label>
                                        <select
                                            name="gender"
                                            value={formData.gender}
                                            onChange={handleChange}
                                            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-primary-500 transition-all ${errors.gender ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                                            required
                                        >
                                            <option value="">Select Gender</option>
                                            <option value="male">Male</option>
                                            <option value="female">Female</option>
                                            <option value="other">Other</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Address Information */}
                        {step === 2 && (
                            <div className="space-y-6">
                                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                                    <FaHome className="mr-3 text-primary-600" />
                                    Address & Occupation
                                </h2>

                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Permanent Address *
                                            </label>
                                            <input
                                                type="text"
                                                name="permanent_address"
                                                value={formData.permanent_address}
                                                onChange={handleChange}
                                                className={`w-full px-4 py-3 border rounded-xl icon-focus ${errors.permanent_address ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                                                placeholder="Street, Ward No, Village/Municipality"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                District *
                                            </label>
                                            <input
                                                type="text"
                                                name="permanent_district"
                                                value={formData.permanent_district}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Province *
                                            </label>
                                            <select
                                                name="permanent_province"
                                                value={formData.permanent_province}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                required
                                            >
                                                <option value="">Select Province</option>
                                                {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-2 py-4 border-t border-gray-100">
                                        <input
                                            type="checkbox"
                                            id="sameAsPermanent"
                                            checked={sameAsPermanent}
                                            onChange={handleSameAsPermanent}
                                            className="w-5 h-5 text-primary-600 rounded"
                                        />
                                        <label htmlFor="sameAsPermanent" className="text-sm font-medium text-gray-700">
                                            Temporary address same as permanent
                                        </label>
                                    </div>

                                    {!sameAsPermanent && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="md:col-span-2">
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Temporary Address
                                                </label>
                                                <input
                                                    type="text"
                                                    name="temporary_address"
                                                    value={formData.temporary_address}
                                                    onChange={handleChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    District
                                                </label>
                                                <input
                                                    type="text"
                                                    name="temporary_district"
                                                    value={formData.temporary_district}
                                                    onChange={handleChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Province
                                                </label>
                                                <select
                                                    name="temporary_province"
                                                    value={formData.temporary_province}
                                                    onChange={handleChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                >
                                                    <option value="">Select Province</option>
                                                    {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                    )}

                                    <div className="pt-6 border-t border-gray-100">
                                        <h3 className="text-lg font-semibold mb-4">Occupation Details</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Occupation *
                                                </label>
                                                <input
                                                    type="text"
                                                    name="occupation"
                                                    value={formData.occupation}
                                                    onChange={handleChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Employer name
                                                </label>
                                                <input
                                                    type="text"
                                                    name="employer_name"
                                                    value={formData.employer_name}
                                                    onChange={handleChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Annual Income (approx)
                                                </label>
                                                <input
                                                    type="number"
                                                    name="annual_income"
                                                    value={formData.annual_income}
                                                    onChange={handleChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Identification Information */}
                        {step === 3 && (
                            <div className="space-y-6">
                                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                                    <FaIdCard className="mr-3 text-primary-600" />
                                    Identification Details
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Citizenship Number *
                                        </label>
                                        <input
                                            type="text"
                                            name="citizenship_number"
                                            value={formData.citizenship_number}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Issue Date *
                                        </label>
                                        <input
                                            type="date"
                                            name="citizenship_issue_date"
                                            value={formData.citizenship_issue_date}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Issue District *
                                        </label>
                                        <input
                                            type="text"
                                            name="citizenship_issue_district"
                                            value={formData.citizenship_issue_district}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            PAN Number (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            name="pan_number"
                                            value={formData.pan_number}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            License Number (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            name="license_number"
                                            value={formData.license_number}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Passport Number (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            name="passport_number"
                                            value={formData.passport_number}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 4: Document Upload */}
                        {step === 4 && (
                            <div className="space-y-6">
                                <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                                    <FaFileUpload className="mr-3 text-primary-600" />
                                    Upload Documents
                                </h2>

                                <div className="bg-blue-50 p-4 rounded-xl mb-6 text-sm text-blue-800">
                                    <strong>Rules:</strong> Upload clear readable copies. Accepted: JPG, PNG, PDF (Max 5MB).
                                </div>

                                <div className="space-y-4">
                                    {DOCUMENT_TYPES.map(({ type, label, required }) => {
                                        const docsArray = Array.isArray(uploadedDocs) ? uploadedDocs : (uploadedDocs?.results || []);
                                        const alreadyUploaded = docsArray.find(doc => doc.document_type === type);
                                        const currentFile = documents[type];

                                        return (
                                            <div key={type} className="border border-gray-200 rounded-xl p-4 hover:border-primary-300 transition-all">
                                                <div className="flex items-center justify-between mb-2">
                                                    <label className="block text-sm font-medium text-gray-700">
                                                        {label} {required && <span className="text-red-500">*</span>}
                                                    </label>
                                                    <div className="flex items-center gap-2">
                                                        {alreadyUploaded && (
                                                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full flex items-center">
                                                                <FaCheckCircle className="mr-1" /> Uploaded
                                                            </span>
                                                        )}
                                                        {alreadyUploaded && (
                                                            <button 
                                                                type="button" 
                                                                onClick={() => removeFile(type)}
                                                                className="text-red-500 hover:text-red-700 p-1 bg-red-50 rounded-full"
                                                                title="Delete from server"
                                                            >
                                                                <FaTrash size={12} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                                <input
                                                    type="file"
                                                    accept="image/*,.pdf"
                                                    onChange={(e) => handleFileChange(type, e.target.files[0])}
                                                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                                                    required={required && !alreadyUploaded}
                                                    name={type}
                                                />
                                                {currentFile && (
                                                    <div className="mt-2 flex items-center justify-between bg-gray-50 p-2 rounded-lg">
                                                        <span className="text-xs text-gray-600 truncate max-w-[200px]">{currentFile.name}</span>
                                                        <button 
                                                            type="button" 
                                                            onClick={() => removeFile(type)}
                                                            className="text-red-500 hover:text-red-700 p-1"
                                                            title="Remove file"
                                                        >
                                                            <FaTrash size={14} />
                                                        </button>
                                                    </div>
                                                )}

                                                {(currentFile || alreadyUploaded) && (
                                                    <div className="mt-5 relative group">
                                                        <div
                                                            className="rounded-xl border border-gray-200 bg-gray-50 relative transition-all duration-300 cursor-pointer shadow-sm overflow-hidden"
                                                            style={{ height: '480px' }}
                                                            onClick={() => {
                                                                const url = getFileUrl(currentFile || alreadyUploaded.file);
                                                                if (url) setViewerDoc(url);
                                                            }}
                                                        >
                                                            {/* Professional Label */}
                                                            <div className="absolute top-3 left-3 bg-white/95 px-3 py-1.5 rounded-lg text-[11px] font-bold text-gray-600 shadow-sm z-10 flex items-center border border-gray-100 uppercase tracking-wider">
                                                                <FaFileUpload className="mr-2 text-primary-500" />
                                                                Document Scan
                                                            </div>

                                                            {currentFile ? (
                                                                currentFile.type.startsWith('image/') ? (
                                                                    <img 
                                                                        src={URL.createObjectURL(currentFile)} 
                                                                        alt="Document Preview" 
                                                                        className="w-full h-full object-contain block group-hover:scale-[1.01] transition-transform duration-500"
                                                                    />
                                                                ) : (
                                                                    <div className="flex flex-col items-center justify-center p-6 text-center h-full">
                                                                        <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100 mb-4">
                                                                            <FaIdCard size={28} className="text-gray-400" />
                                                                        </div>
                                                                        <span className="font-semibold text-gray-700">Document Uploaded</span>
                                                                        <p className="text-xs text-gray-500 mt-2">{currentFile.name}</p>
                                                                    </div>
                                                                )
                                                            ) : (
                                                                alreadyUploaded?.file && (alreadyUploaded.file.toLowerCase().match(/\.(jpeg|jpg|png|gif|webp)$/i) != null || !alreadyUploaded.file.toLowerCase().endsWith('.pdf')) ? (
                                                                    <img 
                                                                        src={getFileUrl(alreadyUploaded.file)} 
                                                                        alt="Uploaded Document" 
                                                                        className="w-full h-full object-contain block group-hover:scale-[1.01] transition-transform duration-500"
                                                                    />
                                                                ) : (
                                                                    <div className="flex flex-col items-center justify-center p-6 text-center h-full">
                                                                        <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center shadow-sm border border-gray-100 mb-4">
                                                                            <FaCheckCircle size={28} className="text-gray-400" />
                                                                        </div>
                                                                        <span className="font-semibold text-gray-700">Verified Document</span>
                                                                        <p className="text-xs text-gray-500 mt-2">Click to view full file</p>
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>

                                                        {/* Professional View Button Overlay */}
                                                        <div 
                                                            className="absolute bottom-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                const url = getFileUrl(currentFile || alreadyUploaded.file);
                                                                if (url) setViewerDoc(url);
                                                            }}
                                                        >
                                                            <button type="button" className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-full shadow-2xl flex items-center text-sm font-bold uppercase tracking-widest">
                                                                <FaFileUpload className="mr-2" /> View Full Document
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}

                                                {verificationResults[type] && (
                                                    <div className={`mt-3 p-3 rounded-xl text-sm font-semibold flex items-center justify-center shadow-sm ${
                                                        verificationResults[type].status === 'genuine' 
                                                        ? 'bg-green-100 text-green-800' 
                                                        : 'bg-red-100 text-red-800'
                                                    }`}>
                                                        {verificationResults[type].message}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Navigation Buttons */}
                        <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
                            {step > 1 && (
                                <button
                                    type="button"
                                    onClick={handleBack}
                                    className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 font-semibold flex items-center transition-all shadow-sm"
                                >
                                    <FaArrowLeft className="mr-2" />
                                    Back
                                </button>
                            )}

                            <div className="ml-auto">
                                {step < 4 ? (
                                    <button
                                        type="button"
                                        onClick={handleNext}
                                        className="px-6 py-3 bg-gradient-primary text-white rounded-xl hover:shadow-glow font-semibold flex items-center transition-all"
                                    >
                                        Next
                                        <FaArrowRight className="ml-2" />
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={loading || (step === 4 && (!(Array.isArray(uploadedDocs) ? uploadedDocs : (uploadedDocs?.results || [])).some(d => d.document_type === 'citizenship_front') && verificationResults['citizenship_front']?.status !== 'genuine'))}
                                        className="px-8 py-3 bg-gradient-success text-white rounded-xl hover:shadow-glow font-semibold flex items-center transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                                    >
                                        {loading ? (
                                            <>
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                                Submitting...
                                            </>
                                        ) : (
                                            <>
                                                <FaCheckCircle className="mr-2" />
                                                Submit KYC
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            {/* Full-screen Document Viewer Modal - Root level with high z-index */}
            {viewerDoc && (
                <div 
                    className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center backdrop-blur-sm"
                    onClick={() => setViewerDoc(null)}
                >
                    <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center bg-white/5 border-b border-white/10">
                        <div className="flex items-center text-white ml-2">
                            <FaIdCard className="mr-3 text-primary-400" />
                            <span className="font-semibold tracking-wide uppercase text-sm">KYC Document Preview</span>
                        </div>
                        <button 
                            type="button"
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
                            alt="Document Full View" 
                            className="max-w-full max-h-full object-contain shadow-2xl border border-white/10"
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

export default KYCForm;
