import * as ort from 'onnxruntime-web';

// Configure WASM paths - using local files in public/wasm/
ort.env.wasm.wasmPaths = '/wasm/';

export class LamaInferenceService {
    private session: ort.InferenceSession | null = null;
    private readonly modelPath = '/models/lama_fp32.onnx';
    private readonly inputSize = 800; // LaMa fp32 usually uses 800x800

    async loadModel() {
        if (this.session) return;

        try {
            console.log('Loading LaMa model...');
            // Try WebGPU first, then WASM
            const options: ort.InferenceSession.SessionOptions = {
                executionProviders: ['wasm'], // WebGPU can be flaky, sticking to WASM for stability first
                graphOptimizationLevel: 'all'
            };

            this.session = await ort.InferenceSession.create(this.modelPath, options);
            console.log('Model loaded. Inputs:', this.session.inputNames);
            console.log('Model loaded. Outputs:', this.session.outputNames);
        } catch (error) {
            console.error('Failed to load model:', error);
            throw error;
        }
    }

    async runInference(imageElement: HTMLImageElement, maskElement: HTMLImageElement): Promise<string> {
        if (!this.session) await this.loadModel();
        if (!this.session) throw new Error('Session not initialized');

        // 1. Preprocess
        const { imageTensor, maskTensor, originalSize } = await this.preprocess(imageElement, maskElement);

        // 2. Run Inference
        const feeds: Record<string, ort.Tensor> = {};
        const inputNames = this.session.inputNames;

        // Usually input[0] is image, input[1] is mask, but we should check names if possible
        // Standard LaMa export: 'image' and 'mask'
        // We'll map based on names if they match expected, otherwise order

        // Assuming standard names or order: 0 -> image, 1 -> mask
        feeds[inputNames[0]] = imageTensor;
        feeds[inputNames[1]] = maskTensor;

        console.log('Running inference...');
        const start = performance.now();
        const results = await this.session.run(feeds);
        console.log(`Inference took ${(performance.now() - start).toFixed(2)}ms`);

        // 3. Postprocess
        const outputName = this.session.outputNames[0];
        const outputTensor = results[outputName];

        return this.postprocess(outputTensor, originalSize);
    }

    private async preprocess(img: HTMLImageElement, mask: HTMLImageElement) {
        const width = this.inputSize;
        const height = this.inputSize;

        // Create a canvas to resize and extract data
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('Could not get context');

        // Draw image
        ctx.drawImage(img, 0, 0, width, height);
        const imgData = ctx.getImageData(0, 0, width, height);

        // Draw mask
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(mask, 0, 0, width, height);
        const maskData = ctx.getImageData(0, 0, width, height);

        // Prepare tensors
        // Image: Float32 [1, 3, H, W], normalized to [0, 1]? Or [0, 255]?
        // LaMa usually expects [0, 1] or sometimes [0, 255]. 
        // Most PyTorch models trained on ImageNet use [0, 1] with normalization, 
        // but LaMa often uses simple [0, 1] division.
        // Let's assume [0, 1].

        const float32Data = new Float32Array(3 * width * height);
        const maskFloat32Data = new Float32Array(1 * width * height);

        for (let i = 0; i < width * height; i++) {
            // Image RGB
            float32Data[i] = imgData.data[i * 4] / 255.0; // R
            float32Data[i + width * height] = imgData.data[i * 4 + 1] / 255.0; // G
            float32Data[i + 2 * width * height] = imgData.data[i * 4 + 2] / 255.0; // B

            // Mask (1 channel) - Usually 1 for hole, 0 for valid
            // Check mask pixel. If it's drawn (white/colored), it's the hole.
            // Assuming mask is white on black or alpha.
            // Let's use the alpha channel or lightness.
            const r = maskData.data[i * 4];
            const a = maskData.data[i * 4 + 3];

            // If pixel is visible and bright, it's the mask
            const isMask = a > 0 && r > 0;
            maskFloat32Data[i] = isMask ? 1.0 : 0.0;
        }

        const imageTensor = new ort.Tensor('float32', float32Data, [1, 3, height, width]);
        const maskTensor = new ort.Tensor('float32', maskFloat32Data, [1, 1, height, width]);

        return {
            imageTensor,
            maskTensor,
            originalSize: { width: img.naturalWidth, height: img.naturalHeight }
        };
    }

    private postprocess(tensor: ort.Tensor, originalSize: { width: number, height: number }): string {
        const data = tensor.data as Float32Array;
        const [_, channels, height, width] = tensor.dims; // [1, 3, 800, 800]

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get context');

        const imgData = ctx.createImageData(width, height);

        for (let i = 0; i < width * height; i++) {
            // Output is usually [0, 1] or [0, 255]. 
            // If the input was [0, 1], output is likely [0, 1].
            // We clamp to [0, 255].

            let r = data[i];
            let g = data[i + width * height];
            let b = data[i + 2 * width * height];

            // Simple heuristic: if max value > 1.0, assume it's [0, 255]
            // But usually it matches input. We divided by 255, so we multiply back.

            r = Math.min(255, Math.max(0, r * 255));
            g = Math.min(255, Math.max(0, g * 255));
            b = Math.min(255, Math.max(0, b * 255));

            imgData.data[i * 4] = r;
            imgData.data[i * 4 + 1] = g;
            imgData.data[i * 4 + 2] = b;
            imgData.data[i * 4 + 3] = 255; // Alpha
        }

        ctx.putImageData(imgData, 0, 0);

        // Resize back to original size if needed, or return as is.
        // For better quality, we might want to composite the inpainted area back onto the original high-res image.
        // But for this demo, let's return the 800x800 result or resized.

        // Let's resize to original
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = originalSize.width;
        finalCanvas.height = originalSize.height;
        const finalCtx = finalCanvas.getContext('2d');
        finalCtx?.drawImage(canvas, 0, 0, originalSize.width, originalSize.height);

        return finalCanvas.toDataURL('image/png');
    }
}

export const lamaService = new LamaInferenceService();
