import React, { useState, useRef, useEffect } from 'react';
import { 
  StethoscopeIcon, 
  UploadIcon, 
  SparklesIcon, 
  LoaderIcon, 
  TrashIcon, 
  ClipboardIcon,
  MicIcon
} from './components/Icons';
import AudioRecorder from './components/AudioRecorder';
import AnalysisResultCard from './components/AnalysisResultCard';
import { transcribeAudio, analyzeTranscript } from './services/geminiService';
import { blobToBase64, formatTime } from './utils/audioUtils';
import { AppStatus, AnalysisType, AnalysisResult, AudioState } from './types';

function App() {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [audioState, setAudioState] = useState<AudioState | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);
  const [activeTab, setActiveTab] = useState<'record' | 'upload'>('record');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // File input ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Handle Audio Capture from Recorder
  const handleAudioCaptured = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    // Estimate duration for display (simplified)
    const audio = new Audio(url);
    audio.onloadedmetadata = () => {
      setAudioState({
        blob,
        url,
        duration: audio.duration,
        mimeType: blob.type
      });
      setStatus(AppStatus.IDLE); // Ready to transcribe
    };
  };

  // Handle File Upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      const audio = new Audio(url);
      audio.onloadedmetadata = () => {
        setAudioState({
          blob: file,
          url,
          duration: audio.duration,
          mimeType: file.type
        });
        setStatus(AppStatus.IDLE);
      };
    }
  };

  // Process Audio -> Transcript
  const handleTranscribe = async () => {
    if (!audioState?.blob) return;

    setStatus(AppStatus.PROCESSING_AUDIO);
    setErrorMsg(null);

    try {
      const base64 = await blobToBase64(audioState.blob);
      const result = await transcribeAudio(base64, audioState.mimeType);
      setTranscript(result);
      setStatus(AppStatus.TRANSCRIBED);
    } catch (err: any) {
      setErrorMsg(err.message || "Transcription failed");
      setStatus(AppStatus.IDLE);
    }
  };

  // Process Transcript -> Analysis
  const handleAnalyze = async (type: AnalysisType) => {
    if (!transcript) return;
    
    // Check if we already have this analysis
    const existing = analysisResults.find(r => r.type === type);
    if (existing) return; // Or scroll to it?

    setStatus(AppStatus.ANALYZING);
    try {
      const content = await analyzeTranscript(transcript, type);
      setAnalysisResults(prev => [...prev, { type, content }]);
      setStatus(AppStatus.TRANSCRIBED);
    } catch (err: any) {
      setErrorMsg("Analysis failed: " + err.message);
      setStatus(AppStatus.TRANSCRIBED);
    }
  };

  const resetAll = () => {
    if (audioState?.url) URL.revokeObjectURL(audioState.url);
    setAudioState(null);
    setTranscript("");
    setAnalysisResults([]);
    setStatus(AppStatus.IDLE);
    setErrorMsg(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // Maybe show toast? Keeping it simple.
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-teal-600 p-2 rounded-lg text-white">
              <StethoscopeIcon className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-teal-700 to-teal-500">
              MedScribe AI
            </h1>
          </div>
          <div className="text-sm text-slate-500 hidden sm:block">
             Secure Medical Dictation & Analysis
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 gap-8 grid grid-cols-1 lg:grid-cols-12">
        
        {/* Left Column: Input & Transcript */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Input Section */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
             <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-slate-800">Audio Input</h2>
                {audioState && (
                  <button onClick={resetAll} className="text-red-500 hover:text-red-600 text-sm flex items-center gap-1 font-medium transition-colors">
                    <TrashIcon className="w-4 h-4" /> Clear
                  </button>
                )}
             </div>

             {!audioState ? (
               <>
                 <div className="flex bg-slate-100 p-1 rounded-lg mb-6 w-fit">
                    <button 
                      onClick={() => setActiveTab('record')}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'record' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Record Dictation
                    </button>
                    <button 
                      onClick={() => setActiveTab('upload')}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'upload' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                      Upload File
                    </button>
                 </div>

                 {activeTab === 'record' ? (
                   <AudioRecorder onAudioCaptured={handleAudioCaptured} />
                 ) : (
                   <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-300 rounded-xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-teal-400 hover:bg-teal-50/30 transition-all group"
                   >
                     <div className="bg-teal-50 p-4 rounded-full mb-4 group-hover:bg-white group-hover:shadow-md transition-all">
                       <UploadIcon className="w-8 h-8 text-teal-600" />
                     </div>
                     <p className="text-slate-600 font-medium">Click to upload audio file</p>
                     <p className="text-slate-400 text-sm mt-1">MP3, WAV, WEBM supported</p>
                     <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileUpload} 
                        accept="audio/*" 
                        className="hidden" 
                     />
                   </div>
                 )}
               </>
             ) : (
               <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-between border border-slate-200">
                  <div className="flex items-center gap-4">
                    <div className="bg-teal-100 p-3 rounded-full text-teal-700">
                      <MicIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-700">Audio Recorded</div>
                      <div className="text-xs text-slate-500">
                        Duration: {formatTime(audioState.duration || 0)} • {audioState.mimeType.split('/')[1]?.toUpperCase() || 'Audio'}
                      </div>
                    </div>
                  </div>
                  
                  {status === AppStatus.IDLE && (
                    <button 
                      onClick={handleTranscribe}
                      className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-lg shadow-teal-200 flex items-center gap-2"
                    >
                      <SparklesIcon className="w-4 h-4" /> Transcribe Now
                    </button>
                  )}
                  {status === AppStatus.PROCESSING_AUDIO && (
                     <div className="flex items-center gap-2 text-teal-600 font-medium px-4">
                       <LoaderIcon className="w-5 h-5 animate-spin" />
                       Transcribing...
                     </div>
                  )}
               </div>
             )}
             
             {errorMsg && (
               <div className="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                 {errorMsg}
               </div>
             )}
          </div>

          {/* Transcript Editor */}
          {transcript && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden animate-fadeIn">
              <div className="border-b border-slate-200 px-6 py-4 flex justify-between items-center bg-slate-50">
                <h3 className="font-semibold text-slate-700">Transcript</h3>
                <button onClick={() => copyToClipboard(transcript)} className="text-slate-400 hover:text-teal-600 p-1 rounded hover:bg-slate-100 transition-colors">
                  <ClipboardIcon className="w-4 h-4" />
                </button>
              </div>
              <textarea 
                className="flex-1 w-full p-6 text-slate-700 leading-relaxed outline-none resize-none text-base min-h-[300px]"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* Right Column: Analysis Tools */}
        <div className="lg:col-span-5 flex flex-col gap-6">
           <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
             <h2 className="text-lg font-semibold text-slate-800 mb-4">AI Analysis</h2>
             
             {!transcript ? (
               <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                 <SparklesIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                 <p>Transcribe audio to enable analysis tools</p>
               </div>
             ) : (
               <div className="grid grid-cols-2 gap-3">
                 {Object.values(AnalysisType).map((type) => (
                   <button
                    key={type}
                    onClick={() => handleAnalyze(type)}
                    disabled={status === AppStatus.ANALYZING}
                    className="flex flex-col items-start p-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed bg-white"
                   >
                     <span className="font-medium text-slate-700 group-hover:text-teal-700 text-sm mb-1">{type}</span>
                     <span className="text-xs text-slate-400">Generate</span>
                   </button>
                 ))}
               </div>
             )}
             
             {status === AppStatus.ANALYZING && (
               <div className="mt-4 flex items-center justify-center gap-2 text-teal-600 text-sm">
                 <LoaderIcon className="w-4 h-4 animate-spin" /> Analyzing medical data...
               </div>
             )}
           </div>

           {/* Analysis Results Stack */}
           <div className="flex flex-col gap-4">
             {analysisResults.map((result, idx) => (
               <AnalysisResultCard key={idx} result={result} onCopy={copyToClipboard} />
             ))}
           </div>
        </div>
      </main>
    </div>
  );
}

export default App;