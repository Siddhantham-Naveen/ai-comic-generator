// This is a serverless function that will run on Node.js.
// It handles the request to generate the comic script.

// We need to use a library to make API calls from the server. 'node-fetch' is a common choice.
import fetch from 'node-fetch';

export default async function handler(request, response) {
    // We only accept POST requests to this endpoint.
    if (request.method !== 'POST') {
        return response.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const { prompt: userPrompt } = request.body;
        if (!userPrompt) {
            return response.status(400).json({ error: 'Prompt is required.' });
        }

        // IMPORTANT: Your secret API key is stored in an "environment variable" on the server.
        // It's not visible to the public.
        const API_KEY = process.env.GEMINI_API_KEY;
        if (!API_KEY) {
            return response.status(500).json({ error: 'API key is not configured on the server.' });
        }

        const systemPrompt = `You are a creative comic book writer. Your task is to take a user's idea and turn it into a 10 to 12 panel comic script. 
        For each panel, you must provide:
        1.  A panel number.
        2.  A detailed 'image_prompt' for an AI image generator. This prompt should describe the scene, characters, actions, emotions, and overall style in a visually rich way. Use a "comic book art" style.
        3.  A short, punchy 'caption' for the narrative box.
        4.  'dialogue' as an array of objects, each with a 'character' and their 'line'. If there's no dialogue, provide an empty array.
        
        You MUST respond with only a valid JSON object following the specified schema.`;
        
        const payload = {
            contents: [{ parts: [{ text: userPrompt }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            panel: { type: "NUMBER" },
                            image_prompt: { type: "STRING" },
                            caption: { type: "STRING" },
                            dialogue: {
                                type: "ARRAY",
                                items: {
                                    type: "OBJECT",
                                    properties: {
                                        character: { type: "STRING" },
                                        line: { type: "STRING" }
                                    },
                                    required: ["character", "line"]
                                }
                            }
                        },
                        required: ["panel", "image_prompt", "caption", "dialogue"]
                    }
                }
            }
        };

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${API_KEY}`;
        
        const apiResponse = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!apiResponse.ok) {
            const errorData = await apiResponse.json();
            console.error("API Error:", errorData);
            throw new Error(`API request failed with status ${apiResponse.status}`);
        }

        const result = await apiResponse.json();
        const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
        
        // Send the resulting JSON script back to the user's browser.
        response.status(200).json(JSON.parse(text));

    } catch (error) {
        console.error('Server Error:', error);
        response.status(500).json({ error: 'Failed to generate comic script.' });
    }
}

