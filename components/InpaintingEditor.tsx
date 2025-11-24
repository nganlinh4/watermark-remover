import React, { useRef, useEffect, useState } from 'react';

interface InpaintingEditorProps {
    file: File;
    onProcess: (image: HTMLImageElement, mask: HTMLImageElement) => void;
    onCancel: () => void;
}

export const InpaintingEditor: React.FC<InpaintingEditorProps> = ({ file, onProcess, onCancel }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const imageCanvasRef = useRef<HTMLCanvasElement>(null);
    const maskCanvasRef = useRef<HTMLCanvasElement>(null);
    const [brushSize, setBrushSize] = useState(30);
    const [isDrawing, setIsDrawing] = useState(false);

    // Load image
    useEffect(() => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.src = url;
        img.onload = () => {
            if (imageCanvasRef.current && maskCanvasRef.current) {
                // We use actual image size for canvas resolution for quality
                imageCanvasRef.current.width = img.width;
                imageCanvasRef.current.height = img.height;
                maskCanvasRef.current.width = img.width;
                maskCanvasRef.current.height = img.height;

                // Draw image
                const ctx = imageCanvasRef.current.getContext('2d');
                ctx?.drawImage(img, 0, 0);
            }
        };
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
        if (!maskCanvasRef.current) return { x: 0, y: 0 };
        const rect = maskCanvasRef.current.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

        // Calculate scale in case displayed size != actual size
        const scaleX = maskCanvasRef.current.width / rect.width;
        const scaleY = maskCanvasRef.current.height / rect.height;

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    };

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault(); // Prevent scrolling on touch
        setIsDrawing(true);
        const { x, y } = getCoordinates(e);
        const ctx = maskCanvasRef.current?.getContext('2d');
        if (ctx) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = brushSize;
            ctx.strokeStyle = 'rgba(255, 50, 50, 0.7)'; // Semi-transparent red
        }
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        if (!isDrawing) return;
        const { x, y } = getCoordinates(e);
        const ctx = maskCanvasRef.current?.getContext('2d');
        if (ctx) {
            ctx.lineTo(x, y);
            ctx.stroke();
        }
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        const ctx = maskCanvasRef.current?.getContext('2d');
        ctx?.closePath();
    };

    const handleProcess = () => {
        if (!imageCanvasRef.current || !maskCanvasRef.current) return;

        const img = new Image();
        const mask = new Image();

        let loadedCount = 0;
        const checkLoaded = () => {
            loadedCount++;
            if (loadedCount === 2) {
                onProcess(img, mask);
            }
        };

        img.onload = checkLoaded;
        mask.onload = checkLoaded;

        img.src = imageCanvasRef.current.toDataURL();
        mask.src = maskCanvasRef.current.toDataURL();
    };

    return (
        <div className="flex flex-col items-center w-full max-w-6xl mx-auto animate-fade-in p-4">
            <div className="text-center mb-6">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Mark the Watermark</h2>
                <p className="text-gray-600 dark:text-gray-400">Paint over the area you want to remove.</p>
            </div>

            <div className="relative shadow-2xl rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 select-none" ref={containerRef}>
                {/* Display Canvas (Image) */}
                <canvas
                    ref={imageCanvasRef}
                    className="block max-w-full max-h-[65vh]"
                    style={{ maxWidth: '100%', height: 'auto' }}
                />
                {/* Interaction Canvas (Mask) */}
                <canvas
                    ref={maskCanvasRef}
                    className="absolute top-0 left-0 cursor-crosshair touch-none"
                    style={{ width: '100%', height: '100%' }}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                />
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-center gap-6 w-full max-w-2xl bg-white dark:bg-dark-card p-6 rounded-2xl shadow-xl border border-gray-100 dark:border-dark-border">
                <div className="flex items-center gap-4 w-full sm:w-auto flex-1">
                    <div className="flex flex-col w-full">
                        <div className="flex justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Brush Size</span>
                            <span className="text-xs text-gray-500">{brushSize}px</span>
                        </div>
                        <input
                            type="range"
                            min="5"
                            max="150"
                            value={brushSize}
                            onChange={(e) => setBrushSize(Number(e.target.value))}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-amber-500"
                        />
                    </div>
                </div>

                <div className="flex gap-3 w-full sm:w-auto">
                    <button
                        onClick={onCancel}
                        className="flex-1 px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition font-medium"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleProcess}
                        className="flex-1 px-8 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-lg shadow-amber-500/30 transition transform hover:-translate-y-0.5 active:translate-y-0"
                    >
                        Remove Watermark
                    </button>
                </div>
            </div>
        </div>
    );
};
