// utils/webRTC.js - Basic WebRTC implementation without simple-peer

export class SimpleWebRTC {
  constructor(options = {}) {
    this.initiator = options.initiator || false;
    this.stream = options.stream || null;
    this.onSignal = options.onSignal || (() => {});
    this.onStream = options.onStream || (() => {});
    this.onError = options.onError || (() => {});
    this.onClose = options.onClose || (() => {});
    
    this.peerConnection = null;
    this.dataChannel = null;
    this.iceCandidates = [];
  }

  init() {
    const config = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };

    this.peerConnection = new RTCPeerConnection(config);

    // Add local stream if available
    if (this.stream) {
      this.stream.getTracks().forEach(track => {
        this.peerConnection.addTrack(track, this.stream);
      });
    }

    // Handle incoming tracks
    this.peerConnection.ontrack = (event) => {
      this.onStream(event.streams[0]);
    };

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.onSignal({ type: 'candidate', candidate: event.candidate });
      }
    };

    // Handle connection state
    this.peerConnection.onconnectionstatechange = () => {
      if (this.peerConnection.connectionState === 'failed' ||
          this.peerConnection.connectionState === 'disconnected' ||
          this.peerConnection.connectionState === 'closed') {
        this.onClose();
      }
    };

    // Handle errors
    this.peerConnection.oniceconnectionstatechange = () => {
      if (this.peerConnection.iceConnectionState === 'failed') {
        this.onError(new Error('ICE connection failed'));
      }
    };

    // Create data channel for signaling (optional)
    if (this.initiator) {
      this.dataChannel = this.peerConnection.createDataChannel('signaling');
      this.setupDataChannel();
    } else {
      this.peerConnection.ondatachannel = (event) => {
        this.dataChannel = event.channel;
        this.setupDataChannel();
      };
    }

    return this;
  }

  setupDataChannel() {
    if (!this.dataChannel) return;

    this.dataChannel.onopen = () => {
      console.log('Data channel opened');
    };

    this.dataChannel.onclose = () => {
      console.log('Data channel closed');
      this.onClose();
    };

    this.dataChannel.onerror = (error) => {
      console.error('Data channel error:', error);
      this.onError(error);
    };
  }

  async signal(data) {
    if (!this.peerConnection) return;

    try {
      if (data.type === 'offer') {
        await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data));
        const answer = await this.peerConnection.createAnswer();
        await this.peerConnection.setLocalDescription(answer);
        this.onSignal({ type: 'answer', sdp: answer.sdp });
      } else if (data.type === 'answer') {
        await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data));
      } else if (data.type === 'candidate') {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    } catch (error) {
      this.onError(error);
    }
  }

  async createOffer() {
    if (!this.peerConnection || !this.initiator) return;

    try {
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);
      this.onSignal({ type: 'offer', sdp: offer.sdp });
    } catch (error) {
      this.onError(error);
    }
  }

  destroy() {
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    
    if (this.dataChannel) {
      this.dataChannel.close();
      this.dataChannel = null;
    }
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  }
}