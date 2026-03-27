// components/Audio-calling/audio-calling.js
import React, { useEffect, useState } from 'react';
import { 
  FaPhone, 
  FaPhoneSlash, 
  FaMicrophone, 
  FaMicrophoneSlash, 
  FaTimes,
  FaUser,
  FaHeadphones
} from 'react-icons/fa';

const AudioCalling = ({ 
  callStatus,
  callerName = "Caller",
  onEndCall,
  onToggleMute,
  onAnswerCall,
  onRejectCall,
  isMuted = false,
  callDuration = 0
}) => {
  const [showControls, setShowControls] = useState(true);

  // Format duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-gray-900 to-black z-50 flex flex-col items-center justify-center">
      <div className="w-full max-w-md mx-4">
        {/* Status */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center bg-black bg-opacity-50 px-6 py-3 rounded-full">
            <div className={`w-3 h-3 rounded-full mr-3 ${
              callStatus === 'connected' ? 'bg-green-500 animate-pulse' : 
              callStatus === 'calling' ? 'bg-yellow-500' : 
              callStatus === 'ringing' ? 'bg-blue-500 animate-pulse' : 
              'bg-gray-500'
            }`}></div>
            <span className="text-white font-medium">
              {callStatus === 'calling' ? 'Calling...' : 
               callStatus === 'ringing' ? 'Incoming Call' : 
               callStatus === 'connected' ? 'On Call' : 
               'Connecting...'}
            </span>
            {callStatus === 'connected' && (
              <span className="ml-4 text-gray-300 font-mono">
                {formatDuration(callDuration)}
              </span>
            )}
          </div>
        </div>

        {/* Avatar */}
        <div className="text-center mb-12">
          <div className="w-40 h-40 mx-auto mb-6">
            <div className={`w-full h-full rounded-full border-4 flex items-center justify-center ${
              callStatus === 'connected' ? 'border-green-500 animate-pulse' : 
              callStatus === 'ringing' ? 'border-blue-500 animate-pulse' : 
              'border-gray-600'
            }`}>
              {callStatus === 'connected' ? (
                <FaHeadphones className="text-white text-6xl" />
              ) : callStatus === 'ringing' ? (
                <FaPhone className="text-blue-400 text-6xl animate-pulse" />
              ) : (
                <FaUser className="text-gray-400 text-6xl" />
              )}
            </div>
          </div>

          <h2 className="text-3xl font-bold text-white mb-2">
            {callerName}
          </h2>
          
          <p className="text-gray-400">
            {callStatus === 'connected' ? 'Audio call connected' : 
             callStatus === 'calling' ? 'Waiting for answer...' : 
             callStatus === 'ringing' ? 'Incoming audio call' : 
             'Ready to connect'}
          </p>
        </div>

        {/* Incoming Call */}
        {callStatus === 'ringing' && (
          <div className="flex justify-center space-x-6">
            <button
              onClick={onRejectCall}
              className="group flex flex-col items-center"
            >
              <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-all">
                <FaTimes className="text-white text-3xl" />
              </div>
              <span className="text-white font-medium">Decline</span>
            </button>

            <button
              onClick={onAnswerCall}
              className="group flex flex-col items-center"
            >
              <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-all animate-pulse">
                <FaPhone className="text-white text-3xl" />
              </div>
              <span className="text-white font-medium">Answer</span>
            </button>
          </div>
        )}

        {/* Calling */}
        {callStatus === 'calling' && (
          <div className="text-center">
            <div className="flex justify-center space-x-4 mb-6">
              <div className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
              <div className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
              <div className="w-3 h-3 bg-yellow-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
            </div>
            
            <button
              onClick={onEndCall}
              className="group flex flex-col items-center mx-auto"
            >
              <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-all">
                <FaTimes className="text-white text-3xl" />
              </div>
              <span className="text-white font-medium">Cancel Call</span>
            </button>
          </div>
        )}

        {/* Connected */}
        {callStatus === 'connected' && (
          <div className="flex justify-center space-x-12">
            {/* Mute */}
            <button
              onClick={onToggleMute}
              className="group flex flex-col items-center"
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-all ${
                isMuted ? 'bg-red-500' : 'bg-gray-700'
              }`}>
                {isMuted ? (
                  <FaMicrophoneSlash className="text-white text-2xl" />
                ) : (
                  <FaMicrophone className="text-white text-2xl" />
                )}
              </div>
              <span className="text-gray-300 text-sm">
                {isMuted ? 'Unmute' : 'Mute'}
              </span>
            </button>

            {/* End Call */}
            <button
              onClick={onEndCall}
              className="group flex flex-col items-center"
            >
              <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-all animate-pulse">
                <FaPhoneSlash className="text-white text-3xl" />
              </div>
              <span className="text-white font-medium">End Call</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AudioCalling;