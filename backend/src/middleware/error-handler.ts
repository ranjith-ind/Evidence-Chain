import { Request, Response, NextFunction } from 'express'
import multer from 'multer'

export class AppError extends Error {
  public statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.statusCode = statusCode
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  let statusCode = 500
  let errorMessage = err.message || 'Internal Server Error'

  if (err instanceof AppError) {
    statusCode = err.statusCode
  } else if (
    err instanceof multer.MulterError ||
    errorMessage.includes('Security Restriction') ||
    errorMessage.includes('forbidden') ||
    errorMessage.includes('File too large')
  ) {
    statusCode = 400
  }

  // Log error message safely without logging private keys or full trace payload
  console.error(`[API Error ${statusCode}]:`, errorMessage)

  res.status(statusCode).json({
    error: errorMessage,
    statusCode,
  })
}
