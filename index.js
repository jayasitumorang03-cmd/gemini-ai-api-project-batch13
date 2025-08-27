import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import { GoogleGenerativeAI } from '@google/generative-ai';

const app = express();
const upload = multer();
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const GEMINI_MODEL = 'gemini-2.5-flash';

console.log('Loaded API key:', process.env.GEMINI_API_KEY);

app.use(express.json());

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server ready on http://localhost:${PORT}`);
});

// Helper to extract text from Gemini API response
function extractText(resp) {
  try {
    const text =
      resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
      resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
      resp?.response?.candidates?.[0]?.content?.text;

    return text ?? JSON.stringify(resp, null, 2);
  } catch (err) {
    console.error('Error extracting text:', err);
    return JSON.stringify(resp, null, 2);
  }
}

// 1. POST /generate-text endpoint
app.post('/generate-text', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const model = ai.getGenerativeModel({ model: GEMINI_MODEL });

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }]
    });

    res.json({ result: extractText(result) });
  } catch (err) {
    console.error('Error generating text:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. POST /generate-from-image endpoint
app.post('/generate-from-image', upload.single('image'), async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || !req.file) {
      return res.status(400).json({ error: 'Prompt and image are required' });
    }

    const imageBase64 = req.file.buffer.toString('base64');

    const model = ai.getGenerativeModel({ model: GEMINI_MODEL });

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: imageBase64
              }
            }
          ]
        }
      ]
    });

    res.json({ result: extractText(result) });
  } catch (err) {
    console.error('Error generating from image:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. POST /generate-from-document endpoint
app.post('/generate-from-document', upload.single('document'), async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'Document file is required' });
    }

    const docBase64 = req.file.buffer.toString('base64');

    const model = ai.getGenerativeModel({ model: GEMINI_MODEL });

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt || "Ringkas dokumen berikut:" },
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: docBase64
              }
            }
          ]
        }
      ]
    });

    res.json({ result: extractText(result) });
  } catch (err) {
    console.error('Error generating from document:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. POST /generate-from-audio endpoint
app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }

    const audioBase64 = req.file.buffer.toString('base64');

    const model = ai.getGenerativeModel({ model: GEMINI_MODEL });

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt || "Transkrip audio berikut:" },
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: audioBase64,
              },
            },
          ],
        },
      ],
    });

    res.json({ result: extractText(result) });
  } catch (err) {
    console.error('Error generating from audio:', err);
    res.status(500).json({ error: err.message });
  }
});
