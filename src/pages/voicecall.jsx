import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../features/call/SocketContext'; // Adjust path if needed
import { useAuth } from '@clerk/clerk-react';
import { ArrowLeft, Phone, Mic, MicOff, PhoneOff, Volume2, VolumeX, MessageCircle, MoreVertical } from 'lucide-react';
import api from '../api/axios';

const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

// In VoiceCallPage.jsx
async function fetchRemoteUserInfo(userId) {
  try {
    // Use the imported Axios instance to make the GET request
    const response = await api.get(`/api/user/${userId}`);
    
    // With Axios, the response data is directly in the `data` property
    const userData = response.data;
    
    return { name: userData.full_name, profilePic: userData.profile_picture };

  } catch (error) {
    console.error("Failed to fetch user info:", error);
    // Return placeholder data as a fallback
    return {
      name: `User ${userId.slice(-6)}`,
      profilePic: `https://ui-avatars.com/api/?name=${userId.slice(-6)}&background=random&size=128`
    };
  }
}

export default function VoiceCallPage() {
  const socket = useSocket();
  const navigate = useNavigate();
  const { userId: selfId } = useAuth();
  const { id: remoteUserId } = useParams();

  const remoteAudioRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);

  const [callState, setCallState] = useState('calling'); // Start in 'calling' state
  const [incomingOffer, setIncomingOffer] = useState(null);
  const [remoteUser, setRemoteUser] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [callStartTime, setCallStartTime] = useState(null);
  const [callDuration, setCallDuration] = useState(0);

  // Fetch remote user's info on component mount
  useEffect(() => {
    fetchRemoteUserInfo(remoteUserId).then(setRemoteUser);
  }, [remoteUserId]);

  // Timer effect - starts when call connects
  useEffect(() => {
    let interval = null;
    
    if (callState === 'connected') {
      if (!callStartTime) {
        setCallStartTime(Date.now());
      }
      interval = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - (callStartTime || Date.now())) / 1000));
      }, 1000);
    } else {
      if (callState === 'calling' || callState === 'receiving') {
        setCallStartTime(null);
        setCallDuration(0);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callState, callStartTime]);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc-candidate', { to: remoteUserId, candidate: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      // Set the audio stream to the hidden audio element
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = event.streams[0];
        setCallState('connected');
        if (!callStartTime) {
          setCallStartTime(Date.now());
        }
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    peerConnectionRef.current = pc;
    return pc;
  }, [socket, remoteUserId, callStartTime]);

  const handleHangup = useCallback(() => {
    socket.emit('hang-up', { to: remoteUserId });

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    navigate('/calls');
  }, [socket, remoteUserId, navigate]);

  // Effect to automatically initiate the call
  useEffect(() => {
    if (callState === 'calling' && selfId && remoteUserId) {
      handleCall();
    }
  }, [callState, selfId, remoteUserId]);
  
  useEffect(() => {
    if (!socket) return;

    const handleOffer = ({ from, offer }) => {
      if (from === remoteUserId) {
        setIncomingOffer(offer);
        setCallState('receiving');
      }
    };
    const handleAnswer = async ({ answer }) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };
    const handleCandidate = async ({ candidate }) => {
      if (peerConnectionRef.current && candidate) {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    };

    // ▼▼ ADD THIS HANDLER AND LISTENER ▼▼
    const handleCallEnded = () => {
      handleHangup();
    };

    socket.on('webrtc-offer', handleOffer);
    socket.on('webrtc-answer', handleAnswer);
    socket.on('webrtc-candidate', handleCandidate);
    socket.on('call-ended', handleCallEnded); // Listen for the hang-up signal

    return () => {
      socket.off('webrtc-offer', handleOffer);
      socket.off('webrtc-answer', handleAnswer);
      socket.off('webrtc-candidate', handleCandidate);
      socket.off('call-ended', handleCallEnded); // Cleanup the listener
    };
  }, [socket, remoteUserId, handleHangup]);

  const startAudio = async () => {
    try {
      // Only request audio
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      return stream;
    } catch (err) {
      console.error("Microphone error:", err);
      return null;
    }
  };

  const handleCall = async () => {
    const stream = await startAudio();
    if (!stream) return; // Exit if user denies microphone access
    
    const pc = createPeerConnection();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    
    socket.emit('webrtc-offer', { to: remoteUserId, from: selfId, offer });
  };

  const handleAccept = async () => {
    if (!incomingOffer) return;
    
    const stream = await startAudio();
    if (!stream) return;
    
    const pc = createPeerConnection();
    await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    
    socket.emit('webrtc-answer', { to: remoteUserId, answer });
    setCallState('connected');
    setIncomingOffer(null);
  };

  const handleReject = () => {
    setIncomingOffer(null);
    setCallState('idle');
    navigate('/calls');
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleSpeaker = () => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = isSpeakerOn;
      setIsSpeakerOn(!isSpeakerOn);
    }
  };

  // Format call duration to MM:SS
  const formatCallDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusText = () => {
    switch (callState) {
      case 'calling': return 'Calling...';
      case 'connected': return formatCallDuration(callDuration);
      case 'receiving': return 'Incoming call...';
      default: return 'Connecting...';
    }
  };

  return (
    <div className="h-screen bg-gray-900 text-white flex flex-col">
      {/* Hidden audio element to play remote stream */}
      <audio ref={remoteAudioRef} autoPlay />

      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-gray-800/90 backdrop-blur-sm border-b border-gray-700/50">
        <button 
          onClick={() => navigate('/calls')} 
          className="p-2 hover:bg-gray-700 rounded-full transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        
        <div className="flex items-center space-x-3">
          <div className="text-center">
            <h1 className="text-lg font-medium">{remoteUser?.name || 'Loading...'}</h1>
            <p className="text-sm text-gray-300">{getStatusText()}</p>
          </div>
        </div>

        <button className="p-2 hover:bg-gray-700 rounded-full transition-colors">
          <MoreVertical size={24} />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        {/* Profile Image */}
        <div className="relative mb-8">
          <div className={`w-48 h-48 rounded-full overflow-hidden border-4 ${
            callState === 'connected' ? 'border-green-400' : 
            callState === 'calling' ? 'border-yellow-400' : 
            'border-gray-500'
          } transition-colors duration-300`}>
            {remoteUser?.profilePic ? (
              <img
                src={remoteUser.profilePic}
                alt={remoteUser?.name || 'Remote User'}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl font-bold bg-gray-600">
                {remoteUser?.name?.charAt(0) || '?'}
              </div>
            )}
          </div>
          
          {/* Audio visualization dots */}
          {callState === 'connected' && !isMuted && (
            <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-1">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="w-2 h-2 bg-green-400 rounded-full animate-pulse"
                  style={{
                    animationDelay: `${i * 0.2}s`,
                    animationDuration: '1s'
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Call Status */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-light mb-2">{remoteUser?.name || 'Loading...'}</h2>
          <p className={`text-lg ${
            callState === 'connected' ? 'text-green-400' : 
            callState === 'calling' ? 'text-yellow-400' : 
            'text-gray-400'
          }`}>
            {getStatusText()}
          </p>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="p-8">
        <div className="flex items-center justify-center space-x-8">
          {/* Speaker Button */}
          <button
            onClick={toggleSpeaker}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
              isSpeakerOn 
                ? 'bg-green-600 hover:bg-green-700' 
                : 'bg-gray-600 hover:bg-gray-700'
            }`}
          >
            {isSpeakerOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
          </button>

          {/* Mute Button */}
          <button
            onClick={toggleMute}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
              isMuted 
                ? 'bg-red-600 hover:bg-red-700' 
                : 'bg-gray-600 hover:bg-gray-700'
            }`}
          >
            {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
          </button>

          {/* End Call Button */}
          <button
            onClick={handleHangup}
            className="w-20 h-20 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center transition-all transform hover:scale-105"
          >
            <PhoneOff size={28} />
          </button>

          {/* Message Button */}
          <button className="w-16 h-16 rounded-full bg-gray-600 hover:bg-gray-700 flex items-center justify-center transition-all">
            <MessageCircle size={24} />
          </button>

          {/* Add Contact/More Button */}
          <button className="w-16 h-16 rounded-full bg-gray-600 hover:bg-gray-700 flex items-center justify-center transition-all">
            <MoreVertical size={24} />
          </button>
        </div>
      </div>

      {/* Incoming Call Modal */}
      {callState === 'receiving' && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-gray-800 p-8 rounded-3xl text-center max-w-sm w-full mx-4 border border-gray-700">
            {/* Profile Image */}
            <div className="w-32 h-32 mx-auto mb-6 rounded-full overflow-hidden border-4 border-gray-600">
              {remoteUser?.profilePic ? (
                <img
                  src={remoteUser.profilePic}
                  alt={remoteUser?.name || 'Remote User'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-bold bg-gray-600">
                  {remoteUser?.name?.charAt(0) || '?'}
                </div>
              )}
            </div>

            <h2 className="text-2xl font-medium mb-2">{remoteUser?.name || 'Unknown Caller'}</h2>
            <p className="text-gray-400 mb-8">Incoming voice call</p>
            
            {/* Action Buttons */}
            <div className="flex justify-center space-x-8">
              <button 
                onClick={handleReject} 
                className="w-16 h-16 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center transition-all"
              >
                <PhoneOff size={24} />
              </button>
              
              <button 
                onClick={handleAccept} 
                className="w-16 h-16 bg-green-600 hover:bg-green-700 rounded-full flex items-center justify-center transition-all"
              >
                <Phone size={24} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}