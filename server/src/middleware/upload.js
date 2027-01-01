import multer from "multer";

const upload = multer({
    storage: multer.memoryStorage(), // keep the file in memory only, never write it to disk
    limits: {fileSize: 5 * 1024 * 1024, files: 1}, // 5MB, one file
});

// Wraps multer so upload problems come back as clean JSON instead of a crash
export function uploadStatement(req, res, next) {
    upload.single("file")(req, res, (err) => {
        if(!err) return next();
        if(err.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({code: "FILE_TOO_LARGE", message: "That file is too large. The limit is 5 MB."});
        }
        return res.status(400).json({code: "UPLOAD_ERROR", message: "Could not read the uploaded file."});
    });
}