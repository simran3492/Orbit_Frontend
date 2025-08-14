import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../features/call/SocketContext';
import { useAuth } from '@clerk/clerk-react';
import { 
  Mic, 
  MicOff, 
  PhoneOff, 
  Video, 
  VideoOff, 
  SkipForward,
  Settings,
  Maximize,
  Minimize,
  Users,
  Wifi,
  WifiOff
} from 'lucide-react';
import api from '../api/axios';

const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];

async function fetchRemoteUserInfo(userId) {
  try {
    const response = await api.get(`/api/user/${userId}`);
    return { 
      name: response.data.full_name, 
      profilePic: response.data.profile_picture,
      isOnline: true
    };
  } catch (error) {
    console.error("Failed to fetch user info:", error);
    return { name: `User ${userId.slice(-6)}`, isOnline: false };
  }
}

export default function RandomCallPage() {
  const socket = useSocket();
  const navigate = useNavigate();
  const { userId: selfId } = useAuth();

  const [partnerId, setPartnerId] = useState(null);
  const [isInitiator, setIsInitiator] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [connectionQuality, setConnectionQuality] = useState('good');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [isSearching, setIsSearching] = useState(true);
  const [isInPool, setIsInPool] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const callStartTimeRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const isCleaningUpRef = useRef(false);

  const [callState, setCallState] = useState('searching');
  const [remoteUser, setRemoteUser] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  // Format call duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Auto-hide controls after 3 seconds of inactivity
  const resetControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    setShowControls(true);
    if (callState === 'connected') {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, [callState]);

  // Monitor connection quality
  const monitorConnectionQuality = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.getStats().then(stats => {
        stats.forEach(report => {
          if (report.type === 'candidate-pair' && report.state === 'succeeded') {
            const rtt = report.currentRoundTripTime;
            if (rtt < 0.1) {
              setConnectionQuality('good');
            } else if (rtt < 0.3) {
              setConnectionQuality('fair');
            } else {
              setConnectionQuality('poor');
            }
          }
        });
      });
    }
  }, []);

  // Improved cleanup function
  const cleanupCall = useCallback(() => {
    console.log('Cleaning up call...');
    isCleaningUpRef.current = true;

    // Stop local media streams
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        console.log('Stopping track:', track.kind);
        track.stop();
      });
      localStreamRef.current = null;
    }

    // Clear local video
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    // Clear remote video
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    // Clear timeouts
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
      controlsTimeoutRef.current = null;
    }

    isCleaningUpRef.current = false;
  }, []);

  // Update call duration every second
  useEffect(() => {
    let interval;
    if (callState === 'connected' && callStartTimeRef.current) {
      interval = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartTimeRef.current) / 1000));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callState]);

  // Monitor connection quality every 5 seconds
  useEffect(() => {
    let interval;
    if (callState === 'connected') {
      interval = setInterval(monitorConnectionQuality, 5000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callState, monitorConnectionQuality]);

  // Start searching for random partner on component mount
  useEffect(() => {
    if (socket && selfId && !partnerId && !isInPool && !isSkipping) {
      console.log('Starting random call search...');
      setCallState('searching');
      setIsSearching(true);
      setIsInPool(true);
      socket.emit('join-random-pool', { userId: selfId });
    }
  }, [socket, selfId, partnerId, isInPool, isSkipping]);

  const handleHangup = useCallback(() => {
    console.log('Hanging up call');
    
    // Prevent multiple hangup calls
    if (isCleaningUpRef.current) return;
    
    if (partnerId) {
      socket.emit('hang-up', { to: partnerId });
    }
    
    // Leave random pool
    if (isInPool) {
      socket.emit('leave-random-pool', { userId: selfId });
      setIsInPool(false);
    }
    
    // Clean up everything
    cleanupCall();
    
    // Reset states
    setPartnerId(null);
    setRemoteUser(null);
    setIsInitiator(false);
    setCallState('ended');
    setIsSearching(false);
    setIsSkipping(false);
    
    // Navigate back
    navigate('/calls');
  }, [socket, partnerId, selfId, isInPool, navigate, cleanupCall]);

  const handleSkip = useCallback(() => {
    console.log('Skipping partner');
    
    // Prevent multiple skip calls
    if (isSkipping || isCleaningUpRef.current) {
      console.log('Skip already in progress, ignoring...');
      return;
    }
    
    setIsSkipping(true);
    
    // Notify partner before cleanup
    if (partnerId) {
      socket.emit('skip-partner', { to: partnerId });
    }
    
    // Clean up current call
    cleanupCall();
    
    // Reset states for new search
    setCallState('searching');
    setIsSearching(true);
    setIsReconnecting(false);
    setPartnerId(null);
    setRemoteUser(null);
    setIsInitiator(false);
    setCallDuration(0);
    setIsMuted(false);
    setIsCameraOff(false);
    
    // Leave current pool and rejoin after delay
    if (isInPool) {
      socket.emit('leave-random-pool', { userId: selfId });
    }
    
    setIsInPool(false);
    
    // Rejoin pool after a short delay to avoid race conditions
    setTimeout(() => {
      if (!isCleaningUpRef.current) {
        console.log('Rejoining pool after skip...');
        setIsInPool(true);
        setIsSkipping(false);
        socket.emit('join-random-pool', { userId: selfId });
      }
    }, 1000);
  }, [socket, partnerId, selfId, isInPool, isSkipping, cleanupCall]);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleMouseMove = () => {
    resetControlsTimeout();
  };

  // Main WebRTC effect
  useEffect(() => {
    if (!socket || !selfId || !partnerId || isSkipping) return;

    let pc;

    const startMedia = async () => {
      try {
        // Stop existing stream if any
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => track.stop());
        }

        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 }
          }, 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          } 
        });
        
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
      peerConnectionRef.current = peerConnection;

      peerConnection.onicecandidate = (event) => {
        if (event.candidate && partnerId) {
          socket.emit('webrtc-candidate', { to: partnerId, candidate: event.candidate });
        }
      };

      peerConnection.ontrack = (event) => {
        console.log('Received remote track');
        if (remoteVideoRef.current && !isSkipping) {
          remoteVideoRef.current.srcObject = event.streams[0];
          setCallState('connected');
          callStartTimeRef.current = Date.now();
          setIsReconnecting(false);
        }
      };

      peerConnection.onconnectionstatechange = () => {
        console.log('Connection state changed:', peerConnection.connectionState);
        if (peerConnection.connectionState === 'disconnected' || 
            peerConnection.connectionState === 'failed') {
          setIsReconnecting(true);
        } else if (peerConnection.connectionState === 'connected') {
          setIsReconnecting(false);
        }
      };

      return peerConnection;
    };

    const createAndSendOffer = async () => {
      console.log("Initiator: Creating and sending offer...");
      if (!pc || !localStreamRef.current) return;
      
      localStreamRef.current.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      setCallState('calling');
      socket.emit('webrtc-offer', { to: partnerId, from: selfId, offer });
    };

    const handleOffer = async ({ offer }) => {
      if (!isInitiator && pc && !isSkipping) {
        console.log("Callee: Received offer, creating answer...");
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current));
        }
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc-answer', { to: partnerId, answer });
      }
    };

    const handleAnswer = async ({ answer }) => {
      if (isInitiator && pc && !isSkipping) {
        console.log("Received answer");
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };

    const handleCandidate = async ({ candidate }) => {
      if (pc && candidate && !isSkipping) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('Error adding ice candidate:', err);
        }
      }
    };

    const handleInitiateOffer = async () => {
      if (isInitiator && pc && !isSkipping) {
        await createAndSendOffer();
      }
    };

    const handleCallEnded = () => {
      console.log('Call ended by partner');
      if (!isSkipping) {
        handleSkip();
      }
    };

    const handlePartnerSkipped = () => {
      console.log('Partner skipped');
      if (!isSkipping) {
        handleSkip();
      }
    };

    const setupCall = async () => {
      console.log('Setting up call with partner:', partnerId, 'Is initiator:', isInitiator);
      
      if (isSkipping) {
        console.log('Skipping setup due to ongoing skip');
        return;
      }

      const stream = await startMedia();
      if (!stream) {
        setCallState('failed');
        return;
      }
      
      pc = createPeerConnection();
      
      socket.on('webrtc-offer', handleOffer);
      socket.on('webrtc-answer', handleAnswer);
      socket.on('webrtc-candidate', handleCandidate);
      socket.on('initiate-offer', handleInitiateOffer);
      socket.on('call-ended', handleCallEnded);
      socket.on('partner-skipped', handlePartnerSkipped);

      if (isInitiator) {
        console.log("This client is the Initiator, waiting for Callee to be ready.");
      } else {
        console.log("This client is the Callee, emitting 'callee-ready'.");
        socket.emit('callee-ready', { to: partnerId });
      }
    };

    setupCall();

    return () => {
      socket.off('webrtc-offer', handleOffer);
      socket.off('webrtc-answer', handleAnswer);
      socket.off('webrtc-candidate', handleCandidate);
      socket.off('initiate-offer', handleInitiateOffer);
      socket.off('call-ended', handleCallEnded);
      socket.off('partner-skipped', handlePartnerSkipped);
    };
  }, [selfId, partnerId, socket, isInitiator, isSkipping, handleSkip]);

  // Socket event handlers for matching
  useEffect(() => {
    if (!socket) return;

    const handleMatchFound = ({ partnerId: newPartnerId, isInitiator: shouldInitiate }) => {
      console.log('Match found:', newPartnerId, 'Should initiate:', shouldInitiate);
      
      if (newPartnerId === selfId || isSkipping) {
        console.log('Invalid match (self) or skipping in progress, rejoining pool');
        setTimeout(() => {
          if (!isInPool && !isSkipping) {
            setIsInPool(true);
            socket.emit('join-random-pool', { userId: selfId });
          }
        }, 1000);
        return;
      }
      
      setPartnerId(newPartnerId);
      setIsInitiator(shouldInitiate);
      setCallState('connecting');
      setIsSearching(false);
      fetchRemoteUserInfo(newPartnerId).then(setRemoteUser);
    };

    const handleNoMatchFound = () => {
      console.log('No matches available, continuing search...');
    };

    socket.on('match-found', handleMatchFound);
    socket.on('no-match-found', handleNoMatchFound);

    return () => {
      socket.off('match-found', handleMatchFound);
      socket.off('no-match-found', handleNoMatchFound);
    };
  }, [socket, selfId, isInPool, isSkipping]);

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleCamera = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsCameraOff(!isCameraOff);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupCall();
      if (isInPool) {
        socket.emit('leave-random-pool', { userId: selfId });
      }
    };
  }, [cleanupCall, socket, selfId, isInPool]);

  if (callState === 'searching' || isSearching) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white">
        <div className="relative mb-8">
          <div className="w-20 h-20 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
          <Users className="absolute inset-0 m-auto w-8 h-8 text-blue-400" />
        </div>
        <h2 className="text-2xl font-semibold mb-2">Finding someone to chat with...</h2>
        <p className="text-slate-400 text-center max-w-md">
          We're looking for other users who are also searching for random video calls. 
          This might take a moment if no one else is online right now.
        </p>
        <div className="mt-6 space-x-4">
          <button 
            onClick={handleSkip}
            disabled={isSkipping}
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors disabled:opacity-50"
          >
            {isSkipping ? 'Refreshing...' : 'Refresh Search'}
          </button>
          <button 
            onClick={handleHangup} 
            className="px-6 py-2 bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
          >
            Cancel Search
          </button>
        </div>
        <div className="mt-4 text-sm text-slate-500">
          💡 Tip: Try again later when more users are online
        </div>
      </div>
    );
  }

  if (callState === 'failed') {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-900 text-white">
        <div className="text-red-400 mb-4">
          <WifiOff size={64} />
        </div>
        <h2 className="text-2xl font-semibold mb-2">Connection Failed</h2>
        <p className="text-slate-400 mb-6">Unable to access camera or microphone</p>
        <div className="space-x-4">
          <button 
            onClick={() => window.location.reload()} 
            className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
          >
            Try Again
          </button>
          <button 
            onClick={handleHangup} 
            className="px-6 py-2 bg-gray-500 hover:bg-gray-600 rounded-lg transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`relative h-screen bg-black overflow-hidden text-white ${isFullscreen ? 'cursor-none' : ''}`}
      onMouseMove={handleMouseMove}
    >
      {/* Remote Video Background */}
      <div className="absolute inset-0 w-full h-full">
        <video 
          ref={remoteVideoRef} 
          autoPlay 
          playsInline 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/30" />
      </div>

      {/* Status Bar */}
      <div className={`absolute top-0 left-0 right-0 z-30 bg-gradient-to-b from-black/80 to-transparent p-4 transition-all duration-300 ${showControls || callState !== 'connected' ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              {remoteUser?.profilePic ? (
                <img 
                  src={remoteUser.profilePic} 
                  alt={remoteUser.name} 
                  className="w-10 h-10 rounded-full border-2 border-white/20"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-semibold">
                  {remoteUser?.name?.charAt(0) || 'U'}
                </div>
              )}
              <div>
                <h3 className="font-medium">{remoteUser?.name || 'Unknown'}</h3>
                <div className="flex items-center space-x-2 text-sm text-gray-300">
                  {isReconnecting ? (
                    <span className="text-yellow-400">Reconnecting...</span>
                  ) : (
                    <>
                      <div className={`flex items-center space-x-1 ${connectionQuality === 'good' ? 'text-green-400' : connectionQuality === 'fair' ? 'text-yellow-400' : 'text-red-400'}`}>
                        <Wifi size={12} />
                        <span className="capitalize">{connectionQuality}</span>
                      </div>
                      {callState === 'connected' && (
                        <>
                          <span>•</span>
                          <span>{formatDuration(callDuration)}</span>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
          <button 
            onClick={toggleFullscreen}
            className="p-2 rounded-lg bg-black/20 hover:bg-black/40 transition-colors"
          >
            {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
        </div>
      </div>

      {/* Local Video (Picture-in-Picture) */}
      <div className={`absolute z-30 transition-all duration-300 ${
        isFullscreen 
          ? 'w-32 h-24 bottom-20 right-4' 
          : 'w-40 h-32 bottom-28 right-4'
      } rounded-xl overflow-hidden shadow-2xl border-2 border-white/20 bg-gray-900`}>
        {isCameraOff ? (
          <div className="w-full h-full flex items-center justify-center bg-gray-800">
            <VideoOff size={24} className="text-gray-400" />
          </div>
        ) : (
          <video 
            ref={localVideoRef} 
            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Control Bar */}
      <div className={`absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-6 transition-all duration-300 ${showControls || callState !== 'connected' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full'}`}>
        <div className="flex items-center justify-center space-x-6">
          {/* Mute Button */}
          <button 
            onClick={toggleMute} 
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-110 ${
              isMuted 
                ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30' 
                : 'bg-gray-700/80 hover:bg-gray-600/80'
            }`}
          >
            {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
          </button>

          {/* Skip Button */}
          <button 
            onClick={handleSkip} 
            disabled={isSkipping}
            className="w-14 h-14 rounded-full bg-blue-500 hover:bg-blue-600 flex items-center justify-center transition-all duration-200 transform hover:scale-110 shadow-lg shadow-blue-500/30 disabled:opacity-50"
            title="Skip to next person"
          >
            <SkipForward size={24} />
          </button>

          {/* Hangup Button */}
          <button 
            onClick={handleHangup} 
            className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all duration-200 transform hover:scale-110 shadow-lg shadow-red-500/30"
            title="End call and return to menu"
          >
            <PhoneOff size={28} />
          </button>

          {/* Camera Button */}
          <button 
            onClick={toggleCamera} 
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-110 ${
              isCameraOff 
                ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30' 
                : 'bg-gray-700/80 hover:bg-gray-600/80'
            }`}
          >
            {isCameraOff ? <VideoOff size={24} /> : <Video size={24} />}
          </button>

          {/* Settings Button */}
          <button 
            className="w-14 h-14 rounded-full bg-gray-700/80 hover:bg-gray-600/80 flex items-center justify-center transition-all duration-200 transform hover:scale-110"
            title="Settings"
          >
            <Settings size={24} />
          </button>
        </div>

        {/* Hint Text */}
        {callState === 'connected' && (
          <div className="text-center mt-4 text-sm text-gray-400">
            Press <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Space</kbd> to toggle mute • 
            <kbd className="px-2 py-1 bg-gray-700 rounded text-xs ml-2">F</kbd> for fullscreen
          </div>
        )}
      </div>

      {/* Connection Status Overlay */}
      {callState !== 'connected' && callState !== 'searching' && (
        <div className="absolute inset-0 z-40 bg-black/90 flex items-center justify-center">
          <div className="text-center max-w-md mx-auto px-6">
            <div className="relative mb-6">
              <div className="w-20 h-20 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto"></div>
              {callState === 'calling' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 bg-blue-500 rounded-full animate-pulse"></div>
                </div>
              )}
            </div>
            <h2 className="text-2xl font-semibold mb-3">
              {callState === 'calling' ? 'Calling...' : 'Connecting...'}
            </h2>
            <p className="text-gray-300 mb-6">
              {callState === 'calling' 
                ? `Waiting for ${remoteUser?.name || 'partner'} to answer`
                : `Establishing connection with ${remoteUser?.name || 'partner'}`
              }
            </p>
            <div className="space-x-4">
              <button 
                onClick={handleSkip}
                disabled={isSkipping}
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors disabled:opacity-50"
              >
                {isSkipping ? 'Skipping...' : 'Skip & Find Next'}
              </button>
              <button 
                onClick={handleHangup}
                className="px-6 py-2 bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
              >
                End Call
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Handler */}
      <div 
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.code === 'Space') {
            e.preventDefault();
            toggleMute();
          } else if (e.code === 'KeyF') {
            e.preventDefault();
            toggleFullscreen();
          } else if (e.code === 'KeyS') {
            e.preventDefault();
            handleSkip();
          }
        }}
        className="absolute inset-0 outline-none"
      />
    </div>
  );
}