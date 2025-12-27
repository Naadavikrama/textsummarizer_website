// Import necessary packages
const express = require('express');
const cors = require('cors');
require('dotenv').config(); // Load environment variables from .env file

// Create an Express application
const app = express();
const PORT = 3000;

// Middleware setup
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(express.json()); // Allow the server to accept JSON in the request body
app.use(express.static('public')); // Serve the frontend files from the 'public' directory

// --- The Main API Endpoint for Summarization ---
app.post('/summarize', async (req, res) => {
    const { text } = req.body;
    const apiKey = process.env.TEXTRAZOR_API_KEY;

    if (!apiKey || apiKey === 'YOUR_KEY_HERE') {
        return res.status(500).json({ error: 'TextRazor API key is not configured on the server.' });
    }
    if (!text) {
        return res.status(400).json({ error: 'No text provided to summarize.' });
    }

    try {
        const apiUrl = 'https://api.textrazor.com/';
        const body = new URLSearchParams();
        body.append('text', text);
        body.append('extractors', 'topics,sentences');

        const textRazorResponse = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'X-TextRazor-Key': apiKey,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: body
        });

        const result = await textRazorResponse.json();

        if (!textRazorResponse.ok || !result.ok) {
            throw new Error(`TextRazor API error: ${result.error || 'Unknown error'}`);
        }
        
        if (!result.response) {
            throw new Error('Invalid response structure from TextRazor API.');
        }

        let sentences;
        const { topics } = result.response;

        if (Array.isArray(result.response.sentences) && result.response.sentences.length > 0) {
            sentences = result.response.sentences.map(s => text.substring(s.position, s.position + s.length));
        } else {
            sentences = text.split('.').filter(sentence => sentence.trim().length > 0).map(s => s.trim() + '.');
        }

        const highRelevanceTopics = (Array.isArray(topics) ? topics.filter(topic => topic.score > 0.2) : [])
                                      .map(t => t.label);

        if (highRelevanceTopics.length === 0) {
            const summary = sentences.slice(0, 3).join(' ');
            return res.json({ summary: summary });
        }

        const scoredSentences = sentences.map(sentenceText => {
            let score = 0;
            for (const label of highRelevanceTopics) {
                if (sentenceText.toLowerCase().includes(label.toLowerCase())) score++;
            }
            return { text: sentenceText, score };
        });

        scoredSentences.sort((a, b) => b.score - a.score);

        // --- NEW LOGIC: Create a short, bulleted list ---
        // 1. Take the top 3 sentences instead of 5 to make it shorter.
        const topSentences = scoredSentences.slice(0, 3).map(s => s.text);
        
        // 2. Format each sentence as a bullet point and join with a newline.
        const bulletPointSummary = topSentences.map(sentence => `• ${sentence}`).join('\n\n');

        // Send the new bulleted summary to the frontend
        res.json({ summary: bulletPointSummary });

    } catch (error) {
        console.error('Error during summarization:', error);
        res.status(500).json({ error: 'Failed to summarize text.' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
