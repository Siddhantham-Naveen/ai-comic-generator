// This serverless function handles the request to generate an image for a single panel.

import fetch from 'node-fetch';

export default async function handler(request, response) {
    if (request.method !== 'POST') {
        return response.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const { prompt: imagePrompt } = request.body;
        if (!imagePrompt) {
            return response.status(400).json({ error: 'Image prompt is required.' });
        }

        const API_KEY = process.env.GEMINI_API_KEY;

        const payload = { 
            instances: [{ prompt: `${imagePrompt}, vibrant comic book art style, dynamic lighting, detailed illustration` }],
            parameters: { "sampleCount": 1 } 
        };
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${API_KEY}`;
        
        const apiResponse = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!apiResponse.ok) {
            const errorData = await apiResponse.json();
            console.error("Image API Error:", errorData);
            throw new Error(`Image API request failed with status ${apiResponse.status}`);
        }

        const result = await apiResponse.json();
        const base64Data = result.predictions?.[0]?.bytesBase64Encoded;

        if (!base64Data) {
            throw new Error("Image generation from API returned no data.");
        }

        // Send the image data back to the user's browser.
        response.status(200).json({ base64Data: base64Data });

    } catch (error) {
        console.error('Server Image Error:', error);
        response.status(500).json({ error: 'Failed to generate image.' });
    }
}

