import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Ambulance, CheckCircle, Clock, Map, List, LogOut, Search, Flag, AlertOctagon, Siren, Shield, Flame } from 'lucide-react';
import L from 'leaflet';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const socket = io('http://localhost:5000', {
    path: '/socket.io',
    transports: ['websocket', 'polling']
});

// Custom Vehicle Icons
const createVehicleIcon = (color) => L.divIcon({
    className: 'custom-vehicle-icon',
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
});

const ambulanceIcon = createVehicleIcon('#ef4444'); // Red
const policeIcon = createVehicleIcon('#2563eb'); // Blue
const fireIcon = createVehicleIcon('#f97316'); // Orange

// Component to fly map to location
const MapFlyTo = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        if (center) map.flyTo(center, 13);
    }, [center, map]);
    return null;
}

const Dashboard = () => {
    const { user, logout } = useAuth();
    const [emergencies, setEmergencies] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [selectedEmergency, setSelectedEmergency] = useState(null);
    const [filter, setFilter] = useState('ACTIVE'); // Default to ACTIVE
    const [assigning, setAssigning] = useState(false);

    useEffect(() => {
        fetchEmergencies();
        fetchDrivers();

        socket.on('newEmergency', (data) => {
            // Play audio cue
            const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
            audio.play().catch(e => console.log('Audio blocked', e));
            setEmergencies(prev => [data, ...prev]);
        });

        socket.on('emergencyStatusUpdate', (updated) => {
            setEmergencies(prev => prev.map(e => e._id === updated._id ? updated : e));
            if (selectedEmergency && selectedEmergency._id === updated._id) {
                setSelectedEmergency(updated);
            }
        });

        socket.on('driverLocationUpdate', (updatedDriver) => {
            setDrivers(prev => prev.map(d => d._id === updatedDriver._id ? updatedDriver : d));
        });

        socket.on('backupRequested', ({ emergencyId, driverId }) => {
            alert(`BACKUP REQUESTED for Emergency ID: ${emergencyId.slice(-6)}`);
        });

        return () => {
            socket.off('newEmergency');
            socket.off('emergencyStatusUpdate');
            socket.off('driverLocationUpdate');
            socket.off('backupRequested');
        };
    }, [selectedEmergency]);

    const fetchEmergencies = async () => {
        try {
            const res = await axios.get('/api/emergency');
            setEmergencies(res.data);
        } catch (error) {
            console.error('Failed to fetch emergencies', error);
        }
    };

    const fetchDrivers = async () => {
        try {
            const res = await axios.get('/api/driver');
            setDrivers(res.data);
        } catch (error) {
            console.error('Failed to fetch drivers', error);
        }
    };

    const updateStatus = async (id, status) => {
        try {
            await axios.patch(`/api/emergency/${id}/status`, { status });
        } catch (error) {
            console.error('Failed to update status', error);
            throw error; // Propagate to caller
        }
    };

    const assignDriver = async (emergencyId, driverId) => {
        setAssigning(true);
        try {
            await axios.patch(`/api/emergency/${emergencyId}/assign`, { driverId });
            alert('Driver Assigned');
        } catch (error) {
            console.error(error);
            alert('Failed to assign driver: ' + (error.response?.data?.message || error.message));
        } finally {
            setAssigning(false);
        }
    };

    const flagUser = async (id) => {
        if (!confirm('Are you sure this is a fake call? This will add a strike to the user account.')) return;
        try {
            await axios.post(`/api/emergency/${id}/flag`);
        } catch (error) {
            alert('Failed to flag user');
            console.error(error);
        }
    };

    const filteredEmergencies = emergencies.filter(e => {
        if (filter === 'ACTIVE') return e.status !== 'RESOLVED';
        return e.status === 'RESOLVED';
    });

    const getStatusBadge = (status) => {
        const styles = {
            'NEW': 'bg-red-100 text-red-800 border-red-200 animate-pulse',
            'ACKNOWLEDGED': 'bg-orange-100 text-orange-800 border-orange-200',
            'IN_PROGRESS': 'bg-blue-100 text-blue-800 border-blue-200',
            'RESOLVED': 'bg-green-100 text-green-800 border-green-200'
        };
        return (
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wide ${styles[status] || 'bg-gray-100'}`}>
                {status.replace('_', ' ')}
            </span>
        );
    };

    return (
        <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
            {/* Sidebar */}
            <div className="w-96 bg-white shadow-xl flex flex-col z-20 border-r border-gray-200">
                <div className="p-1 border-b border-gray-100 bg-white">
                    <div className="flex justify-center mb-1">
                        <img src="/logo.png" alt="ResqNet" className="h-52 w-auto object-contain" />
                    </div>

                    <div className="flex bg-gray-100 p-1 rounded-lg">
                        {['ACTIVE', 'RESOLVED'].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${filter === f ? 'bg-white shadow text-gray-900 border border-gray-100' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                {f} INCIDENTS
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                    {filteredEmergencies.map(e => (
                        <div
                            key={e._id}
                            onClick={() => setSelectedEmergency(e)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer group hover:shadow-lg ${selectedEmergency?._id === e._id ? 'bg-white ring-2 ring-red-500 border-transparent shadow-lg' : 'bg-white border-gray-200 hover:border-red-200'}`}
                        >
                            <div className="flex justify-between items-start mb-3">
                                {getStatusBadge(e.status)}
                                <span className="text-xs text-gray-400 font-mono">
                                    {new Date(e.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>

                            <div className="flex items-start gap-3">
                                <div className={`w-2 h-12 rounded-full ${e.type === 'Fire' ? 'bg-orange-500' : e.type === 'Police' ? 'bg-blue-500' : 'bg-red-500'}`}></div>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-lg leading-tight">{e.type} Incident</h3>
                                    <p className="text-sm text-gray-500 font-medium">{e.user?.fullName}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <p className="text-xs text-gray-400">{e.user?.phone}</p>
                                        {e.user?.flags > 0 && (
                                            <span className="bg-red-100 text-red-600 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                                <Flag size={10} /> {e.user.flags}
                                            </span>
                                        )}
                                    </div>
                                    {e.assignedDriver && (
                                        <span className="text-[10px] bg-blue-100 text-blue-800 px-1 py-0.5 rounded mt-1 inline-block font-bold">
                                            Assigned: {drivers.find(d => d._id === e.assignedDriver)?.fullName || 'Driver'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                    {filteredEmergencies.length === 0 && (
                        <div className="text-center py-20 opacity-50">
                            <CheckCircle size={48} className="mx-auto mb-2 text-gray-300" />
                            <p>No {filter.toLowerCase()} incidents</p>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t bg-gray-50 space-y-2">
                    <button
                        onClick={async () => {
                            if (confirm('RESET ALL UNITS? This will unassign everyone and move them to base.')) {
                                try {
                                    await axios.post('/api/driver/reset-all');
                                    window.location.reload();
                                } catch (e) {
                                    alert('Reset Failed: ' + (e.response?.data?.message || e.message || 'Server likely needs restart'));
                                }
                            }
                        }}
                        className="w-full flex items-center justify-center gap-2 bg-gray-200 text-gray-700 py-2 rounded font-bold text-xs hover:bg-gray-300 transition-colors"
                    >
                        RESET ALL UNITS
                    </button>
                    <button onClick={logout} className="w-full flex items-center justify-center gap-2 text-gray-500 hover:text-red-600 font-bold text-sm transition-colors">
                        <LogOut size={16} /> Sign Out
                    </button>
                </div>
            </div>

            {/* Map Area */}
            <div className="flex-1 relative bg-gray-200">
                <MapContainer center={[12.9716, 77.5946]} zoom={12} style={{ height: '100%', width: '100%' }}>
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    />
                    {selectedEmergency && <MapFlyTo center={[selectedEmergency.latitude, selectedEmergency.longitude]} />}

                    {/* Emergencies (Synced with Filter) */}
                    {filteredEmergencies.map(e => (
                        e.latitude && e.longitude && (
                            <Marker
                                key={e._id}
                                position={[e.latitude, e.longitude]}
                                eventHandlers={{
                                    click: () => setSelectedEmergency(e),
                                }}
                            >
                                <Popup>
                                    <div className="p-1">
                                        <strong className="text-red-600 uppercase text-xs">{e.type}</strong>
                                        <div className="font-bold text-sm">{e.user?.fullName}</div>
                                        <div className="text-xs text-gray-500">{new Date(e.createdAt).toLocaleTimeString()}</div>
                                    </div>
                                </Popup>
                            </Marker>
                        )
                    ))}

                    {/* Drivers */}
                    {drivers.map(d => (
                        d.location?.latitude && (
                            <Marker
                                key={d._id}
                                position={[d.location.latitude, d.location.longitude]}
                                icon={d.role === 'ambulance' ? ambulanceIcon : d.role === 'police' ? policeIcon : fireIcon}
                            >
                                <Popup>
                                    <div className="font-bold text-sm">{d.fullName}</div>
                                    <div className="text-xs uppercase">{d.role} Unit</div>
                                    <div className={`text-xs font-bold ${d.vehicleStatus === 'AVAILABLE' ? 'text-green-600' : 'text-red-600'}`}>
                                        {d.vehicleStatus}
                                    </div>
                                </Popup>
                            </Marker>
                        )
                    ))}

                    {/* Route Line if assigned */}
                    {selectedEmergency?.assignedDriver && drivers.find(d => d._id === selectedEmergency.assignedDriver)?.location && (
                        <Polyline
                            positions={[
                                [drivers.find(d => d._id === selectedEmergency.assignedDriver).location.latitude, drivers.find(d => d._id === selectedEmergency.assignedDriver).location.longitude],
                                [selectedEmergency.latitude, selectedEmergency.longitude]
                            ]}
                            color="blue"
                            dashArray="5, 10"
                        />
                    )}

                </MapContainer>

                {/* Floating details panel */}
                {selectedEmergency && (
                    <div className="absolute top-6 right-6 bg-white rounded-2xl shadow-2xl p-6 z-[1000] max-w-sm w-full animate-in slide-in-from-right duration-300 ring-1 ring-black/5">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <span className="text-xs font-bold bg-gray-100 px-2 py-1 rounded text-gray-500">INCIDENT DETAILS</span>
                                <h2 className="text-2xl font-black text-gray-900 mt-1">{selectedEmergency.type}</h2>
                            </div>
                            <button onClick={() => setSelectedEmergency(null)} className="text-gray-400 hover:text-gray-600">×</button>
                        </div>

                        <div className="space-y-4">
                            <div className="bg-gray-50 p-4 rounded-xl relative overflow-hidden">
                                {selectedEmergency.user?.flags > 0 && (
                                    <div className="absolute top-0 right-0 p-2">
                                        <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-xl shadow-sm">
                                            {selectedEmergency.user.flags} FAKE REPORTS
                                        </span>
                                    </div>
                                )}
                                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Reporter</p>
                                <p className="font-bold text-gray-900">{selectedEmergency.user?.fullName}</p>
                                <p className="font-mono text-sm text-gray-600">{selectedEmergency.user?.phone}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-blue-50 p-3 rounded-xl">
                                    <p className="text-xs font-bold text-blue-400 uppercase mb-1">Blood</p>
                                    <p className="font-bold text-blue-900">{selectedEmergency.user?.bloodGroup || 'N/A'}</p>
                                </div>
                                <div className="bg-red-50 p-3 rounded-xl">
                                    <p className="text-xs font-bold text-red-400 uppercase mb-1">Medical</p>
                                    <p className="font-bold text-red-900 text-sm truncate">{selectedEmergency.user?.medicalConditions || 'None'}</p>
                                </div>
                            </div>

                            {/* Driver Assignment Section */}
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                <p className="text-xs font-bold text-slate-400 uppercase mb-2">Assignment</p>
                                {selectedEmergency.assignedDriver ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                                        <span className="font-bold text-slate-700">
                                            {drivers.find(d => d._id === selectedEmergency.assignedDriver)?.fullName || 'Dispatched Unit'}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {drivers.length > 0 ? (
                                            drivers.map(d => (
                                                <div key={d._id} className="flex items-center justify-between p-2 bg-white rounded border border-slate-100">
                                                    <div className="flex items-center gap-2">
                                                        {d.role === 'ambulance' && <Siren size={16} className="text-red-500" />}
                                                        {d.role === 'police' && <Shield size={16} className="text-blue-500" />}
                                                        {d.role === 'fire' && <Flame size={16} className="text-orange-500" />}
                                                        <div className="flex flex-col">
                                                            <span className="font-medium text-sm">{d.fullName}</span>
                                                            <span className={`text-[10px] font-bold ${d.vehicleStatus === 'AVAILABLE' ? 'text-green-600' : 'text-red-600'}`}>
                                                                {d.vehicleStatus}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {d.vehicleStatus === 'AVAILABLE' ? (
                                                        <button
                                                            onClick={() => assignDriver(selectedEmergency._id, d._id)}
                                                            className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded font-bold hover:bg-green-200"
                                                        >
                                                            DISPATCH
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={async () => {
                                                                try {
                                                                    // Allow re-assigning even if busy
                                                                    assignDriver(selectedEmergency._id, d._id);
                                                                } catch (e) { alert(e.message); }
                                                            }}
                                                            className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded font-bold hover:bg-blue-200"
                                                        >
                                                            RE-ASSIGN
                                                        </button>
                                                    )}
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-slate-500 italic">No drivers found in system.</p>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2">
                                {selectedEmergency.status === 'NEW' && !selectedEmergency.assignedDriver && (
                                    <button
                                        onClick={async () => {
                                            try {
                                                await updateStatus(selectedEmergency._id, 'ACKNOWLEDGED');
                                            } catch (e) {
                                                alert("Acknowledge Failed: " + (e.response?.data?.message || e.message));
                                            }
                                        }}
                                        className="col-span-2 bg-gray-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-colors"
                                    >
                                        ACKNOWLEDGE
                                    </button>
                                )}
                                {selectedEmergency.status === 'ACKNOWLEDGED' && !selectedEmergency.assignedDriver && (
                                    <button
                                        onClick={() => updateStatus(selectedEmergency._id, 'IN_PROGRESS')}
                                        className="col-span-2 bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors"
                                    >
                                        DISPATCH UNIT
                                    </button>
                                )}
                                {selectedEmergency.status === 'IN_PROGRESS' || selectedEmergency.assignedDriver ? (
                                    <button
                                        onClick={() => updateStatus(selectedEmergency._id, 'RESOLVED')}
                                        className="col-span-2 bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition-colors"
                                    >
                                        RESOLVE
                                    </button>
                                ) : null}
                            </div>

                            <div className="flex gap-2">
                                <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${selectedEmergency.latitude},${selectedEmergency.longitude}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                                >
                                    <Map size={18} /> Map
                                </a>

                                <button
                                    onClick={() => flagUser(selectedEmergency._id)}
                                    className="flex-none bg-red-100 text-red-600 p-3 rounded-xl hover:bg-red-200 transition-colors"
                                    title="Flag as Fake Call"
                                >
                                    <AlertOctagon size={20} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
