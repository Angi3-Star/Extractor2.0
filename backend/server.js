const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { generateColorScale, generateCSSVariables } = require('./colorUtils');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Initialize Express app
const app = express();
app.use(cors());
const PORT = process.env.PORT || 3000;

// Configure multer for file uploads (memory storage)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    geminiConfigured: !!process.env.GEMINI_API_KEY
  });
});

// Main endpoint: Extract color theme from image
app.post('/api/extract-theme', upload.single('image'), async (req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        error: 'No image file uploaded',
        message: 'Please upload an image file (PNG, JPG, GIF, etc.)'
      });
    }

    console.log(`Processing image: ${req.file.originalname} (${req.file.size} bytes)`);

    // Convert image buffer to base64 for Gemini
    const base64Image = req.file.buffer.toString('base64');

    // Initialize Gemini Flash model for faster processing
    const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash' });

    // Detailed prompt for color extraction
    const prompt = `You are a professional color analyst. Analyze this image and extract its color theme.

Instructions:
1. Identify the PRIMARY color - the most dominant/brand color in the image
2. Identify the SECONDARY color - the second most prominent color
3. Identify the ACCENT color - a highlight or complementary color
4. Suggest a BACKGROUND color - should be neutral and complement the palette
5. Suggest a TEXT color - must have good contrast for readability (typically dark for light backgrounds)
6. Provide a creative, descriptive THEME NAME
7. Write a brief DESCRIPTION of the color palette and its mood

Important rules:
- Return ONLY valid JSON, no markdown formatting
- Use uppercase hex codes (e.g., #FF5733)
- Ensure text color contrasts well with background
- Make the theme name creative and descriptive

Return this exact JSON structure:
{
  "primary": "#HEXCODE",
  "secondary": "#HEXCODE",
  "accent": "#HEXCODE",
  "background": "#HEXCODE",
  "textColor": "#HEXCODE",
  "themeName": "Theme Name",
  "description": "Brief description of the color palette"
}`;

    // Call Gemini API with image and prompt
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: req.file.mimetype,
          data: base64Image
        }
      }
    ]);

    // Extract response text
    const response = result.response;
    const textResponse = response.text();

    console.log('Gemini Response received, parsing...');

    // Clean the response - remove any markdown code blocks if present
    let cleanJson = textResponse
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .replace(/`/g, '')
      .trim();

    // Parse the JSON
    let themeData;
    try {
      themeData = JSON.parse(cleanJson);
    } catch (parseError) {
      console.error('JSON Parse Error:', parseError);
      console.log('Raw response:', textResponse);
      return res.status(500).json({
        error: 'Failed to parse AI response',
        details: 'The AI response was not valid JSON'
      });
    }

    // Validate required fields
    const requiredFields = ['primary', 'secondary', 'accent', 'background', 'textColor', 'themeName'];
    const missingFields = requiredFields.filter(field => !themeData[field]);

    if (missingFields.length > 0) {
      return res.status(500).json({
        error: 'Incomplete theme data',
        missingFields: missingFields
      });
    }

    // Generate color scales (50-950) for each extracted color
    console.log('Generating color scales...');
    themeData.primaryScale = generateColorScale(themeData.primary);
    themeData.secondaryScale = generateColorScale(themeData.secondary);
    themeData.accentScale = generateColorScale(themeData.accent);

    // Generate complete CSS variables
    themeData.cssVariables = generateCSSVariables(themeData);

    // Add metadata
    themeData.metadata = {
      extractedAt: new Date().toISOString(),
      imageName: req.file.originalname,
      imageSize: req.file.size,
      model: 'gemini-3.5-flash'
    };

    console.log(`Theme extracted successfully: ${themeData.themeName}`);

    // Send response
    res.json(themeData);

  } catch (error) {
    console.error('Error extracting theme:', error);

    // Handle specific error types
    if (error.message.includes('API key')) {
      return res.status(401).json({
        error: 'Invalid Gemini API key',
        message: 'Please check your GEMINI_API_KEY in the .env file'
      });
    }

    if (error.message.includes('Only image files')) {
      return res.status(400).json({
        error: 'Invalid file type',
        message: error.message
      });
    }

    res.status(500).json({
      error: 'Failed to extract color theme',
      message: error.message
    });
  }
});

// Serve the frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

// Start server (only if run directly for local development)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('=================================');
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📍 Visit: http://localhost:${PORT}`);
    console.log(`🔑 Gemini API: ${process.env.GEMINI_API_KEY ? 'Configured ✓' : 'NOT CONFIGURED ✗'}`);
    console.log('=================================');
  });
}

module.exports = app;