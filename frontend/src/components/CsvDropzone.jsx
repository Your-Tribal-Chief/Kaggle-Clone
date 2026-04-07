// ============================================================
// components/CsvDropzone.jsx
// Drag-and-drop CSV uploader with XMLHttpRequest progress bar
// ============================================================
import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function CsvDropzone({ onUpload, uploading }) {
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStatus, setUploadStatus] = useState(null) // 'uploading' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState(null)
  const inputRef = useRef(null)

  const validateFile = (file) => {
    if (!file) return 'No file selected.'
    const ext = file.name.split('.').pop().toLowerCase()
    if (ext !== 'csv') return 'Only CSV files are accepted.'
    if (file.size > 50 * 1024 * 1024) return 'File must be under 50 MB.'
    return null
  }

  const handleFile = useCallback((file) => {
    const err = validateFile(file)
    if (err) {
      setErrorMsg(err)
      setSelectedFile(null)
      return
    }
    setErrorMsg(null)
    setSelectedFile(file)
    setUploadStatus(null)
    setUploadProgress(0)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }, [handleFile])

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => setIsDragging(false)

  const handleInputChange = (e) => {
    handleFile(e.target.files[0])
  }

  const handleSubmit = async () => {
    if (!selectedFile || uploading) return

    setUploadStatus('uploading')
    setUploadProgress(0)
    setErrorMsg(null)

    try {
      // Use XMLHttpRequest for real upload progress tracking
      await onUpload(selectedFile, (progress) => {
        setUploadProgress(progress)
      })
      setUploadStatus('success')
      setUploadProgress(100)
    } catch (err) {
      setUploadStatus('error')
      setErrorMsg(err.message || 'Upload failed. Please try again.')
    }
  }

  const resetUpload = () => {
    setSelectedFile(null)
    setUploadProgress(0)
    setUploadStatus(null)
    setErrorMsg(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <motion.div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !selectedFile && inputRef.current?.click()}
        animate={{
          borderColor: isDragging ? '#6366f1' : selectedFile ? '#10b981' : '#ffffff10',
          backgroundColor: isDragging ? 'rgba(99,102,241,0.08)' : 'transparent',
        }}
        transition={{ duration: 0.2 }}
        className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${
          selectedFile ? 'border-emerald-500/40' : 'hover:border-brand-600/50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={handleInputChange}
          className="hidden"
          id="csv-upload-input"
        />

        <AnimatePresence mode="wait">
          {!selectedFile ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center transition-all duration-200 ${
                isDragging ? 'bg-brand-500/20' : 'bg-dark-600'
              }`}>
                <svg className={`w-8 h-8 transition-colors ${isDragging ? 'text-brand-400' : 'text-slate-500'}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <div>
                <p className="text-white font-semibold text-base">
                  {isDragging ? 'Drop your CSV here!' : 'Drag & Drop your prediction CSV'}
                </p>
                <p className="text-slate-500 text-sm mt-1">or <span className="text-brand-400 font-medium">browse to select</span></p>
                <p className="text-slate-600 text-xs mt-2">CSV format · Max 50 MB · Must have a "label" column</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="selected"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-3"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 flex items-center justify-center">
                <svg className="w-7 h-7 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{selectedFile.name}</p>
                <p className="text-slate-500 text-xs mt-1">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
              {uploadStatus !== 'uploading' && (
                <button
                  onClick={(e) => { e.stopPropagation(); resetUpload() }}
                  className="text-xs text-slate-500 hover:text-red-400 transition-colors"
                >
                  Remove file
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Error Message */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20"
          >
            <svg className="w-4 h-4 text-red-400 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <p className="text-red-400 text-sm">{errorMsg}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Progress Bar */}
      <AnimatePresence>
        {uploadStatus === 'uploading' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <span className="w-3 h-3 border-2 border-brand-500 border-t-transparent rounded-full animate-spin inline-block" />
                Uploading & evaluating...
              </span>
              <span className="text-brand-400 font-semibold">{uploadProgress}%</span>
            </div>
            <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-500 to-violet-500 rounded-full"
                animate={{ width: `${uploadProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Result Placeholder */}
      <AnimatePresence>
        {uploadStatus === 'success' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20"
          >
            <svg className="w-4 h-4 text-emerald-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <p className="text-emerald-400 text-sm font-medium">Submission evaluated successfully!</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submit Button */}
      {selectedFile && uploadStatus !== 'success' && (
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={handleSubmit}
          disabled={uploadStatus === 'uploading'}
          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          id="submit-prediction-btn"
        >
          {uploadStatus === 'uploading' ? 'Evaluating...' : 'Submit Prediction'}
        </motion.button>
      )}
    </div>
  )
}
