const LOCAL_API_BASE_URL = 'http://localhost:5001';

const normalizeApiBaseUrl = (value) => (
    typeof value === 'string' ? value.trim().replace(/\/+$/, '') : ''
);

const resolveApiBaseUrl = () => {
    const configuredBaseUrl = normalizeApiBaseUrl(process.env.REACT_APP_BASE_URL);

    if (configuredBaseUrl) return configuredBaseUrl;

    if (process.env.NODE_ENV === 'development') {
        return LOCAL_API_BASE_URL;
    }

    return '/api';
};

const API_BASE_URL = resolveApiBaseUrl();

export default API_BASE_URL;
