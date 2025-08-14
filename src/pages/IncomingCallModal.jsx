import React, { useEffect, useState, useRef } from 'react';
import { useSocket } from '../features/call/SocketContext'; // Adjust path if needed
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { Phone, PhoneOff, Video, Mic } from 'lucide-react';
import api from '../api/axios'; // Assuming you have a pre-configured axios instance

async function fetchUserDetails(userId) {
    try {
        const response = await api.get(`/api/user/${userId}`);
        return response.data;
    } catch (error) {
        console.error("Failed to fetch user details:", error);
        // Return placeholder data as a fallback if the API fails
        return {
            full_name: `User ${userId.slice(5, 12)}`,
            profile_picture: `https://ui-avatars.com/api/?name=${userId}&background=random`,
        };
    }
}

export default function IncomingCallModal() {
    const socket = useSocket();
    const navigate = useNavigate();
    const { userId: selfId } = useAuth();

    // This state will hold the full details of the person calling
    const [caller, setCaller] = useState(null); // e.g., { id, type, name, profilePic }

    // A ref for the notification audio element
    const notificationAudioRef = useRef(null);

    useEffect(() => {
        if (!socket) return;

        const handleIncomingCall = async ({ from, type = 'voice' }) => {
            // Play the notification sound when a call comes in
            if (notificationAudioRef.current) {
                notificationAudioRef.current.play().catch(error => {
                    console.log("Audio autoplay was prevented by the browser:", error);
                });
            }

            // Fetch the caller's profile information
            try {
                const userDetails = await fetchUserDetails(from);
                setCaller({
                    id: from,
                    type: type,
                    name: userDetails.full_name,
                    profilePic: userDetails.profile_picture,
                });
            } catch (error) {
                // Use placeholder info if the fetch fails
                setCaller({ id: from, type: type, name: `User ${from.slice(5, 12)}` });
            }
        };
        
        const handleCallCanceled = () => {
            // Hide the modal by clearing the caller state
            setCaller(null);
        };

        socket.on('incoming-call', handleIncomingCall);
        socket.on('call-canceled', handleCallCanceled);

        // Cleanup the listener when the component is unmounted
        return () => {
            socket.off('incoming-call', handleIncomingCall);
            socket.off('call-canceled', handleCallCanceled);
        };
    }, [socket]);

    /**
     * Stops the notification sound.
     */
    const stopNotificationSound = () => {
        if (notificationAudioRef.current) {
            notificationAudioRef.current.pause();
            notificationAudioRef.current.currentTime = 0;
        }
    };

    const handleAccept = () => {
        if (!caller || !selfId) return;

        stopNotificationSound();

        // Send a complete payload back to the caller
        socket.emit('call-accepted', {
            from: selfId,
            to: caller.id,
            callType: caller.type
        });

        // Navigate to the correct call page (voice or video)
        navigate(`/call/${caller.type}/${caller.id}`);
        setCaller(null); // Hide the modal
    };

    const handleDecline = () => {
        if (!caller) return;

        stopNotificationSound();

        socket.emit('call-rejected', { from: selfId, to: caller.id });
        setCaller(null); // Hide the modal
    };

    // If there's no incoming call, render nothing
    if (!caller) return null;

    return (
        <div className="fixed inset-0 bg-black/80 flex justify-center items-center z-50 backdrop-blur-md">
            {/* Hidden audio element for the notification sound */}
            <audio ref={notificationAudioRef} src="/sound/ringtone.m4a" loop />

            {/* Main Modal */}
            <div className="bg-gray-900 rounded-3xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden border border-gray-700">
                {/* Header */}
                <div className="bg-gray-800/50 px-6 py-4 text-center border-b border-gray-700/50">
                    <div className="flex items-center justify-center space-x-2 mb-2">
                        {caller.type === 'video' ? (
                            <Video size={20} className="text-green-400" />
                        ) : (
                            <Phone size={20} className="text-green-400" />
                        )}
                        <span className="text-green-400 font-medium text-sm uppercase tracking-wide">
                            Incoming {caller.type} call
                        </span>
                    </div>
                </div>

                {/* Profile Section */}
                <div className="px-8 py-10 text-center text-white">
                    {/* Profile Image with Animation */}
                    <div className="relative mb-6">
                        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-green-400 to-blue-500 animate-ping opacity-20"></div>
                        <div className="relative w-32 h-32 mx-auto rounded-full overflow-hidden border-4 border-green-400/50 shadow-xl">
                            <img
                                src={caller.profilePic || `https://ui-avatars.com/api/?name=${caller.name}&background=random`}
                                alt={caller.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                    e.target.src = `https://ui-avatars.com/api/?name=${caller.name}&background=random&size=128`;
                                }}
                            />
                        </div>
                        
                        {/* Pulse animation rings */}
                        <div className="absolute inset-0 rounded-full border-2 border-green-400/30 animate-pulse"></div>
                        <div className="absolute -inset-2 rounded-full border border-green-400/20 animate-pulse" style={{animationDelay: '0.5s'}}></div>
                    </div>

                    {/* Caller Name */}
                    <h2 className="text-2xl font-semibold mb-2 text-white">
                        {caller.name || 'Unknown Caller'}
                    </h2>
                    
                    {/* Status */}
                    <div className="flex items-center justify-center space-x-2 text-gray-300">
                        <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                        </div>
                        <span className="text-sm">Ringing...</span>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="px-8 pb-8">
                    <div className="flex justify-center items-center space-x-12">
                        {/* Decline Button */}
                        <button 
                            onClick={handleDecline}
                            className="group relative w-20 h-20 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-110 active:scale-95 shadow-lg shadow-red-500/30"
                            aria-label="Decline call"
                        >
                            <PhoneOff size={28} className="text-white" />
                            <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent rounded-full pointer-events-none"></div>
                        </button>

                        {/* Accept Button */}
                        <button 
                            onClick={handleAccept}
                            className="group relative w-20 h-20 bg-green-600 hover:bg-green-700 rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-110 active:scale-95 shadow-lg shadow-green-500/30"
                            aria-label="Accept call"
                        >
                            {caller.type === 'video' ? (
                                <Video size={28} className="text-white" />
                            ) : (
                                <Phone size={28} className="text-white" />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent rounded-full pointer-events-none"></div>
                        </button>
                    </div>
                    
                    {/* Button Labels */}
                    <div className="flex justify-center items-center space-x-12 mt-4">
                        <span className="text-red-400 text-sm font-medium w-20 text-center">Decline</span>
                        <span className="text-green-400 text-sm font-medium w-20 text-center">Accept</span>
                    </div>
                </div>
            </div>

            {/* Background decorative elements */}
            <div className="absolute top-20 left-20 w-32 h-32 bg-green-400/5 rounded-full animate-pulse"></div>
            <div className="absolute bottom-20 right-20 w-24 h-24 bg-blue-400/5 rounded-full animate-pulse" style={{animationDelay: '1s'}}></div>
            <div className="absolute top-1/2 left-10 w-16 h-16 bg-purple-400/5 rounded-full animate-pulse" style={{animationDelay: '2s'}}></div>
        </div>
    );
}