import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Ambulance, Flame, ShieldAlert, AlertTriangle, Loader2, MapPin, LogOut, Ban } from 'lucide-react';

const Dashboard = () => {
    const { user, logout } = useAuth();
    const [loading, setLoading] = useState(false);
    const [activeEmergency, setActiveEmergency] = useState(null);
    const [locationError, setLocationError] = useState(null);

    const emergencyTypes = [
        { type: 'Medical', label: 'Medical Help', icon: Ambulance, color: 'bg-red-500', shadow: 'shadow-red-200' },
        { type: 'Fire', label: 'Fire Dept', icon: Flame, color: 'bg-orange-500', shadow: 'shadow-orange-200' },
        { type: 'Police', label: 'Police', icon: ShieldAlert, color: 'bg-blue-600', shadow: 'shadow-blue-200' },
        { type: 'Accident', label: 'Accident', icon: AlertTriangle, color: 'bg-yellow-500', shadow: 'shadow-yellow-200' },
    ];

    const handleEmergency = async (type) => {
        setLoading(true);
        setLocationError(null);

        if (!navigator.geolocation) {
            setLocationError('Geolocation is not supported by your browser');
            setLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    const res = await axios.post('/api/emergency', { type, latitude, longitude });
                    setActiveEmergency(res.data);
                } catch (error) {
                    console.error(error);
                    if (error.response?.status === 403) {
                        setLocationError(error.response.data.message);
                    } else {
                        setLocationError('Failed to send alert. Check connection.');
                    }
                } finally {
                    setLoading(false);
                }
            },
            (error) => {
                console.error(error);
                setLocationError('Location Access Denied. Enabling GPS is required.');
                setLoading(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const isBanned = user?.flags > 2;

    if (activeEmergency) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-red-600 text-white text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-red-700 animate-pulse opacity-50"></div>
                <div className="relative z-10 flex flex-col items-center">
                    <div className="bg-white p-6 rounded-full shadow-2xl mb-8 animate-bounce">
                        <MapPin size={64} className="text-red-600" />
                    </div>
                    <h1 className="text-5xl font-black mb-4 tracking-tight">HELP SENT</h1>
                    <p className="text-2xl font-medium opacity-90 mb-8">Responders are tracking you.</p>

                    <div className="bg-red-800 bg-opacity-50 p-6 rounded-2xl w-full max-w-sm backdrop-blur-sm">
                        <p className="font-mono text-sm opacity-70 mb-1">TICKET ID</p>
                        <p className="font-mono text-lg">{activeEmergency._id.slice(-6).toUpperCase()}</p>
                        <div className="mt-4 pt-4 border-t border-red-500 border-opacity-30">
                            <p className="text-lg font-bold">Status: {activeEmergency.status}</p>
                        </div>
                    </div>

                    <button
                        onClick={() => setActiveEmergency(null)}
                        className="mt-12 px-8 py-3 bg-white text-red-700 rounded-full font-bold shadow-xl active:scale-95 transition-transform"
                    >
                        Cancel / Close
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <header className="bg-white px-2 py-1 shadow-sm flex justify-between items-center z-10 sticky top-0">
                <div className="flex items-center gap-2">
                    <img src="/logo.png" alt="ResqNet" className="h-40 w-auto object-contain" />
                </div>
                <button onClick={logout} className="p-2 bg-gray-100 rounded-full text-gray-600 hover:bg-gray-200 transition-colors">
                    <LogOut size={20} />
                </button>
            </header>

            {/* Main Grid */}
            <main className="flex-1 p-6 flex flex-col justify-center max-w-lg mx-auto w-full">
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Emergency Help</h2>
                    {isBanned ? (
                        <div className="bg-red-100 text-red-800 p-4 rounded-xl flex items-center gap-3 border border-red-200">
                            <Ban size={24} />
                            <p className="font-bold text-sm">Account Suspended. Too many fake reports.</p>
                        </div>
                    ) : (
                        <p className="text-gray-500">Tap a button below to request immediate assistance.</p>
                    )}

                    {user?.flags > 0 && !isBanned && (
                        <div className="mt-4 bg-yellow-50 text-yellow-700 p-3 rounded-xl border border-yellow-200 text-sm font-medium">
                            Warning: You have {user.flags} flag(s) for fake reporting. 3 flags will result in a ban.
                        </div>
                    )}
                </div>

                {locationError && (
                    <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl text-center font-semibold mb-6 flex flex-col items-center animate-bounce">
                        <AlertTriangle size={24} className="mb-2" />
                        {locationError}
                    </div>
                )}

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="relative">
                            <div className="absolute inset-0 bg-red-100 rounded-full animate-ping opacity-75"></div>
                            <div className="bg-white p-4 rounded-full shadow-xl relative z-10">
                                <Loader2 size={48} className="animate-spin text-red-600" />
                            </div>
                        </div>
                        <p className="text-xl font-bold text-gray-800 mt-8">Acquiring GPS...</p>
                        <p className="text-gray-500">Please stand by</p>
                    </div>
                ) : (
                    <div className={`grid grid-cols-2 gap-5 ${isBanned ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                        {emergencyTypes.map((item) => (
                            <button
                                key={item.type}
                                disabled={isBanned}
                                onClick={() => handleEmergency(item.type)}
                                className={`${item.color} ${item.shadow} w-full aspect-[4/5] flex flex-col items-center justify-center rounded-3xl shadow-lg transition-all active:scale-95 text-white relative overflow-hidden group`}
                            >
                                <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity"></div>
                                <div className="bg-white bg-opacity-20 p-4 rounded-2xl mb-4 backdrop-blur-sm">
                                    <item.icon size={40} />
                                </div>
                                <span className="font-bold text-lg tracking-wide">{item.label}</span>
                            </button>
                        ))}
                    </div>
                )}
            </main>

            {/* Footer */}
            <div className="p-6 text-center">
                <p className="text-xs text-gray-400 font-medium bg-gray-100 inline-block px-3 py-1 rounded-full">
                    {user?.fullName}
                </p>
            </div>
        </div>
    );
};

export default Dashboard;
