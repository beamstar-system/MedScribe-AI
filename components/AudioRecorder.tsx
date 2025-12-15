import React, { useState, useRef, useEffect } from 'react';
import { MicIcon, StopIcon, TrashIcon } from './Icons';
import { formatTime } from '../utils/audioUtils';

interface AudioRecorderProps {
  onAudioCaptured: (blob: Blob) => void;
  disabled?: boolean;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onAudioCaptured, disabled }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onAudioCaptured(blob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(100); // Collect in chunks
      setIsRecording(true);
      
      // Start timer
      setElapsedSeconds(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Error accessing microphone:", error);
      alert("Microphone access denied or not available.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white rounded-xl border-2 border-dashed border-slate-300 hover:border-teal-400 transition-colors">
      <div className="mb-4 text-slate-500 font-medium">
        {isRecording ? "Recording in progress..." : "Click microphone to start dictation"}
      </div>
      
      <div className="relative">
        {isRecording && (
          <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping"></span>
        )}
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled}
          className={`relative inline-flex items-center justify-center w-20 h-20 rounded-full transition-all duration-200 ${
            isRecording 
              ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-200' 
              : 'bg-teal-600 hover:bg-teal-700 text-white shadow-lg shadow-teal-200'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          {isRecording ? <StopIcon className="w-8 h-8" /> : <MicIcon className="w-8 h-8" />}
        </button>
      </div>

      <div className="mt-6 text-3xl font-mono text-slate-700 font-semibold tracking-wider">
        {formatTime(elapsedSeconds)}
      </div>

      {isRecording && (
         <div className="mt-4 flex gap-1 h-6 items-center">
            {[...Array(5)].map((_, i) => (
              <div 
                key={i} 
                className="w-1.5 bg-teal-400 rounded-full animate-pulse"
                style={{ height: `${Math.random() * 24 + 4}px`, animationDelay: `${i * 0.1}s` }}
              />
            ))}
         </div>
      )}
    </div>
  );
};

export default AudioRecorder;