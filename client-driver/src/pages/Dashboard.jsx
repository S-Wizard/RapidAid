import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';
import { MapContainer, TileLayer, Marker, Popup, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { LogOut, Navigation, Radio, AlertTriangle, Shield, CheckCircle } from 'lucide-react';
import L from 'leaflet';
// Removed legacy routing machine imports for stability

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
    transports: ['websocket', 'polling'],
    reconnectionCodes: [1000, 4001],
});

// Custom Ambulance Icon
const ambulanceIcon = L.divIcon({
    className: 'custom-icon',
    html: `<div style="background-color: white; border-radius: 50%; padding: 4px; border: 3px solid #ef4444; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);">
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2h4"/><path d="M12 18v3"/><path d="M4 11h16"/><path d="M12 2v2"/><path d="M12 22"/><path d="M5.5 11l-1.5 5h16l-1.5-5"/></svg>
           </div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
});

// Helper to auto-center map (Only on initial load or assignment)
const RecenterMap = ({ center, assignment }) => {
    const map = useMap();
    const hasCentered = useRef(false);

    useEffect(() => {
        if (center && !hasCentered.current) {
            map.setView([center.lat, center.lng], 16, { animate: false });
            hasCentered.current = true;
        }
    }, [center, map]);

    // Reset centering flag when assignment changes
    useEffect(() => {
        hasCentered.current = false;
    }, [assignment]);

    return null;
};

const Dashboard = () => {
    const { driver, logout } = useAuth();
    const [assignment, setAssignment] = useState(null);
    const [status, setStatus] = useState('AVAILABLE'); // AVAILABLE, BUSY
    const [myLocation, setMyLocation] = useState(null);
    const [isConnected, setIsConnected] = useState(socket.connected);

    useEffect(() => {
        const onConnect = () => setIsConnected(true);
        const onDisconnect = () => setIsConnected(false);

        // Force check if already connected
        if (socket.connected) setIsConnected(true);

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);

        fetchAssignment();

        socket.on('newEmergency', () => {
            // Check if this new emergency is irrelevant or assigned to us?
            // Actually, best to just fetch assignment to be sure.
            // A delay here helps waiting for server DB consistency
            setTimeout(fetchAssignment, 500);
        });

        socket.on('emergencyStatusUpdate', (data) => {
            if (assignment && data._id === assignment._id) {
                setAssignment(data);
                if (data.status === 'RESOLVED') {
                    setAssignment(null);
                    setStatus('AVAILABLE');
                    // Reset to base
                    setMyLocation({ lat: 20.5937, lng: 78.9629 });
                }
            } else if (!assignment && data.assignedDriver && driver && (data.assignedDriver === driver.id || data.assignedDriver._id === driver.id)) {
                // Assigned to us!
                fetchAssignment();
            }
        });

        // Reset Event
        socket.on('driverLocationUpdate', (d) => {
            if (d._id === driver?._id && d.vehicleStatus === 'AVAILABLE') {
                setAssignment(null);
                setStatus('AVAILABLE');
                setMyLocation({ lat: 12.9716, lng: 77.5946 });
            }
        });

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('newEmergency');
            socket.off('emergencyStatusUpdate');
            socket.off('driverLocationUpdate');
        };
    }, [assignment, driver]);

    // Helper to get random point within ~1.5km
    const getRandomNearby = (lat, lng) => {
        const r = 0.005; // Reduced to ~500m as requested
        return {
            lat: lat + (Math.random() - 0.5) * r,
            lng: lng + (Math.random() - 0.5) * r
        };
    };

    const startLocationTracking = () => {
        // Handled by effects now
    };

    // Animation Effect
    useEffect(() => {
        let interval;
        if (assignment && assignment.status === 'IN_PROGRESS' && myLocation) {
            interval = setInterval(() => {
                setMyLocation(prev => {
                    const targetLat = assignment.latitude;
                    const targetLng = assignment.longitude;

                    // Move 1% closer each tick (fast demo speed)
                    // If very close, snap to it
                    if (Math.abs(targetLat - prev.lat) < 0.0001 && Math.abs(targetLng - prev.lng) < 0.0001) {
                        return { lat: targetLat, lng: targetLng };
                    }

                    const speed = 0.01;
                    const newLat = prev.lat + (targetLat - prev.lat) * speed;
                    const newLng = prev.lng + (targetLng - prev.lng) * speed;

                    return { lat: newLat, lng: newLng };
                });
            }, 100);
        }
        return () => clearInterval(interval);
    }, [assignment]);

    // Sync location to server every 2s if moving
    useEffect(() => {
        if (!assignment || assignment.status !== 'IN_PROGRESS' || !myLocation) return;

        const timeout = setTimeout(() => {
            axios.patch('/api/driver/location', {
                latitude: myLocation.lat,
                longitude: myLocation.lng
            }).catch(e => console.error('Loc sync failed', e));
        }, 2000);

        return () => clearTimeout(timeout);
    }, [myLocation, assignment]);

    const fetchAssignment = async () => {
        try {
            const res = await axios.get('/api/driver/assigned');
            if (res.data) {
                setAssignment(res.data);
                setStatus('BUSY');

                // DEMO MODE: "Short Distance" Logic with STABILITY
                // Glitch Fix: Only teleport if we are far away (initial load).
                // If we are already nearby (animation running), then DO NOT teleport, 
                // so the car doesn't jump around randomly.
                const isFar = !myLocation || Math.abs(myLocation.lat - res.data.latitude) > 0.02;

                if (isFar) {
                    const nearby = getRandomNearby(res.data.latitude, res.data.longitude);
                    setMyLocation(nearby);
                }

                // DISABLED SYNC as requested ("Keep Separate") to prevent network jitters
                // axios.patch('/api/driver/location', ...); 
            } else {
                setAssignment(null);
                setStatus('AVAILABLE');
                // Default Base
                if (!myLocation) setMyLocation({ lat: 20.5937, lng: 78.9629 });
            }
        } catch (error) {
            console.error(error);
        }
    };

    const updateStatus = async (newStatus) => {
        if (!assignment) return;
        try {
            await axios.patch(`/api/emergency/${assignment._id}/status`, { status: newStatus });
            // Ideally socket updates this, but let's manual fetch to be sure
            await fetchAssignment();
        } catch (err) {
            console.error(err);
            alert('Status Update Failed: ' + (err.response?.data?.message || err.message));
        }
    };

    const requestBackup = async () => {
        if (!assignment || !confirm('Request Backup? This will unassign you and alert dispatch.')) return;
        try {
            await axios.post('/api/driver/backup', { emergencyId: assignment._id });
            setAssignment(null);
            setStatus('AVAILABLE');
        } catch (err) {
            console.error(err);
        }
    };

    const markFake = async () => {
        if (!assignment) return;
        try {
            if (confirm('Report user for FAKE emergency?')) {
                await axios.post(`/api/emergency/${assignment._id}/flag`);
                // Auto resolve?
                await updateStatus('RESOLVED');
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 text-slate-900 flex flex-col">
            <header className="bg-white border-b border-red-100 p-4 flex justify-between items-center shadow-sm z-20">
                <div className="flex items-center gap-3">
                    <div className="bg-red-600 p-2 rounded-lg text-white">
                        <Radio size={24} className="animate-pulse" />
                    </div>
                    <div>
                        <h1 className="font-bold text-lg leading-tight uppercase tracking-wider text-slate-800">Dispatch<span className="text-red-600">Net</span></h1>
                        <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${status === 'AVAILABLE' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                            <span className="text-xs text-slate-500 font-mono">{status}</span>
                        </div>
                    </div>
                </div>
                <button onClick={logout} className="p-2 bg-red-50 text-red-600 rounded-full hover:bg-red-100">
                    <LogOut size={20} />
                </button>
            </header>

            {!isConnected && (
                <div className="bg-red-600 text-white text-center text-xs font-bold py-1 animate-pulse">
                    ⚠ DISCONNECTED FROM SERVER
                </div>
            )}

            {/* Content Area */}
            <main className="flex-1 relative">
                {myLocation ? (
                    <div className="absolute inset-0 z-0">
                        {/* Static Center to prevent re-render wobbles */}
                        <MapContainer center={[12.9716, 77.5946]} zoom={16} style={{ height: '100%', width: '100%' }}>
                            <TileLayer
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            />

                            {/* Auto-follow the ambulance (Once) */}
                            <RecenterMap center={myLocation} assignment={assignment} />

                            <Marker position={[myLocation.lat, myLocation.lng]} icon={ambulanceIcon} zIndexOffset={1000}>
                                <Popup>YOUR UNIT</Popup>
                            </Marker>

                            {assignment && (
                                <>
                                    <Marker position={[assignment.latitude, assignment.longitude]}>
                                        <Popup className="text-black">
                                            <strong>{assignment.type} Incident</strong><br />
                                            {assignment.user?.fullName}
                                        </Popup>
                                    </Marker>
                                    {/* Direct 'Imaginary' Route Line */}
                                    <Polyline
                                        positions={[
                                            [myLocation.lat, myLocation.lng],
                                            [assignment.latitude, assignment.longitude]
                                        ]}
                                        pathOptions={{ color: '#3b82f6', dashArray: '10, 10', weight: 4, opacity: 0.8 }}
                                    />
                                </>
                            )}
                        </MapContainer>
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-center">
                            <Navigation size={48} className="mx-auto mb-4 animate-spin text-red-500" />
                            <p className="text-slate-500 font-medium">Acquiring GPS Signal...</p>
                        </div>
                    </div>
                )
                }

                {/* Assignment Overlay */}
                {
                    assignment && (
                        <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-red-100 p-6 rounded-t-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] z-[1000]">
                            <div className="max-w-xl mx-auto">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <span className="bg-red-600 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider animate-pulse">
                                            PRIORITY 1
                                        </span>
                                        <h2 className="text-2xl font-black mt-1 text-slate-900">{assignment.type.toUpperCase()}</h2>
                                        <p className="text-slate-500 text-sm">{assignment.user?.fullName} • {assignment.user?.phone}</p>
                                        <p className="text-slate-600 text-xs mt-1">
                                            Medical: <span className="text-slate-800 font-medium">{assignment.user?.medicalConditions || 'None'}</span>
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-3xl font-mono font-bold text-red-600">2.4<span className="text-sm text-slate-400">km</span></p>
                                        <p className="text-xs text-slate-400">EST. ARRIVAL 5 MIN</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 mb-3">
                                    <button className="bg-red-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-700 active:scale-95 transition-all shadow-lg shadow-red-200"
                                        onClick={() => updateStatus(assignment.status === 'ACKNOWLEDGED' ? 'IN_PROGRESS' : 'RESOLVED')}
                                    >
                                        <Navigation size={20} />
                                        {assignment.status === 'ACKNOWLEDGED' ? 'START NAVIGATION' : 'MARK RESOLVED'}
                                    </button>

                                    {assignment.status !== 'RESOLVED' && (
                                        <button
                                            onClick={markFake}
                                            className="bg-white text-slate-500 border-2 border-slate-200 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:border-slate-300 hover:text-slate-700 active:scale-95 transition-all"
                                        >
                                            <Shield size={20} />
                                            FLAG FAKE
                                        </button>
                                    )}
                                </div>

                                <button
                                    onClick={requestBackup}
                                    className="w-full py-2 text-xs font-bold text-yellow-500 uppercase tracking-widest hover:text-yellow-400"
                                >
                                    <AlertTriangle size={12} className="inline mr-1" /> Request Backup Unit
                                </button>
                            </div>
                        </div>
                    )
                }

                {
                    !assignment && (
                        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur px-6 py-3 rounded-full border border-red-100 shadow-xl flex items-center gap-3">
                            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                            <span className="text-xs font-bold tracking-widest text-slate-500">SCANNING FOR INCIDENTS...</span>
                        </div>
                    )
                }

                {/* Simulation Reset for Demo */}
                {
                    !assignment && (
                        <button
                            onClick={async () => {
                                if (confirm('Reset Simulation? This will clear your assignments and move you to Base.')) {
                                    try {
                                        await axios.post('/api/driver/reset');
                                        window.location.reload();
                                    } catch (e) {
                                        alert('Reset Failed: ' + (e.response?.data?.message || e.message || 'Server likely needs restart'));
                                        console.error(e);
                                    }
                                }
                            }}
                            className="absolute bottom-4 left-4 bg-white text-slate-400 border border-slate-200 text-xs px-2 py-1 rounded opacity-50 hover:opacity-100 hover:text-red-500 hover:border-red-200 transition-all font-bold tracking-tight shadow-sm"
                        >
                            RESET SIMULATION
                        </button>
                    )
                }
            </main >
        </div >
    );
};

export default Dashboard;
