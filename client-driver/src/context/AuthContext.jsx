import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [driver, setDriver] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('driver_token');
        const savedDriver = localStorage.getItem('driver_user');
        if (token && savedDriver) {
            setDriver(JSON.parse(savedDriver));
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
        setLoading(false);

        // Add interceptor to handle token expiration
        const interceptor = axios.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response && (error.response.status === 401 || error.response.status === 404)) {
                    logout();
                }
                return Promise.reject(error);
            }
        );

        return () => {
            axios.interceptors.response.eject(interceptor);
        };
    }, []);

    const login = async (email, password) => {
        try {
            const res = await axios.post('/api/auth/login', { email, password });
            const { token, user } = res.data;

            if (!['ambulance', 'police', 'fire'].includes(user.role) && user.role !== 'admin') {
                return { success: false, message: 'Access denied. Authorized drivers only.' };
            }

            localStorage.setItem('driver_token', token);
            localStorage.setItem('driver_user', JSON.stringify(user));
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            setDriver(user);
            return { success: true };
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Login failed' };
        }
    };

    const logout = () => {
        localStorage.removeItem('driver_token');
        localStorage.removeItem('driver_user');
        delete axios.defaults.headers.common['Authorization'];
        setDriver(null);
    };

    return (
        <AuthContext.Provider value={{ driver, login, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
