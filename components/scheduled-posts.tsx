"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, Calendar, Trash2, Clock, CheckCircle, AlertCircle } from "lucide-react"

interface ScheduledPost {
  _id: string
  platform: string
  content: string
  mediaUrls: string[]
  scheduledFor: string
  status: "scheduled" | "published" | "failed"
  createdAt: string
  attempts: number
  error?: string
  postUrl?: string
}

export function ScheduledPosts() {
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const platforms = [
    { id: "linkedin", name: "LinkedIn", color: "bg-blue-600" },
    { id: "twitter", name: "Twitter/X", color: "bg-black" },
    { id: "facebook", name: "Facebook", color: "bg-blue-700" },
    { id: "instagram", name: "Instagram", color: "bg-pink-600" },
  ]

  useEffect(() => {
    fetchScheduledPosts()
  }, [])

  const fetchScheduledPosts = async () => {
    try {
      const response = await fetch("/api/schedule")
      if (response.ok) {
        const data = await response.json()
        setScheduledPosts(data.posts)
      }
    } catch (error) {
      console.error("Failed to fetch scheduled posts:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const deleteScheduledPost = async (postId: string) => {
    setDeletingId(postId)
    try {
      const response = await fetch("/api/schedule", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      })

      if (response.ok) {
        setScheduledPosts((prev) => prev.filter((post) => post._id !== postId))
      }
    } catch (error) {
      console.error("Failed to delete scheduled post:", error)
    } finally {
      setDeletingId(null)
    }
  }

  const getPlatformInfo = (platformId: string) => {
    return platforms.find((p) => p.id === platformId) || { name: platformId, color: "bg-gray-600" }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "scheduled":
        return <Clock className="h-4 w-4 text-blue-600" />
      case "published":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "published":
        return "bg-green-100 text-green-800 border-green-200"
      case "failed":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Calendar className="h-5 w-5" />
          <span>Scheduled Posts</span>
          <Badge variant="secondary">{scheduledPosts.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {scheduledPosts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No scheduled posts</p>
            <p className="text-sm">Schedule posts to see them here</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            {scheduledPosts.map((post) => {
              const platform = getPlatformInfo(post.platform)
              const scheduledDate = new Date(post.scheduledFor)

              return (
                <div key={post._id} className="border rounded-lg p-4 bg-white shadow-sm">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Badge className={`${platform.color} text-white`}>{platform.name}</Badge>
                      <Badge variant="outline" className={getStatusColor(post.status)}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(post.status)}
                          <span className="capitalize">{post.status}</span>
                        </div>
                      </Badge>
                    </div>
                    {post.status === "scheduled" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteScheduledPost(post._id)}
                        disabled={deletingId === post._id}
                        className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                      >
                        {deletingId === post._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                  </div>

                  <p className="text-sm text-gray-700 mb-3 line-clamp-3">{post.content}</p>

                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center space-x-4">
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>
                          {post.status === "scheduled"
                            ? `Scheduled for ${scheduledDate.toLocaleString()}`
                            : post.status === "published"
                              ? "Published"
                              : `Failed (${post.attempts}/3 attempts)`}
                        </span>
                      </span>
                      {post.mediaUrls.length > 0 && <span>{post.mediaUrls.length} media files</span>}
                    </div>
                    {post.postUrl && (
                      <Button variant="link" size="sm" asChild className="h-auto p-0 text-xs">
                        <a href={post.postUrl} target="_blank" rel="noopener noreferrer">
                          View Post
                        </a>
                      </Button>
                    )}
                  </div>

                  {post.error && (
                    <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                      Error: {post.error}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
