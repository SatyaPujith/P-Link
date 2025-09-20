"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Loader2, Send, CheckCircle, AlertCircle, ExternalLink } from "lucide-react"

interface MediaFile {
  url: string
  filename: string
  type: string
  size: number
}

interface PostToSocialProps {
  content: string
  media?: MediaFile[]
  connectedAccounts: Array<{
    platform: string
    profileData: { name: string }
  }>
}

export function PostToSocial({ content, media = [], connectedAccounts }: PostToSocialProps) {
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [isPosting, setIsPosting] = useState(false)
  const [postResults, setPostResults] = useState<Record<string, { success: boolean; url?: string; error?: string }>>({})

  const platforms = [
    { id: "linkedin", name: "LinkedIn", color: "bg-blue-600" },
    { id: "twitter", name: "Twitter/X", color: "bg-black" },
    { id: "facebook", name: "Facebook", color: "bg-blue-700" },
    { id: "instagram", name: "Instagram", color: "bg-pink-600" },
  ]

  const availablePlatforms = platforms.filter((platform) =>
    connectedAccounts.some((account) => account.platform === platform.id),
  )

  const handlePlatformToggle = (platformId: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platformId) ? prev.filter((id) => id !== platformId) : [...prev, platformId],
    )
  }

  const postToSocial = async () => {
    if (selectedPlatforms.length === 0) return

    setIsPosting(true)
    const results: Record<string, { success: boolean; url?: string; error?: string }> = {}

    for (const platform of selectedPlatforms) {
      try {
        const response = await fetch("/api/social/post", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platform,
            content,
            mediaUrls: media.map((m) => m.url),
          }),
        })

        if (response.ok) {
          const data = await response.json()
          results[platform] = { success: true, url: data.postUrl }
        } else {
          const error = await response.json()
          results[platform] = { success: false, error: error.error }
        }
      } catch (error) {
        results[platform] = { success: false, error: "Network error" }
      }
    }

    setPostResults(results)
    setIsPosting(false)
  }

  if (availablePlatforms.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-8 text-gray-500">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>No social accounts connected</p>
          <p className="text-sm">Connect your accounts to post directly to social media</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Send className="h-5 w-5" />
          <span>Post to Social Media</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <p className="text-sm text-gray-600">Select platforms to post to:</p>
          {availablePlatforms.map((platform) => {
            const account = connectedAccounts.find((acc) => acc.platform === platform.id)
            const result = postResults[platform.id]

            return (
              <div key={platform.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id={platform.id}
                    checked={selectedPlatforms.includes(platform.id)}
                    onCheckedChange={() => handlePlatformToggle(platform.id)}
                    disabled={isPosting}
                  />
                  <div className={`w-8 h-8 ${platform.color} rounded-lg flex items-center justify-center`}>
                    <span className="text-white font-bold text-xs">{platform.name[0]}</span>
                  </div>
                  <div>
                    <label htmlFor={platform.id} className="font-medium cursor-pointer">
                      {platform.name}
                    </label>
                    {account && <p className="text-xs text-gray-500">@{account.profileData.name}</p>}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {result && (
                    <>
                      {result.success ? (
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="text-green-600 border-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Posted
                          </Badge>
                          {result.url && (
                            <Button variant="ghost" size="sm" asChild>
                              <a href={result.url} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          )}
                        </div>
                      ) : (
                        <Badge variant="destructive">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Failed
                        </Badge>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <Button
          onClick={postToSocial}
          disabled={selectedPlatforms.length === 0 || isPosting}
          className="w-full"
          size="lg"
        >
          {isPosting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Posting to {selectedPlatforms.length} platform{selectedPlatforms.length !== 1 ? "s" : ""}...
            </>
          ) : (
            <>
              <Send className="mr-2 h-4 w-4" />
              Post to {selectedPlatforms.length} Selected Platform{selectedPlatforms.length !== 1 ? "s" : ""}
            </>
          )}
        </Button>

        {Object.keys(postResults).length > 0 && (
          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-2">Post Results:</h4>
            {Object.entries(postResults).map(([platform, result]) => (
              <div key={platform} className="text-sm">
                <span className="font-medium">{platforms.find((p) => p.id === platform)?.name}:</span>{" "}
                {result.success ? (
                  <span className="text-green-600">✓ Posted successfully</span>
                ) : (
                  <span className="text-red-600">✗ {result.error}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
