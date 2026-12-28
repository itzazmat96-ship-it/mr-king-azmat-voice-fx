(() => {
  const SIGNAL_URL = 'https://faculty-titten-mega-irc.trycloudflare.com';
  const status = document.getElementById('callStatus');
  const roomInput = document.getElementById('callRoom');
  const createBtn = document.getElementById('createCall');
  const joinBtn = document.getElementById('joinCall');
  const endBtn = document.getElementById('endCall');
  const remoteAudio = document.getElementById('remoteAudio');

  let socket = null;
  let peer = null;
  let room = '';
  let makingOffer = false;
  let pendingCandidates = [];

  function show(text) {
    if (status) status.textContent = text;
  }

  function send(type, data) {
    if (socket?.connected) socket.emit('signal', { type, data });
  }

  async function makePeer() {
    peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    peer.onicecandidate = event => {
      if (event.candidate) send('ice-candidate', event.candidate);
    };

    peer.ontrack = event => {
      remoteAudio.srcObject = event.streams[0];
      remoteAudio.play().catch(() => show('TAP PLAY TO HEAR CALL'));
    };

    peer.onconnectionstatechange = () => {
      show('CALL: ' + peer.connectionState.toUpperCase());
    };

    const processedStream = window.royalProcessedStream;
    if (!processedStream?.getAudioTracks().length) {
      throw new Error('START VOICE FX MIC FIRST');
    }

    processedStream.getAudioTracks().forEach(track => {
      peer.addTrack(track, processedStream);
    });
  }

  async function startCall(makeOffer) {
    if (!window.io) throw new Error('SOCKET CLIENT NOT LOADED');

    const code = roomInput.value.trim();
    if (!/^[a-zA-Z0-9-]{6,32}$/.test(code)) {
      throw new Error('ROOM CODE: 6-32 LETTERS OR NUMBERS');
    }

    room = code;
    socket = io(SIGNAL_URL, { transports: ['websocket'] });

    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', () => reject(new Error('SERVER CONNECTION FAILED')));
    });

    const joined = await new Promise(resolve => {
      socket.emit('join-room', room, resolve);
    });

    if (!joined?.ok) throw new Error(joined?.error || 'ROOM JOIN FAILED');

    await makePeer();

    socket.on('signal', async packet => {
      try {
        if (packet.type === 'offer') {
          await peer.setRemoteDescription(packet.data);
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          send('answer', peer.localDescription);
          for (const c of pendingCandidates) await peer.addIceCandidate(c);
          pendingCandidates = [];
        } else if (packet.type === 'answer') {
          await peer.setRemoteDescription(packet.data);
          for (const c of pendingCandidates) await peer.addIceCandidate(c);
          pendingCandidates = [];
        } else if (packet.type === 'ice-candidate') {
          if (peer.remoteDescription) await peer.addIceCandidate(packet.data);
          else pendingCandidates.push(packet.data);
        }
      } catch (error) {
        show('CALL SIGNAL ERROR: ' + error.message);
      }
    });

    socket.on('peer-joined', async () => {
      if (!makeOffer || makingOffer) return;
      makingOffer = true;
      try {
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        send('offer', peer.localDescription);
      } finally {
        makingOffer = false;
      }
    });

    socket.on('peer-left', () => show('OTHER PERSON LEFT'));

    show('ROOM READY: ' + room);
    if (makeOffer) show('WAITING FOR OTHER PERSON...');
  }

  function endCall() {
    if (socket) {
      socket.emit('leave-room');
      socket.disconnect();
    }
    if (peer) peer.close();
    if (remoteAudio) remoteAudio.srcObject = null;

    socket = null;
    peer = null;
    room = '';
    pendingCandidates = [];
    show('CALL ENDED');
  }

  createBtn?.addEventListener('click', async () => {
    try {
      await startCall(true);
    } catch (error) {
      show(error.message);
      endCall();
    }
  });

  joinBtn?.addEventListener('click', async () => {
    try {
      await startCall(false);
    } catch (error) {
      show(error.message);
      endCall();
    }
  });

  window.endRoyalCall = endCall;
  endBtn?.addEventListener('click', endCall);
})();
