require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const authRoutes = require('./routes/auth');
const app = express();
const axios = require("axios");
const FormData = require('form-data');
const authMiddleware = require('./routes/authMiddleware');
//  Enable CORS for all origins
app.use(cors({ origin: '*', optionsSuccessStatus: 200 }));
app.use(express.json());
// Ensure 'uploads' folder exists
app.use('/api/auth', authRoutes);
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('MongoDB Connected'))
.catch(err => console.error('MongoDB Connection Error:', err));
// const ResumeSchema = new mongoose.Schema({
//     fileName: String,
//     filePath: String,
//     fileType: String,
//     size: Number,
//     uploadedAt: { type: Date, default: Date.now }
// });
const ResumeSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: String,
    filePath: String,
    fileType: String,
    size: Number,
    extractedText: String,
    keywords: [String],
    resumeStructure: Object,
    jobMatch: Object,
    resumeScore: Number,
    summary: { type: Object, required: false } ,
    improvement_suggestions:  { type: Object, required: false } ,
    ats_result:{ type: Object, required: false } ,
    uploadedAt: { type: Date, default: Date.now }
});
// const Resume = mongoose.model('Resume', ResumeSchema);
const Resume = mongoose.model('Resume', ResumeSchema, 'Resume'); 

const uploadPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
}

// ✅ Configure Multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    },
});

const upload = multer({ storage: storage });

// Serve uploaded files statically so they can be accessed from the frontend
app.use('/uploads', express.static(uploadPath));

//  File upload endpoint
// app.post('/upload',authMiddleware, upload.single('file'), async(req, res) => {
//     if (!req.file) {
//         return res.status(400).json({ error: 'No file uploaded' });
//     }
//     const newResume = new Resume({
//         userId: req.user.userId,
//         fileName: req.file.filename,
//         filePath: `/uploads/${req.file.filename}`,
//         fileType: req.file.mimetype,
//         size: req.file.size
//     });

//     await newResume.save(); 
//     try {
//         const formData = new FormData();
//         formData.append("file", fs.createReadStream(req.file.path));

//         const aiResponse = await axios.post("http://127.0.0.1:8000/analyze-resume/", formData, {
//             headers: { ...formData.getHeaders() },
//         });
//         if (!aiResponse.data || typeof aiResponse.data !== "object") {
//             throw new Error("Invalid AI response format");
//         }
//         const { extracted_text, keywords,resume_structure,job_match ,resume_score,summary,improvement_suggestions,ats_result} = aiResponse.data;
//         if (!extracted_text || !keywords) {
//             return res.status(500).json({ success: false, message: 'AI analysis failed to extract required data' });
//         }
//         const updatedResume = await Resume.findByIdAndUpdate(
//             newResume._id, 
//             {
//                 extractedText: extracted_text,
//                 keywords: keywords,
//                 resumeStructure: resume_structure,
//                 jobMatch: job_match,
//                 resumeScore: Number(resume_score.resume_score),
//                 summary: summary || { text: "No summary provided" },
//                 improvement_suggestions: improvement_suggestions,
//                 ats_result:ats_result
//             }, 
//             { new: true }
//         );
//         res.json({
//             success: true,
//             message: 'Resume uploaded & analyzed successfully',
//             file: updatedResume
//         });
//     } catch (error) {
//         console.error('AI Analysis Error:', error);
//         res.status(500).json({ success: false, message: 'Uploaded but AI analysis failed', file: newResume });
//     }
// });
app.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  // Debug logs to help diagnose upload issues
  console.log('Upload endpoint hit');
  console.log('Authenticated user:', req.user);
  console.log('Multer file object:', req.file);

  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized: no user in request' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const newResume = new Resume({
    userId: req.user.userId,
    fileName: req.file.filename,
    filePath: `/uploads/${req.file.filename}`,
    fileType: req.file.mimetype,
    size: req.file.size
  });

  await newResume.save();

  try {
    const formData = new FormData();
    formData.append("file", fs.createReadStream(req.file.path));

    const aiResponse = await axios.post(
      "http://127.0.0.1:8000/analyze-lab-report/",
      formData,
      { headers: formData.getHeaders() }
    );

    const { biomarkers, preview_text } = aiResponse.data || {};
    console.log('AI response data:', aiResponse.data);
    console.log(biomarkers)
    const updated = await Resume.findByIdAndUpdate(
      newResume._id,
      {
        extractedText: preview_text,
        biomarkers: biomarkers
      },
      { new: true }
    );

    res.json({
      success: true,
      message: "Lab report uploaded & analyzed",
      data: updated
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Lab AI processing failed",
      file: newResume
    });
  }
});
;

// ✅ Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
