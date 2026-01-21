import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, UserPlus, FileHeart } from 'lucide-react';

const Register = () => {
    const [formData, setFormData] = useState({
        fullName: '',
        phone: '',
        email: '',
        password: '',
        emergencyContact: '',
        bloodGroup: '',
        medicalConditions: '',
        consent: false
    });
    const [error, setError] = useState('');
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const res = await register(formData);
        if (res.success) {
            navigate('/');
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="min-h-screen py-10 px-4 bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center">
            <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8">
                <div className="flex flex-col items-center mb-6">
                    <div className="bg-red-100 p-3 rounded-full mb-3">
                        <UserPlus size={32} className="text-red-600" />
                    </div>
                    <h2 className="text-2xl font-extrabold text-gray-900">Create Account</h2>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl mb-6 flex items-center gap-3">
                        <AlertCircle size={20} />
                        <span className="font-medium">{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <input
                            name="fullName"
                            placeholder="Full Name"
                            onChange={handleChange}
                            className="w-full px-5 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-red-500 outline-none transition-all font-medium"
                            required
                        />
                        <input
                            name="phone"
                            placeholder="Phone"
                            onChange={handleChange}
                            className="w-full px-5 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-red-500 outline-none transition-all font-medium"
                            required
                        />
                    </div>

                    <input
                        name="email"
                        type="email"
                        placeholder="Email Address"
                        onChange={handleChange}
                        className="w-full px-5 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-red-500 outline-none transition-all font-medium"
                        required
                    />
                    <input
                        name="password"
                        type="password"
                        placeholder="Password"
                        onChange={handleChange}
                        className="w-full px-5 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-red-500 outline-none transition-all font-medium"
                        required
                    />

                    <div className="bg-blue-50 p-4 rounded-2xl space-y-3 border border-blue-100">
                        <div className="flex items-center gap-2 text-blue-700 font-semibold mb-1">
                            <FileHeart size={20} />
                            <span>Medical ID</span>
                        </div>
                        <input
                            name="emergencyContact"
                            placeholder="Emergency Contact"
                            onChange={handleChange}
                            className="w-full px-4 py-2 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none"
                            required
                        />
                        <div className="grid grid-cols-3 gap-3">
                            <select
                                name="bloodGroup"
                                onChange={handleChange}
                                className="col-span-1 px-2 py-2 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none text-sm"
                                required
                            >
                                <option value="">Blood</option>
                                <option value="A+">A+</option>
                                <option value="A-">A-</option>
                                <option value="B+">B+</option>
                                <option value="B-">B-</option>
                                <option value="O+">O+</option>
                                <option value="O-">O-</option>
                                <option value="AB+">AB+</option>
                                <option value="AB-">AB-</option>
                            </select>
                        </div>
                        <textarea
                            name="medicalConditions"
                            placeholder="Medical Conditions (Optional)"
                            onChange={handleChange}
                            className="w-full px-4 py-2 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none"
                            rows="2"
                        />
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                        <input
                            type="checkbox"
                            checked={formData.consent}
                            onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
                            className="mt-1 w-5 h-5 text-red-600 rounded focus:ring-red-500"
                        />
                        <label className="text-sm text-gray-600 leading-tight">
                            I consent to providing my live location and medical data to emergency responders during an active alert.
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={!formData.consent}
                        className={`w-full py-4 rounded-2xl font-bold text-lg shadow-lg active:scale-95 transition-all duration-200 ${formData.consent
                                ? 'bg-red-600 text-white hover:bg-red-700 shadow-red-200'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            }`}
                    >
                        Create Account
                    </button>
                </form>

                <div className="mt-6 text-center">
                    <Link to="/login" className="text-gray-600 hover:text-red-600 font-semibold text-sm">
                        Already have an account? Login
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Register;
