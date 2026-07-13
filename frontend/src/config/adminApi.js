import axios from 'axios';
import API from './api';

const redirectToAdminLogin = () => {
    localStorage.removeItem('user');
    if (window.location.pathname !== '/Adminlogin') {
        window.location.replace('/Adminlogin');
    }
};

export const adminRequest = async ({ method = 'get', path, token, data, params }) => {
    if (!token) {
        redirectToAdminLogin();
        const error = new Error('登录状态已失效，请重新登录');
        error.response = { status: 401, data: { message: error.message } };
        throw error;
    }

    try {
        return await axios({
            method,
            url: `${API}${path}`,
            headers: { Authorization: `Bearer ${token}` },
            ...(data === undefined ? {} : { data }),
            ...(params === undefined ? {} : { params }),
        });
    } catch (error) {
        if (error.response?.status === 401) redirectToAdminLogin();
        throw error;
    }
};

export const adminGet = (path, token, params) => adminRequest({ path, token, params });
