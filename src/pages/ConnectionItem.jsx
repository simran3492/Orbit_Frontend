// src/pages/ConnectionItem.jsx (Updated)

import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../features/call/SocketContext';
import { useAuth } from '@clerk/clerk-react';
import { Phone, Video, X } from 'lucide-react';

export default function CallConnectionCard({ user, activeCallUserId, onInitiateCall, onEndCall }) {
  const navigate = useNavigate();
  const socket = useSocket();
  const { userId: selfId } = useAuth();
  const ringingAudioRef = useRef(null);

  // ▼▼ LOCAL STATE IS REMOVED ▼▼
  // const [callStatus, setCallStatus] = useState('idle');

  // ▼▼ DERIVE THE UI STATE FROM PROPS ▼▼
  const isThisCallRinging = activeCallUserId === user._id;
  const isAnotherCallActive = activeCallUserId && activeCallUserId !== user._id;

  const stopRinging = () => {
    if (ringingAudioRef.current) {
      ringingAudioRef.current.pause();
      ringingAudioRef.current.currentTime = 0;
    }
  };

  const handleCall = (callType) => {
    if (!socket || !selfId || !user._id) return;
    if (ringingAudioRef.current) ringingAudioRef.current.play();
    
    // Tell the parent component that this call is now active
    onInitiateCall(user._id);

    socket.emit('outgoing-call', { from: selfId, to: user._id, type: callType });
  };
  
  const handleCancelCall = () => {
    stopRinging();
    socket.emit('cancel-call', { to: user._id });
    
    // Tell the parent component that the call has ended
    onEndCall();
  };

  useEffect(() => {
    if (!socket) return;
    const handleCallAccepted = ({ from, callType = 'voice' }) => {
      if (from === user._id) {
        stopRinging();
        onEndCall(); // Tell parent the ringing state is over
        navigate(`/call/${callType}/${user._id}`);
      }
    };
    const handleCallRejected = ({ from }) => {
      if (from === user._id) {
        stopRinging();
        onEndCall(); // Tell parent the ringing state is over
        // You could add a temporary local 'rejected' status here if needed
      }
    };
    socket.on('call-accepted', handleCallAccepted);
    socket.on('call-rejected', handleCallRejected);
    return () => {
      stopRinging();
      socket.off('call-accepted', handleCallAccepted);
      socket.off('call-rejected', handleCallRejected);
    };
  }, [socket, navigate, user._id, onEndCall]);
  
  return (
    <div 
      className={`group flex items-center gap-4 p-4 bg-white rounded-xl shadow-sm border border-slate-200/50 transition-all duration-200 max-w-2xl ${
        isAnotherCallActive 
          ? 'opacity-50 cursor-not-allowed' 
          : 'hover:bg-slate-50'
      }`}
    >
      <audio ref={ringingAudioRef} src="/sounds/ringing.mp3" loop />
      
      {/* User Avatar and Info sections remain the same */}
      <div className="relative flex-shrink-0">
        <img src={user.profile_picture} alt={user.full_name} className="w-12 h-12 rounded-full object-cover"/>
        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></div>
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-slate-900 truncate">{user.full_name}</h3>
        <p className="text-slate-600 text-sm truncate">@{user.username}</p>
        {user.bio && (<p className="text-slate-500 text-sm truncate mt-1">{user.bio}</p>)}
      </div>

      {/* Action Buttons / Status */}
      <div className="flex items-center gap-2" style={{ minWidth: '120px', justifyContent: 'flex-end' }}>
        
        {!activeCallUserId && (
          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button onClick={() => handleCall('voice')} className="w-10 h-10 flex items-center justify-center bg-green-100 hover:bg-green-200 text-green-600 rounded-lg" title="Voice Call"><Phone className="w-4 h-4" /></button>
            <button onClick={() => handleCall('video')} className="w-10 h-10 flex items-center justify-center bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-lg" title="Video Call"><Video className="w-4 h-4" /></button>
          </div>
        )}
        
        {isThisCallRinging && (
          <div className="flex items-center gap-4">
            <span className="text-yellow-600 font-semibold animate-pulse">Ringing...</span>
            <button onClick={handleCancelCall} className="w-10 h-10 flex items-center justify-center bg-red-100 hover:bg-red-200 text-red-600 rounded-full" title="Cancel Call">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* ▼▼ CHANGE #2: Replace "Calling..." with a clearer "Busy" status ▼▼ */}
        {isAnotherCallActive && (
             <span className="text-sm text-slate-500 font-medium px-4"></span>
        )}
      </div>
    </div>
  );
}