// controllers/crop.controller.js
const CropModel = require('../Models/crop.model');
const { GoogleGenAI } = require("@google/genai");
const { parseLLMResponse } = require('../Utils/parseLLMResponse');

const apiKey = process.env.AGRI_ASSIST_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

/**
 * Helper: resolve userId from several places.
 * Priority: req.user -> req.body.userId -> req.query.userId -> null (public)
 */
const resolveUserId = (req) => {
  return req.user?._id || req.user?.id || req.body?.userId || req.query?.userId || null;
};

// Get all crops (if userId available, will filter by it; otherwise returns all)
const getCrops = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    const filter = userId ? { userId } : {};
    const crops = await CropModel.find(filter).sort({ createdAt: -1 });
    return res.json({ success: true, crops });
  } catch (error) {
    console.error('Error fetching crops:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch crops' });
  }
};

// Get single crop (if userId present, ensure ownership; otherwise return crop)
const getCrop = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    const query = userId ? { _id: req.params.id, userId } : { _id: req.params.id };

    const crop = await CropModel.findOne(query);

    if (!crop) {
      return res.status(404).json({ success: false, error: 'Crop not found' });
    }

    return res.json({ success: true, crop });
  } catch (error) {
    console.error('Error fetching crop:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch crop' });
  }
};

// Create new crop (userId optional)
const createCrop = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    const { cropName, area, unit, location } = req.body;

    // Validate request body
    if (!cropName || area === undefined || area === null) {
      return res.status(400).json({ success: false, error: 'Missing required fields: cropName and area are required' });
    }

    // Location is optional now — if provided, validate shape
    let locObj = null;
    if (location !== undefined && location !== null) {
      if (typeof location !== 'object') {
        return res.status(400).json({ success: false, error: 'Location must be an object with lat and lon' });
      }
      if (location.lat === undefined || location.lon === undefined) {
        return res.status(400).json({ success: false, error: 'Location must contain both lat and lon' });
      }
      locObj = { lat: Number(location.lat), lon: Number(location.lon) };
      if (!Number.isFinite(locObj.lat) || !Number.isFinite(locObj.lon)) {
        return res.status(400).json({ success: false, error: 'Invalid location coordinates' });
      }
    }

    const crop = new CropModel({
      userId: userId ,
      cropName,
      area: Number(area),
      unit: unit || 'hectare',
      location: locObj
    });

    const saved = await crop.save();

    // Optionally get AI recommendations (non-blocking; failures are ignored)
    if (ai) {
      try {
        const prompt = `Farmer has crop ${saved.cropName}, area ${saved.area} ${saved.unit}` +
          (saved.location ? `, location latitude ${saved.location.lat} longitude ${saved.location.lon}` : '') +
          `. Provide detailed recommendations including:
1. Recommended fertilizers (specific names and quantities)
2. Best seed varieties
3. Expected duration from sowing to harvest
4. Step-by-step cultivation process
5. Potential risks and diseases
6. Harvest time recommendations

Format your response in a clear, structured way. Use bullet points or numbered lists.`;

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            systemInstruction: "You are an Agriculture expert and Agronomist. Provide detailed, practical farming advice in simple English. Format responses clearly with sections for fertilizers, seeds, duration, steps, and risks."
          },
        });

        const rawText = response.text || JSON.stringify(response, null, 2);
        const parsed = parseLLMResponse(rawText);

        saved.analysis = parsed;
        await saved.save();
      } catch (aiError) {
        console.error('Error getting AI recommendations (non-fatal):', aiError);
      }
    }

    const finalCrop = await CropModel.findById(saved._id);

    res.setHeader('Content-Type', 'application/json');
    return res.status(201).json({
      success: true,
      crop: finalCrop,
      message: 'Crop created successfully'
    });
  } catch (error) {
    console.error('Error creating crop:', error);
    res.setHeader('Content-Type', 'application/json');
    return res.status(500).json({
      success: false,
      error:  'Failed to create crop',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Get crop recommendations from chatbot (AI required)
const getCropRecommendations = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    const cropId = req.params.id;

    const query = userId ? { _id: cropId, userId } : { _id: cropId };
    const crop = await CropModel.findOne(query);
    if (!crop) {
      return res.status(404).json({ success: false, error: 'Crop not found' });
    }

    if (!ai) {
      return res.status(500).json({ success: false, error: 'AI service not configured' });
    }

    const prompt = `Farmer has crop ${crop.cropName}, area ${crop.area} ${crop.unit}` +
      (crop.location ? `, location latitude ${crop.location.lat} longitude ${crop.location.lon}` : '') +
      `. Provide detailed recommendations including:
1. Recommended fertilizers (specific names and quantities)
2. Best seed varieties
3. Expected duration from sowing to harvest
4. Step-by-step cultivation process
5. Potential risks and diseases
6. Harvest time recommendations

Format your response in a clear, structured way. Use bullet points or numbered lists.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an Agriculture expert and Agronomist. Provide detailed, practical farming advice in simple English. Format responses clearly with sections for fertilizers, seeds, duration, steps, and risks."
      },
    });

    const rawText = response.text || JSON.stringify(response, null, 2);
    const parsed = parseLLMResponse(rawText);

    crop.analysis = parsed;
    await crop.save();

    return res.json({
      success: true,
      raw: rawText,
      parsed
    });
  } catch (error) {
    console.error('Error getting crop recommendations:', error);
    return res.status(500).json({ success: false, error: 'Failed to get recommendations' });
  }
};

// Save analysis to crop
const saveAnalysis = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    const cropId = req.params.id;
    const { parsed } = req.body;

    const query = userId ? { _id: cropId, userId } : { _id: cropId };
    const crop = await CropModel.findOne(query);

    if (!crop) {
      return res.status(404).json({ success: false, error: 'Crop not found' });
    }

    crop.analysis = parsed;
    await crop.save();

    return res.json({ success: true, crop });
  } catch (error) {
    console.error('Error saving analysis:', error);
    return res.status(500).json({ success: false, error: 'Failed to save analysis' });
  }
};

// Update crop (ownership enforced if userId provided)
const updateCrop = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    const cropId = req.params.id;
    const updates = req.body;

    const query = userId ? { _id: cropId, userId } : { _id: cropId };
    const crop = await CropModel.findOneAndUpdate(query, updates, { new: true });

    if (!crop) {
      return res.status(404).json({ success: false, error: 'Crop not found' });
    }

    return res.json({ success: true, crop });
  } catch (error) {
    console.error('Error updating crop:', error);
    return res.status(500).json({ success: false, error: 'Failed to update crop' });
  }
};

// Delete crop (ownership enforced if userId provided)
const deleteCrop = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    const cropId = req.params.id;

    const query = userId ? { _id: cropId, userId } : { _id: cropId };
    const crop = await CropModel.findOneAndDelete(query);

    if (!crop) {
      return res.status(404).json({ success: false, error: 'Crop not found' });
    }

    return res.json({ success: true, message: 'Crop deleted successfully' });
  } catch (error) {
    console.error('Error deleting crop:', error);
    return res.status(500).json({ success: false, error: 'Failed to delete crop' });
  }
};

module.exports = {
  getCrops,
  getCrop,
  createCrop,
  getCropRecommendations,
  saveAnalysis,
  updateCrop,
  deleteCrop
};
