import React, { useState, useRef } from 'react';
import { AppState, ProcessedImage } from '../types';
import { downloadImage } from '../services/imageProcessing';
import { addToHistory } from '../services/historyService';
import { InpaintingEditor } from '../components/InpaintingEditor';
import { lamaService } from '../services/lamaInference';

// Icons
const UploadIcon = () => (
  <svg className="w-12 h-12 text-gray-400 dark:text-gray-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
);

const MagicIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-5 h-5 text-amber-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

interface HomeProps {
  onProcessComplete: () => void; // Callback to refresh history if needed
}

const Home: React.FC<HomeProps> = ({ onProcessComplete }) => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [file, setFile] = useState<File | null>(null);
  const [originalPreview, setOriginalPreview] = useState<string | null>(null);
  const [processedPreview, setProcessedPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Initializing...');
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (selectedFile: File) => {
    if (!selectedFile.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }
    setFile(selectedFile);
    setOriginalPreview(URL.createObjectURL(selectedFile));
    setState(AppState.MASKING);
  };

  const handleMaskingComplete = async (img: HTMLImageElement, mask: HTMLImageElement) => {
    setState(AppState.PROCESSING);
    setProgress(0);
    setStatusMessage('Loading AI Model...');

    try {
      // UX: Simulate progress because inference is blocking/async without granular progress
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) return prev;
          return prev + (100 - prev) * 0.1;
        });
      }, 500);

      const resultUrl = await lamaService.runInference(img, mask);

      clearInterval(progressInterval);
      setProgress(100);
      setProcessedPreview(resultUrl);

      // Save to history
      if (file) {
        const newItem: ProcessedImage = {
          id: crypto.randomUUID(),
          fileName: file.name,
          originalUrl: URL.createObjectURL(file),
          processedUrl: resultUrl,
          date: Date.now(),
          width: img.naturalWidth,
          height: img.naturalHeight
        };
        addToHistory(newItem);
        onProcessComplete();
      }

      setState(AppState.SUCCESS);
    } catch (error) {
      console.error(error);
      setStatusMessage('Error processing image. Ensure WebGL/WASM is supported.');
      setState(AppState.ERROR);
    }
  };

  const reset = () => {
    setFile(null);
    setOriginalPreview(null);
    setProcessedPreview(null);
    setState(AppState.IDLE);
    setProgress(0);
  };

  // -- Views --

  const renderIdle = () => (
    <div className="w-full max-w-4xl mx-auto text-center animate-fade-in">
      <div className="mb-10">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 dark:text-white mb-4 tracking-tight">
          In-browser Watermark Removal
        </h1>
        <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Upload your image, paint over the watermark, and let AI clean it up instantly. <br className="hidden sm:block" />
          Powered by LaMa & ONNX Runtime.
        </p>
      </div>

      <div className="bg-white dark:bg-dark-card rounded-2xl shadow-2xl border border-gray-200 dark:border-dark-border p-6 sm:p-8 transition-all duration-300">
        <div
          className={`relative border-2 border-dashed rounded-xl p-12 sm:p-20 text-center cursor-pointer transition-all duration-300 group
            ${dragActive
              ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-900/10 scale-[1.02]'
              : 'border-gray-300 dark:border-gray-600 hover:border-amber-500 dark:hover:border-amber-500 hover:bg-gray-50 dark:hover:bg-gray-800/50'
            }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleChange}
          />

          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="p-4 bg-amber-100 dark:bg-gray-800 rounded-full group-hover:scale-110 transition-transform duration-300">
              <UploadIcon />
            </div>
            <div className="space-y-1">
              <p className="text-xl font-semibold text-gray-700 dark:text-gray-200">
                Click to upload or drag & drop
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                PNG, JPG, or WEBP. Max file size 10MB.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 px-2">
          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 px-4 py-2 rounded-lg">
            <CheckIcon />
            Your images are processed locally and never leave your device.
          </div>
          <button
            onClick={() => inputRef.current?.click()}
            className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-amber-500/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
          >
            Start Removing
          </button>
        </div>
      </div>

      <div className="mt-12 opacity-60 hover:opacity-100 transition-opacity duration-500">
        <p className="text-sm text-gray-400 dark:text-gray-600">Built with ONNX Runtime Web · Powered by LaMa</p>
      </div>
    </div>
  );

  const renderProcessing = () => (
    <div className="w-full max-w-3xl mx-auto text-center animate-fade-in">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Removing Watermark...</h2>
        <p className="text-gray-500 dark:text-gray-400">Please wait while the AI model processes your image.</p>
      </div>

      <div className="bg-white dark:bg-dark-card rounded-2xl shadow-xl border border-gray-200 dark:border-dark-border p-8 md:p-12">
        <div className="relative w-full max-w-md mx-auto aspect-square mb-8 bg-gray-100 dark:bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center group">
          {originalPreview && (
            <img
              src={originalPreview}
              alt="Processing"
              className="max-w-full max-h-full object-contain opacity-40 blur-sm transition-all duration-700 scale-105"
            />
          )}

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative">
              <div className="w-24 h-24 border-4 border-dashed border-amber-500/30 rounded-full animate-spin-slow"></div>
              <div className="absolute inset-0 w-24 h-24 border-4 border-t-amber-500 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center text-amber-500">
                <MagicIcon className="w-8 h-8 animate-pulse" />
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-md mx-auto">
          <div className="flex justify-between text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <span>{statusMessage}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-6 overflow-hidden">
            <div
              className="bg-amber-500 h-3 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-lg p-4 text-left flex gap-3">
            <div className="text-blue-500 mt-0.5">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold text-blue-800 dark:text-blue-200 mb-1">Model Initialization</p>
              <p className="text-xs text-blue-600 dark:text-blue-300 leading-relaxed">
                First run may take a moment to load the 200MB model. Subsequent runs will be faster.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSuccess = () => (
    <div className="w-full max-w-5xl mx-auto animate-fade-in">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Success! Your Image is Ready.</h2>
      </div>

      <div className="bg-white dark:bg-dark-card rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-dark-border">
        <div className="relative bg-checkered p-4 sm:p-8 flex items-center justify-center min-h-[400px] max-h-[70vh] bg-gray-50 dark:bg-[#0b1118]">
          {processedPreview && (
            <img
              src={processedPreview}
              alt="Processed result"
              className="max-w-full max-h-[60vh] object-contain rounded shadow-lg"
            />
          )}
        </div>

        <div className="p-6 sm:p-8 border-t border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card flex flex-col sm:flex-row justify-center gap-4">
          <button
            onClick={() => file && processedPreview && downloadImage(processedPreview, file.name)}
            className="flex-1 sm:flex-none sm:min-w-[200px] bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download Image
          </button>

          <button
            onClick={reset}
            className="flex-1 sm:flex-none sm:min-w-[200px] bg-transparent border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold py-3 px-6 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all active:scale-95"
          >
            Process Another
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <main className="flex flex-col items-center justify-center w-full min-h-[calc(100vh-4rem)] py-12 px-4 sm:px-6 lg:px-8">
      {state === AppState.IDLE && renderIdle()}
      {state === AppState.MASKING && file && (
        <InpaintingEditor
          file={file}
          onProcess={handleMaskingComplete}
          onCancel={reset}
        />
      )}
      {(state === AppState.PROCESSING || state === AppState.UPLOADING) && renderProcessing()}
      {state === AppState.SUCCESS && renderSuccess()}
      {state === AppState.ERROR && (
        <div className="text-center">
          <p className="text-red-500 text-xl mb-4">Something went wrong.</p>
          <button onClick={reset} className="underline">Try Again</button>
        </div>
      )}
    </main>
  );
};

export default Home;
