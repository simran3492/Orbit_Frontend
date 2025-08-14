
let pc
let localStream
let currentOffer
let socket = io()

const iceServers = [
    { urls: 'stun:global.stun.twilio.com:3478' },
    {
        credential: 'WnKlEtPpFwhj5Eg0hBlrJP0yZbUVOVtOPouaLLaz/Pc=',
        url: 'turn:global.turn.twilio.com:3478?transport=tcp',
        urls: 'turn:global.turn.twilio.com:3478?transport=tcp',
        username: '56ff16507ae8099284303acb22537df0d31ef22285a314d7a6f1eddb7e6c89ad'
    }
];



socket.on("offer", handleIncomingOffer)
socket.on("answer", handleAnswer)
socket.on("candidate", handleCandidate)


startBtn.onclick = async () => {
    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            video: { width: 1280, height: 720 },
            audio: true
        })
        localVideo.srcObject = localStream;
        callBtn.disabled = false;
        startBtn.disabled = true;
    }

    catch (err) {
        console.error("Camera error:", err);
        alert("Could not access camera/microphone. Please check permissions.");
    }
}

callBtn.onclick = () => {
    pc = new RTCPeerConnection({ iceServers });
    hangupBtn.disabled = false;
    callBtn.disabled = true;

    localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
    });

    pc.ontrack = (event) => {
        remoteVideo.srcObject = event.streams[0];
    }

    pc.onicecandidate = ({ candidate }) => {
        if (candidate) {
            console.log(candidate);
            socket.emit('candidate', candidate);
        }
    }

    pc.createOffer()
        .then(offer => pc.setLocalDescription(offer))
        .then(() => {
            socket.emit('offer', pc.localDescription);
        })
        .catch(err => console.error("Offer error:", err));
}


function handleIncomingOffer(offer){
    currentOffer=offer
    incomingCallDiv.classList.remove('hidden');
}

acceptBtn.onclick= async()=>{
     if (!currentOffer) return;
  
  incomingCallDiv.classList.add('hidden');
  
  if (!localStream) {
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 1280, height: 720 },
        audio: true 
      });
      localVideo.srcObject = localStream;
      startBtn.disabled = true;
    } catch (err) {
      console.error("Camera error:", err);
      alert("Could not start camera for the call");
      return;
    }
  }
  
  pc = new RTCPeerConnection({ iceServers });
  hangupBtn.disabled = false;
  
  localStream.getTracks().forEach(track => {
    pc.addTrack(track, localStream);
  });
  
  pc.ontrack = event => {
    remoteVideo.srcObject = event.streams[0];
  };
  
  pc.onicecandidate = ({ candidate }) => {
    candidate && socket.emit('candidate', candidate);
  };
  
  try {
    await pc.setRemoteDescription(currentOffer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit('answer', answer);
  } catch (err) {
    console.error("Answer error:", err);
  }
  
  currentOffer = null;
};


function handleAnswer(answer) {
  if (pc) {
    pc.setRemoteDescription(answer);
  }
}


function handleCandidate(candidate) {
  if (pc) {
    pc.addIceCandidate(new RTCIceCandidate(candidate));
  }
}


hangupBtn.onclick = () => {
  if (pc) {
    pc.close();
    pc = null;
  }
  
  remoteVideo.srcObject = null;
  
  if (localStream) {
    localStream.getTracks().forEach(track => {
      track.stop(); 
    });
    localStream = null;
    localVideo.srcObject = null; 
  }
  
  hangupBtn.disabled = true;
  callBtn.disabled = true;
  startBtn.disabled = false; 
  
  incomingCallDiv.classList.add('hidden');
  currentOffer = null;
};

window.onbeforeunload = () => {
  socket.disconnect();
  if (pc) pc.close();
};

