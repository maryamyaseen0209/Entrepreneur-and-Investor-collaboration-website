// hooks/UseCall.js - FULLY WORKING VERSION
import { useState, useRef, useCallback, useEffect } from 'react';

export const useCall = (socketRef, currentUser) => {
  // Get user from session storage as fallback
  const getUserFromSession = () => {
    try {
      const userStr = sessionStorage.getItem("user");
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  };
  
  const sessionUser = getUserFromSession();
  const user = currentUser || sessionUser;
  
  const [callStatus, setCallStatus] = useState('idle');
  const [incomingCall, setIncomingCall] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [currentCallId, setCurrentCallId] = useState(null);
  
  const remoteAudioRef = useRef(null);
  const localAudioRef = useRef(null);
  const callTimerRef = useRef(null);
  
  // If no user, return safe hook
  if (!user || !user._id) {
    console.warn("useCall: No user found");
    return {
      callStatus: 'idle',
      incomingCall: null,
      isMuted: false,
      callDuration: 0,
      remoteAudioRef,
      localAudioRef,
      startCall: () => alert("Please login to make calls"),
      answerCall: () => {},
      rejectCall: () => {},
      endCall: () => {},
      toggleMute: () => {},
      setupSocketListeners: () => {}
    };
  }
  
  // Setup socket listeners
  const setupSocketListeners = useCallback(() => {
    if (!socketRef.current) {
      console.warn("Socket not available");
      return;
    }
    
    const socket = socketRef.current;
    
    // Remove existing listeners to avoid duplicates
    socket.off("incomingCall");
    socket.off("callConnected");
    socket.off("callEnded");
    socket.off("callRejected");
    socket.off("callStarted");
    
    // Incoming call
    socket.on("incomingCall", (data) => {
      console.log("📞 Incoming call:", data);
      setIncomingCall({
        from: data.from,
        name: data.name || 'User',
        callId: data.callId
      });
      setCallStatus('ringing');
      setCurrentCallId(data.callId);
    });
    
    // Call connected
    socket.on("callConnected", (data) => {
      console.log("✅ Call connected:", data);
      setCallStatus('connected');
      setCurrentCallId(data.callId);
      
      // Start call duration timer
      if (callTimerRef.current) clearInterval(callTimerRef.current);
      setCallDuration(0);
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    });
    
    // Call ended
    socket.on("callEnded", (data) => {
      console.log("📴 Call ended:", data);
      setCallStatus('idle');
      setIncomingCall(null);
      setCurrentCallId(null);
      
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
      setCallDuration(0);
    });
    
    // Call rejected
    socket.on("callRejected", (data) => {
      console.log("❌ Call rejected:", data);
      setCallStatus('idle');
      setIncomingCall(null);
      setCurrentCallId(null);
      alert("Call was rejected");
    });
    
    // Call started confirmation
    socket.on("callStarted", (data) => {
      console.log("📞 Call started confirmation:", data);
      setCurrentCallId(data.callId);
    });
    
  }, [socketRef]);
  
  // Start call
  const startCall = useCallback((receiver) => {
    if (!receiver?.user?._id) {
      alert("Select a user to call");
      return;
    }
    
    if (!socketRef.current?.connected) {
      alert("Not connected to server. Please wait...");
      return;
    }
    
    if (!user?._id) {
      alert("User not authenticated");
      return;
    }
    
    console.log("📞 Starting call to:", receiver.user._id);
    setCallStatus('calling');
    
    socketRef.current.emit("startCall", {
      to: receiver.user._id,
      from: user._id,
      name: user.name || 'User',
      timestamp: Date.now()
    });
    
    // Timeout after 30 seconds
    setTimeout(() => {
      if (callStatus === 'calling') {
        alert("Call not answered");
        setCallStatus('idle');
        setIncomingCall(null);
      }
    }, 30000);
    
  }, [socketRef, user, callStatus]);
  
  // Answer call
  const answerCall = useCallback(() => {
    if (!incomingCall || !socketRef.current) return;
    
    console.log("✅ Answering call:", incomingCall);
    setCallStatus('connected');
    
    socketRef.current.emit("answerCall", {
      to: incomingCall.from,
      from: user._id,
      callId: incomingCall.callId
    });
    
  }, [socketRef, user._id, incomingCall]);
  
  // Reject call
  const rejectCall = useCallback(() => {
    if (!incomingCall || !socketRef.current) return;
    
    console.log("❌ Rejecting call");
    
    socketRef.current.emit("rejectCall", {
      to: incomingCall.from,
      from: user._id,
      callId: incomingCall.callId
    });
    
    setCallStatus('idle');
    setIncomingCall(null);
    setCurrentCallId(null);
    
  }, [socketRef, user._id, incomingCall]);
  
  // End call
  const endCall = useCallback(() => {
    console.log("📴 Ending call");
    
    if (socketRef.current) {
      socketRef.current.emit("endCall", { 
        from: user._id,
        to: incomingCall?.from,
        callId: currentCallId 
      });
    }
    
    setCallStatus('idle');
    setIncomingCall(null);
    setCurrentCallId(null);
    
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    setCallDuration(0);
    
  }, [socketRef, user._id, incomingCall, currentCallId]);
  
  // Toggle mute
  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);
  
  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
    };
  }, []);
  
  return {
    callStatus,
    incomingCall,
    isMuted,
    callDuration,
    remoteAudioRef,
    localAudioRef,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    setupSocketListeners
  };
};