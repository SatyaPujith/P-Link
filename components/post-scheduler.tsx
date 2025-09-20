"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Calendar, Clock } from "lucide-react"

interface MediaFile {
  url: string
  filename: string
  type: string
  size: number
}

interface PostSchedulerProps {
  content: string
  media?: MediaFile[]
  connectedAccounts: Array<{
    platform: string
    profileData: { name: string }
  }>
  onScheduled?: () => void
}

export function PostScheduler({ content, media = [], connectedAccounts, onScheduled }: PostSchedulerProps) {
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([])
  const [scheduledDate, setScheduledDate] = useState("")
  const [scheduledTime, setScheduledTime] = useState("")
  const [isScheduling, setIsScheduling] = useState(false)
  const [scheduleResult, setScheduleResult] = useState<{ success: boolean; message: string } | null>(null)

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

  const schedulePost = async () => {
    if (selectedPlatforms.length === 0 || !scheduledDate || !scheduledTime) return

    setIsScheduling(true)
    setScheduleResult(null)

    try {
      const scheduledFor = new Date(`${scheduledDate}T${scheduledTime}`)

      const response = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          mediaUrls: media.map((m) => m.url),
          platforms: selectedPlatforms,
          scheduledFor: scheduledFor.toISOString(),
        }),
      })

      if (response.ok) {
        setScheduleResult({
          success: true,
          message: `Post scheduled for ${scheduledFor.toLocaleString()} on ${selectedPlatforms.length} platform${
            selectedPlatforms.length !== 1 ? "s" : ""
          }`,
        })
        setSelectedPlatforms([])
        setScheduledDate("")
        setScheduledTime("")
        onScheduled?.()
      } else {
        const error = await response.json()
        setScheduleResult({ success: false, message: error.error || "Failed to schedule post" })
      }
    } catch (error) {
      setScheduleResult({ success: false, message: "Network error occurred" })
    } finally {
      setIsScheduling(false)
    }
  }

  const getMinDateTime = () => {
    const now = new Date()
    now.setMinutes(now.getMinutes() + 5) // Minimum 5 minutes from now
    return now.toISOString().slice(0, 16)
  }

  if (availablePlatforms.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-8 text-gray-500">
          <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>No social accounts connected</p>
          <p className="text-sm">Connect your accounts to schedule posts</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Calendar className="h-5 w-5" />
          <span>Schedule Post</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <Label className="text-sm font-medium">Select platforms:</Label>
          {availablePlatforms.map((platform) => {
            const account = connectedAccounts.find((acc) => acc.platform === platform.id)

            return (
              <div key={platform.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                <Checkbox
                  id={`schedule-${platform.id}`}
                  checked={selectedPlatforms.includes(platform.id)}
                  onCheckedChange={() => handlePlatformToggle(platform.id)}
                  disabled={isScheduling}
                />
                <div className={`w-8 h-8 ${platform.color} rounded-lg flex items-center justify-center`}>
                  <span className="text-white font-bold text-xs">{platform.name[0]}</span>
                </div>
                <div>
                  <Label htmlFor={`schedule-${platform.id}`} className="font-medium cursor-pointer">
                    {platform.name}
                  </Label>
                  {account && <p className="text-xs text-gray-500">@{account.profileData.name}</p>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="schedule-date" className="text-sm font-medium">
              Date
            </Label>
            <Input
              id="schedule-date"
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              disabled={isScheduling}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="schedule-time" className="text-sm font-medium">
              Time
            </Label>
            <Input
              id="schedule-time"
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              disabled={isScheduling}
            />
          </div>
        </div>

        {scheduleResult && (
          <div
            className={`p-3 rounded-lg ${
              scheduleResult.success
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            <p className="text-sm">{scheduleResult.message}</p>
          </div>
        )}

        <Button
          onClick={schedulePost}
          disabled={selectedPlatforms.length === 0 || !scheduledDate || !scheduledTime || isScheduling}
          className="w-full"
          size="lg"
        >
          {isScheduling ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Scheduling...
            </>
          ) : (
            <>
              <Clock className="mr-2 h-4 w-4" />
              Schedule Post
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
