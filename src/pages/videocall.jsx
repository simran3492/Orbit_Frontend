import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../features/call/SocketContext'; // Adjust path if needed
import { useAuth } from '@clerk/clerk-react';
import { Mic, MicOff, PhoneOff, Video, VideoOff, RotateCcw, MessageCircle } from 'lucide-react';
import api from '../api/axios';

const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

async function fetchRemoteUserInfo(userId) {
  try {
    const response = await api.get(`/api/user/${userId}`);
    return { name: response.data.full_name, profilePic: response.data.profile_picture };
  } catch (error) {
    console.error("Failed to fetch user info:", error);
    return {
      name: `User ${userId.slice(-6)}`,
      profilePic: `https://ui-avatars.com/api/?name=${userId.slice(-6)}&background=random&size=128`
    };
  }
}

export default function VideoCallPage() {
  const socket = useSocket();
  const navigate = useNavigate();
  const { userId: selfId } = useAuth();
  const { id: remoteUserId } = useParams();

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);

  const [callState, setCallState] = useState('connecting');
  const [remoteUser, setRemoteUser] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [localVideoPosition, setLocalVideoPosition] = useState('top-right'); // top-right, top-left, bottom-right, bottom-left
  const [isLocalVideoFullscreen, setIsLocalVideoFullscreen] = useState(false); // false = remote fullscreen, true = local fullscreen
  const [callStartTime, setCallStartTime] = useState(null);
  const [callDuration, setCallDuration] = useState(0);

  // Deterministically decide who will initiate the offer. This is crucial.
  const isInitiator = selfId > remoteUserId;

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
      if (callState === 'connecting' || callState === 'calling') {
        setCallStartTime(null);
        setCallDuration(0);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callState, callStartTime]);

  // ▼▼ KEY LOGIC AREA ▼▼

  const handleHangup = () => {
    // ▼▼ ADD THIS LINE ▼▼
    socket.emit('hang-up', { to: remoteUserId });

    // Your existing cleanup logic remains the same
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    navigate('/calls');
  };

  useEffect(() => {
    if (!socket || !selfId) return;

    let pc; // Use a local variable to prevent stale refs in handlers

    const startMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        return stream;
      } catch (err) {
        console.error("Media device error:", err);
        return null;
      }
    };

    const createPeerConnection = () => {
      const peerConnection = new RTCPeerConnection({ iceServers });

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc-candidate', { to: remoteUserId, candidate: event.candidate });
        }
      };
      peerConnection.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
          setCallState('connected');
          // Start call timer
          if (!callStartTime) {
            setCallStartTime(Date.now());
          }
        }
      };

      return peerConnection;
    };

    const createAndSendOffer = async () => {
      console.log("Initiator: Creating and sending offer...");
      if (!pc) return;
      localStreamRef.current.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      setCallState('calling');
      socket.emit('webrtc-offer', { to: remoteUserId, from: selfId, offer });
    };

    // Define all event handlers
    const handleOffer = async ({ offer }) => {
      if (!isInitiator && pc) {
        console.log("Callee: Received offer, creating answer...");
        localStreamRef.current.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current));
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc-answer', { to: remoteUserId, answer });
      }
    };
    const handleAnswer = async ({ answer }) => {
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        setCallState('connected');
      }
    };
    const handleCandidate = async ({ candidate }) => {
      if (pc && candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      }
    };
    const handleInitiateOffer = () => {
      if (isInitiator) {
        createAndSendOffer();
      }
    };
    const handleCallEnded = () => {
      handleHangup();
    };

    // Setup function that orchestrates the logic
    const setupCall = async () => {
      const stream = await startMedia();
      if (!stream) {
        setCallState('failed');
        return;
      }

      pc = createPeerConnection();
      peerConnectionRef.current = pc;

      // Set up all listeners first
      socket.on('webrtc-offer', handleOffer);
      socket.on('webrtc-answer', handleAnswer);
      socket.on('webrtc-candidate', handleCandidate);
      socket.on('initiate-offer', handleInitiateOffer);
      socket.on('call-ended', handleCallEnded);

      // Now, perform role-specific action
      if (isInitiator) {
        console.log("This client is the Initiator, waiting for Callee to be ready.");
      } else {
        console.log("This client is the Callee, emitting 'callee-ready'.");
        socket.emit('callee-ready', { to: remoteUserId });
      }
    };

    setupCall();

    return () => {
      // Cleanup
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      socket.off('webrtc-offer', handleOffer);
      socket.off('webrtc-answer', handleAnswer);
      socket.off('webrtc-candidate', handleCandidate);
      socket.off('initiate-offer', handleInitiateOffer);
      socket.off('call-ended', handleCallEnded);
    };
  }, [socket, selfId, remoteUserId, isInitiator, navigate]);

  const handleCallEnded = () => {
    handleHangup();
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  // New function to toggle the camera
  const toggleCamera = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsCameraOff(!isCameraOff);
    }
  };

  // Toggle local video position
  const toggleLocalVideoPosition = () => {
    const positions = ['top-right', 'top-left', 'bottom-left', 'bottom-right'];
    const currentIndex = positions.indexOf(localVideoPosition);
    const nextIndex = (currentIndex + 1) % positions.length;
    setLocalVideoPosition(positions[nextIndex]);
  };

  // Toggle between local and remote video fullscreen
  const toggleVideoView = () => {
    setIsLocalVideoFullscreen(!isLocalVideoFullscreen);
  };

  const getLocalVideoPositionClasses = () => {
    switch (localVideoPosition) {
      case 'top-left':
        return 'top-4 left-4';
      case 'top-right':
        return 'top-4 right-4';
      case 'bottom-left':
        return 'bottom-24 left-4';
      case 'bottom-right':
        return 'bottom-24 right-4';
      default:
        return 'top-4 right-4';
    }
  };

  // Format call duration to MM:SS
  const formatCallDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = () => {
    switch (callState) {
      case 'connected': return 'text-green-400';
      case 'calling': return 'text-yellow-400';
      case 'connecting': return 'text-blue-400';
      case 'failed': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="relative h-screen bg-black overflow-hidden">
      {/* Fullscreen Video - Dynamic based on toggle */}
      <div className="absolute inset-0 w-full h-full">
        <video
          ref={isLocalVideoFullscreen ? localVideoRef : remoteVideoRef}
          autoPlay
          playsInline
          muted={isLocalVideoFullscreen} // Only mute if showing local video fullscreen
          className="w-full h-full object-cover"
        />
        {/* Dark overlay for better text visibility */}
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Top Header */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/70 via-black/30 to-transparent p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-gray-600 overflow-hidden">
              {(isLocalVideoFullscreen ? null : remoteUser?.profilePic) ? (
                <img
                  src={remoteUser.profilePic}
                  alt={remoteUser.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white font-semibold bg-green-600">
                  {isLocalVideoFullscreen ? 'You' : (remoteUser?.name?.charAt(0) || '?')}
                </div>
              )}
            </div>
            <div>
              <h1 className="text-white text-lg font-medium">
                {isLocalVideoFullscreen ? 'You' : (remoteUser?.name || 'Connecting...')}
              </h1>
              <div className="flex items-center space-x-2">
                <p className={`text-sm ${getStatusColor()} capitalize`}>
                  {callState === 'connected' ? 'Connected' : callState}
                </p>
                {callState === 'connected' && callDuration > 0 && (
                  <>
                    <span className="text-gray-400 text-sm">•</span>
                    <span className="text-green-400 text-sm font-mono">
                      {formatCallDuration(callDuration)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* View Toggle Button */}
            <button
              onClick={toggleVideoView}
              className="p-3 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors"
              title={isLocalVideoFullscreen ? 'Show remote video fullscreen' : 'Show your video fullscreen'}
            >
              <RotateCcw size={20} className="text-white" />
            </button>

            {/* Message button */}
            <button className="p-3 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/60 transition-colors">
              <MessageCircle size={20} className="text-white" />
            </button>
          </div>
        </div>
      </div>

      {/* Picture in Picture Video - Dynamic based on toggle */}
      <div
        className={`absolute z-30 w-28 h-36 sm:w-32 sm:h-40 md:w-36 md:h-48 ${getLocalVideoPositionClasses()} transition-all duration-300 ease-in-out`}
      >
        <div className="relative w-full h-full rounded-xl overflow-hidden shadow-2xl border-2 border-white/20 bg-gray-800 cursor-pointer"
          onClick={toggleVideoView}>
          <video
            ref={isLocalVideoFullscreen ? remoteVideoRef : localVideoRef}
            autoPlay
            playsInline
            muted={!isLocalVideoFullscreen} // Mute local video when it's in PiP
            className="w-full h-full object-cover"
          />

          {/* Camera off overlay */}
          {((isLocalVideoFullscreen && false) || (!isLocalVideoFullscreen && isCameraOff)) && (
            <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                <VideoOff size={16} className="text-white" />
              </div>
            </div>
          )}

          {/* Status indicators */}
          <div className="absolute top-1 left-1 flex space-x-1">
            {!isLocalVideoFullscreen && isMuted && (
              <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center">
                <MicOff size={10} className="text-white" />
              </div>
            )}
          </div>

          {/* Position toggle button */}
          <button
            onClick={(e) => {
              e.stopPropagation(); // Prevent triggering the main toggle
              toggleLocalVideoPosition();
            }}
            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors"
            title="Change position"
          >
            <RotateCcw size={10} className="text-white" />
          </button>

          {/* Video label */}
          <div className="absolute bottom-1 left-1 right-1">
            <div className="px-2 py-0.5 bg-black/60 backdrop-blur-sm rounded text-center">
              <span className="text-white text-xs font-medium">
                {isLocalVideoFullscreen ? (remoteUser?.name || 'Remote') : 'You'}
              </span>
            </div>
          </div>

          {/* Tap to switch indicator */}
          <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="bg-black/60 px-2 py-1 rounded-full">
              <span className="text-white text-xs">Tap to switch</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6">
        <div className="flex items-center justify-center space-x-6">
          {/* Mute Button */}
          <button
            onClick={toggleMute}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 ${isMuted
                ? 'bg-red-500 hover:bg-red-600'
                : 'bg-gray-700/80 hover:bg-gray-600/80'
              } backdrop-blur-sm`}
          >
            {isMuted ? (
              <MicOff size={24} className="text-white" />
            ) : (
              <Mic size={24} className="text-white" />
            )}
          </button>

          {/* End Call Button */}
          <button
            onClick={handleHangup}
            className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors shadow-lg"
          >
            <PhoneOff size={28} className="text-white" />
          </button>

          {/* Camera Button */}
          <button
            onClick={toggleCamera}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 ${isCameraOff
                ? 'bg-red-500 hover:bg-red-600'
                : 'bg-gray-700/80 hover:bg-gray-600/80'
              } backdrop-blur-sm`}
          >
            {isCameraOff ? (
              <VideoOff size={24} className="text-white" />
            ) : (
              <Video size={24} className="text-white" />
            )}
          </button>
        </div>

        {/* Call Duration - Center Bottom */}
        {callState === 'connected' && callDuration > 0 && (
          <div className="flex justify-center mt-2">
            <div className="px-4 py-2 bg-black/50 backdrop-blur-sm rounded-full border border-white/10">
              <span className="text-white text-lg font-mono font-medium">
                {formatCallDuration(callDuration)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Connection Status Overlay */}
      {callState !== 'connected' && (
        <div className="absolute inset-0 z-10 bg-black/60 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
            <h2 className="text-white text-xl font-medium mb-2">
              {callState === 'calling' ? 'Calling...' : 'Connecting...'}
            </h2>
            <p className="text-gray-300">
              {remoteUser?.name ? `Connecting to ${remoteUser.name}` : 'Please wait'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}