import multer from 'multer'
import path from 'path'
import { config } from '../config'

// Executable and unsafe file extensions forbidden for upload
const FORBIDDEN_EXTENSIONS = new Set([
  '.exe',
  '.dll',
  '.bat',
  '.cmd',
  '.sh',
  '.msi',
  '.vbs',
  '.ps1',
  '.scr',
  '.jar',
  '.com',
  '.sys',
  '.drv',
  '.cpl',
])

const storage = multer.memoryStorage()

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase()

  if (FORBIDDEN_EXTENSIONS.has(ext)) {
    return cb(
      new Error(`Security Restriction: Executable file extension '${ext}' is forbidden.`),
    )
  }

  cb(null, true)
}

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: config.maxFileSizeBytes,
  },
  fileFilter,
})
