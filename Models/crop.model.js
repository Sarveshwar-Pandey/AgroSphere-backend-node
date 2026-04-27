const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const LocationSchema = new Schema(
  {
    lat: { type: Number, required: true },
    lon: { type: Number, required: true },
  },
  { _id: false }
);

const CropSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users', index: true, required: true },
    cropName: { type: String, required: true, trim: true },
    area: { type: Number, required: true },
    unit: { type: String, default: 'hectare' },
    location: { type: LocationSchema, default: null },
    analysis: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const CropModel = mongoose.model('crops', CropSchema);
module.exports = CropModel;

