/**
 * Centralized error helper to extract user-friendly messages from API responses.
 * Standardizes error formatting across the application.
 */
export const getErrorMessage = (error) => {
    if (!error) return 'An unknown error occurred. Please try again.';

    // Handle string errors passed directly
    if (typeof error === 'string') return error;

    // Handle Axios response errors
    if (error.response) {
        const data = error.response.data;
        const status = error.response.status;

        // --- NEW: Detect AI Fraud specifically --- 
        if (data.is_fraud) {
            return `⚠️ Invalid Document: ${data.message || data.error || 'This document could not be verified.'}`;
        }
        // ------------------------------------------

        // Extract validation object, if wrapped in "details" (e.g., in Register view)
        const validationData = data.details || data;

        // 1. Handle field-specific validation errors from validationData
        if (typeof validationData === 'object' && !Array.isArray(validationData)) {
            // Collect keys that are actual validation arrays or nested objects
            const fieldEntries = Object.entries(validationData).filter(([key, val]) => 
                key !== 'error' && key !== 'detail' && key !== 'details'
            );

            if (fieldEntries.length > 0) {
                const errorMessages = fieldEntries.map(([field, messages]) => {
                    let message = '';
                    if (Array.isArray(messages)) {
                        message = messages[0];
                    } else if (typeof messages === 'string') {
                        message = messages;
                    } else if (typeof messages === 'object') {
                        message = 'Invalid data provided';
                    }

                    // Format field name: citizenship_number -> Citizenship Number
                    const formattedField = field
                        .replace(/_/g, ' ')
                        .replace(/\b\w/g, l => l.toUpperCase());

                    if (field === 'non_field_errors') return message;
                    return `${formattedField}: ${message}`;
                });
                
                return errorMessages.join('\n');
            }
        }

        // 2. Handle generic explicit error field from backend if no field-errors were found
        if (data.error && data.detail) {
            return `${data.error}: ${data.detail}`;
        }
        if (data.error) return data.error;

        // 3. Handle standard DRF detail field (permissions, JWT, etc.)
        if (data.detail) {
            if (status === 401) {
                if (data.code === 'token_not_valid') {
                    return 'Your session has expired. Please log in again to continue.';
                }
                return data.detail; // Returns "No active account found..." for bad logins
            }
            if (status === 403) return 'You do not have permission to perform this action.';
            return data.detail;
        }

        // 4. Status code fallback
        switch (status) {
            case 400: return 'Invalid request. Please check your input.';
            case 401: return 'Authentication required. Please log in.';
            case 403: return 'Access denied. You are not authorized for this request.';
            case 404: return 'The requested information was not found.';
            case 408: return 'Request timeout. The server took too long to respond.';
            case 429: return 'Too many requests. Please wait a moment and try again.';
            case 500: return 'Internal server error. Our team has been notified.';
            case 502: case 503: case 504: return 'Server is temporarily unavailable. Please try again later.';
            default: return `Error ${status}: Something went wrong.`;
        }
    }

    // Handle network errors (no response received)
    if (error.request) {
        // The request was made but no response was received
        if (error.code === 'ECONNABORTED') return 'Connection timeout. Please check your internet speed.';
        if (error.message === 'Network Error') return 'Cannot connect to server. Please check your internet connection.';
        return 'No response from server. It might be down or you are offline.';
    }

    // Handle other errors (setting up the request)
    return error.message || 'An unexpected error occurred. Please contact support.';
};

/**
 * Extracts all field-specific validation errors from an API response
 * Helpful for mapping backend validation to frontend form state
 */
export const getFieldErrors = (error) => {
    if (!error || !error.response || !error.response.data) return {};
    const data = error.response.data;
    const validationData = data.details || data;

    if (typeof validationData === 'object' && !Array.isArray(validationData)) {
        const errors = {};
        for (const [key, value] of Object.entries(validationData)) {
            if (key === 'error' || key === 'detail' || key === 'details') continue;
            
            if (Array.isArray(value)) {
                errors[key] = value[0];
            } else if (typeof value === 'string') {
                errors[key] = value;
            }
        }
        return errors;
    }
    return {};
};

export default getErrorMessage;
