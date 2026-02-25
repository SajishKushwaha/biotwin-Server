
const ResumeSchema = new mongoose.Schema({
    fileName: String,
    filePath: String,
    fileType: String,
    size: Number,
    uploadedAt: { type: Date, default: Date.now },
    analysis: {
        keywords: [String],
        entities: Array
    }
});