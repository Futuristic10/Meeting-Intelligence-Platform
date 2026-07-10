'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUiStore } from '@/stores/ui-store';
import { api } from '@/lib/api';
import { MAX_FILE_SIZE_MB, SUPPORTED_AUDIO_FORMATS } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileAudio, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function UploadDialog() {
  const router = useRouter();
  const { uploadDialogOpen, setUploadDialogOpen } = useUiStore();
  
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [templates, setTemplates] = useState<{id: string, name: string}[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

  useEffect(() => {
    if (uploadDialogOpen) {
      api.get<any[]>('/api/templates').then(({ data }) => {
        if (data) setTemplates(data);
      });
    }
  }, [uploadDialogOpen]);

  const handleClose = () => {
    if (isUploading) return;
    setUploadDialogOpen(false);
    setTimeout(() => {
      setFile(null);
      setError(null);
      setUploadProgress(0);
    }, 200);
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError(null);
    if (!SUPPORTED_AUDIO_FORMATS.includes(selectedFile.type) && !selectedFile.name.endsWith('.m4a')) {
      setError('Unsupported file format. Please upload MP3, WAV, M4A, or MP4.');
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File is too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }
    setFile(selectedFile);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setIsUploading(true);
    setUploadProgress(10); // Fake initial progress
    
    // Simulate upload progress
    const interval = setInterval(() => {
      setUploadProgress(prev => (prev >= 90 ? 90 : prev + 10));
    }, 500);

    const formData = new FormData();
    formData.append('file', file);
    const title = file.name.split('.').slice(0, -1).join('.') || 'Untitled Meeting';
    formData.append('title', title);
    if (selectedTemplateId) {
      formData.append('template_id', selectedTemplateId);
    }

    const { data, error: apiError } = await api.upload<{ id: string }>('/api/meetings', formData);
    
    clearInterval(interval);
    
    if (apiError || !data) {
      setError(apiError || 'Failed to upload meeting');
      setIsUploading(false);
      setUploadProgress(0);
      return;
    }

    setUploadProgress(100);
    
    // Slight delay for UX
    setTimeout(() => {
      setIsUploading(false);
      handleClose();
      // Navigate to the new meeting
      router.push(`/meetings/${data.id}`);
    }, 500);
  };

  return (
    <Dialog open={uploadDialogOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md border-border/50 shadow-2xl">
        <DialogHeader>
          <DialogTitle>Upload Meeting Recording</DialogTitle>
          <DialogDescription>
            Upload your audio file. We'll transcribe and analyze it automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <AnimatePresence mode="wait">
            {!file ? (
              <motion.div
                key="dropzone"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`border-2 border-dashed rounded-xl p-8 transition-colors flex flex-col items-center justify-center text-center cursor-pointer ${
                  isDragging 
                    ? 'border-primary bg-primary/5' 
                    : 'border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/50'
                }`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".mp3,.wav,.m4a,.mp4,.ogg,.webm" 
                  onChange={onFileChange}
                />
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-sm">Click or drag file to this area to upload</h3>
                <p className="text-xs text-muted-foreground mt-2 max-w-[250px]">
                  Support for MP3, WAV, M4A, or MP4 audio. Max {MAX_FILE_SIZE_MB}MB.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="preview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-muted/50 border border-border rounded-xl p-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                    <FileAudio className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                  {!isUploading && (
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground shrink-0" onClick={() => setFile(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {isUploading && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Uploading...</span>
                      <span className="font-medium">{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} className="h-2" />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }} 
              animate={{ opacity: 1, height: 'auto' }} 
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 flex items-start gap-2 text-destructive text-sm bg-destructive/10 p-3 rounded-lg border border-destructive/20"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-4 flex flex-col gap-3">
          {templates.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Apply Template (Optional)</label>
              <select 
                className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                disabled={isUploading}
              >
                <option value="">Standard Meeting Summary</option>
                {templates.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" onClick={handleClose} disabled={isUploading}>
              Cancel
            </Button>
            <Button onClick={handleUpload} disabled={!file || isUploading}>
              {isUploading ? 'Uploading...' : 'Upload'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
