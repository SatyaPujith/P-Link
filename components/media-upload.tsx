"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Upload, X, ImageIcon, Video, Loader2 } from "lucide-react"

interface MediaFile {
  url: string
  filename: string
  type: string
  size: number
}

interface MediaUploadProps {
  onMediaUpload: (media: MediaFile[]) => void
  uploadedMedia: MediaFile[]
}

export function MediaUpload({ onMediaUpload, uploadedMedia }: MediaUploadProps) {
  const [isUploading, setIsUploading] = useState(false)

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      setIsUploading(true)
      const uploadPromises = acceptedFiles.map(async (file) => {
        const formData = new FormData()
        formData.append("file", file)

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        })

        if (response.ok) {
          return await response.json()
        } else {
          throw new Error("Upload failed")
        }
      })

      try {
        const uploadedFiles = await Promise.all(uploadPromises)
        onMediaUpload([...uploadedMedia, ...uploadedFiles])
      } catch (error) {
        console.error("Upload error:", error)
      } finally {
        setIsUploading(false)
      }
    },
    [uploadedMedia, onMediaUpload],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".gif", ".webp"],
      "video/*": [".mp4", ".webm", ".mov"],
    },
    maxSize: 50 * 1024 * 1024, // 50MB
  })

  const removeMedia = (index: number) => {
    const newMedia = uploadedMedia.filter((_, i) => i !== index)
    onMediaUpload(newMedia)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="space-y-4">
      <Card className="border-2 border-dashed border-gray-300 hover:border-gray-400 transition-colors">
        <CardContent className="p-6">
          <div
            {...getRootProps()}
            className={`cursor-pointer text-center ${isDragActive ? "bg-blue-50 border-blue-300" : ""}`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center space-y-2">
              {isUploading ? (
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              ) : (
                <Upload className="h-8 w-8 text-gray-400" />
              )}
              <div className="text-sm text-gray-600">
                {isUploading ? (
                  "Uploading files..."
                ) : isDragActive ? (
                  "Drop the files here..."
                ) : (
                  <>
                    <p className="font-medium">Click to upload or drag and drop</p>
                    <p className="text-xs text-gray-500">Images and videos up to 50MB</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {uploadedMedia.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {uploadedMedia.map((media, index) => (
            <div key={index} className="relative group">
              <Card className="overflow-hidden">
                <CardContent className="p-2">
                  <div className="aspect-square relative bg-gray-100 rounded-md overflow-hidden">
                    {media.type.startsWith("image/") ? (
                      <ImageIcon
                        src={media.url || "/placeholder.svg"}
                        alt={media.filename}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Video className="h-8 w-8 text-gray-400" />
                      </div>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeMedia(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="mt-2 text-xs text-gray-600 truncate">
                    <p className="font-medium truncate">{media.filename}</p>
                    <p className="text-gray-500">{formatFileSize(media.size)}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
