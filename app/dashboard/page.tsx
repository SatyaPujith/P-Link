"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MediaUpload } from "@/components/media-upload"
import { SocialAccounts } from "@/components/social-accounts"
import { PostToSocial } from "@/components/post-to-social"
import AIAgentDashboard from "@/components/ai-agent-dashboard"
import { Loader2, Sparkles, Copy, Check, LogOut, ImageIcon, Type, Users, History, Bot } from "lucide-react"
import { signOut } from "next-auth/react"

interface MediaFile {
  url: string
  filename: string
  type: string
  size: number
}

interface GeneratedPost {
  id: string
  content: string
  platform: string
  tone: string
  media?: MediaFile[]
}

interface SocialAccount {
  _id: string
  platform: string
  profileData: {
    name: string
    username?: string
    profileImage?: string
  }
  connectedAt: string
  isActive: boolean
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const [userInput, setUserInput] = useState("")
  const [selectedPlatform, setSelectedPlatform] = useState("linkedin")
  const [selectedTone, setSelectedTone] = useState("professional")
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedPosts, setGeneratedPosts] = useState<GeneratedPost[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [uploadedMedia, setUploadedMedia] = useState<MediaFile[]>([])
  const [connectedAccounts, setConnectedAccounts] = useState<SocialAccount[]>([])
  const [selectedPost, setSelectedPost] = useState<GeneratedPost | null>(null)
  const [activeTab, setActiveTab] = useState("generate")

  const platforms = [
    { value: "linkedin", label: "LinkedIn", color: "bg-blue-600" },
    { value: "instagram", label: "Instagram", color: "bg-pink-600" },
    { value: "twitter", label: "Twitter/X", color: "bg-black" },
    { value: "facebook", label: "Facebook", color: "bg-blue-700" },
  ]

  const tones = [
    { value: "professional", label: "Professional" },
    { value: "casual", label: "Casual" },
    { value: "funny", label: "Funny" },
    { value: "inspirational", label: "Inspirational" },
    { value: "educational", label: "Educational" },
  ]

  const fetchConnectedAccounts = async () => {
    try {
      const response = await fetch("/api/social/connect")
      if (response.ok) {
        const data = await response.json()
        setConnectedAccounts(data.accounts)
      }
    } catch (error) {
      console.error("Failed to fetch accounts:", error)
    }
  }

  const generatePost = async () => {
    if (!userInput.trim()) return

    setIsGenerating(true)
    try {
      const response = await fetch("/api/generate-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: userInput,
          platform: selectedPlatform,
          tone: selectedTone,
          hasMedia: uploadedMedia.length > 0,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        const newPost: GeneratedPost = {
          id: Date.now().toString(),
          content: data.generatedContent,
          platform: selectedPlatform,
          tone: selectedTone,
          media: uploadedMedia.length > 0 ? [...uploadedMedia] : undefined,
        }
        setGeneratedPosts([newPost, ...generatedPosts])
        setSelectedPost(newPost)
        setActiveTab("post")
      }
    } catch (error) {
      console.error("Error generating post:", error)
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = async (content: string, id: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (error) {
      console.error("Failed to copy:", error)
    }
  }

  const getPlatformColor = (platform: string) => {
    return platforms.find((p) => p.value === platform)?.color || "bg-gray-600"
  }

  useEffect(() => {
    fetchConnectedAccounts()
  }, [])

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!session) {
    redirect("/auth/signin")
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Social Post AI
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className="hidden sm:flex">
                {connectedAccounts.length} account{connectedAccounts.length !== 1 ? "s" : ""} connected
              </Badge>
              <span className="text-sm text-gray-600 hidden sm:block">Welcome, {session.user?.name}</span>
              <Button variant="outline" size="sm" onClick={() => signOut()}>
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-8">
            <TabsTrigger value="generate" className="flex items-center space-x-2">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Generate</span>
            </TabsTrigger>
            <TabsTrigger value="post" className="flex items-center space-x-2">
              <Type className="h-4 w-4" />
              <span className="hidden sm:inline">Post</span>
            </TabsTrigger>
            <TabsTrigger value="ai-agent" className="flex items-center space-x-2">
              <Bot className="h-4 w-4" />
              <span className="hidden sm:inline">AI Agent</span>
            </TabsTrigger>
            <TabsTrigger value="accounts" className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Accounts</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center space-x-2">
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">History</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="generate">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Sparkles className="h-5 w-5 text-purple-600" />
                      <span>Generate AI Post</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <Tabs defaultValue="text" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="text" className="flex items-center space-x-2">
                          <Type className="h-4 w-4" />
                          <span>Text Content</span>
                        </TabsTrigger>
                        <TabsTrigger value="media" className="flex items-center space-x-2">
                          <ImageIcon className="h-4 w-4" />
                          <span>Media Upload</span>
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="text" className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">What do you want to post about?</label>
                          <Textarea
                            placeholder="Describe your idea, topic, or message. The AI will create engaging social media posts for you..."
                            value={userInput}
                            onChange={(e) => setUserInput(e.target.value)}
                            className="min-h-[120px] resize-none"
                          />
                        </div>
                      </TabsContent>

                      <TabsContent value="media" className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Upload Images or Videos</label>
                          <MediaUpload onMediaUpload={setUploadedMedia} uploadedMedia={uploadedMedia} />
                          {uploadedMedia.length > 0 && (
                            <p className="text-xs text-gray-500">
                              {uploadedMedia.length} file{uploadedMedia.length !== 1 ? "s" : ""} uploaded
                            </p>
                          )}
                        </div>
                      </TabsContent>
                    </Tabs>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">Platform</label>
                        <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {platforms.map((platform) => (
                              <SelectItem key={platform.value} value={platform.value}>
                                <div className="flex items-center space-x-2">
                                  <div className={`w-3 h-3 rounded-full ${platform.color}`} />
                                  <span>{platform.label}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">Tone</label>
                        <Select value={selectedTone} onValueChange={setSelectedTone}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {tones.map((tone) => (
                              <SelectItem key={tone.value} value={tone.value}>
                                {tone.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button
                      onClick={generatePost}
                      disabled={!userInput.trim() || isGenerating}
                      className="w-full"
                      size="lg"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="mr-2 h-4 w-4" />
                          Generate Post
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle>Generated Posts</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {generatedPosts.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <Sparkles className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>Your AI-generated posts will appear here</p>
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[600px] overflow-y-auto">
                        {generatedPosts.map((post) => (
                          <div key={post.id} className="border rounded-lg p-4 bg-white shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-2">
                                <Badge className={`${getPlatformColor(post.platform)} text-white`}>
                                  {platforms.find((p) => p.value === post.platform)?.label}
                                </Badge>
                                <Badge variant="outline">{post.tone}</Badge>
                                {post.media && post.media.length > 0 && (
                                  <Badge variant="secondary" className="flex items-center space-x-1">
                                    <ImageIcon className="h-3 w-3" />
                                    <span>{post.media.length}</span>
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => copyToClipboard(post.content, post.id)}
                                  className="h-8 w-8 p-0"
                                >
                                  {copiedId === post.id ? (
                                    <Check className="h-4 w-4 text-green-600" />
                                  ) : (
                                    <Copy className="h-4 w-4" />
                                  )}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedPost(post)
                                    setActiveTab("post")
                                  }}
                                >
                                  Post
                                </Button>
                              </div>
                            </div>
                            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed mb-3">
                              {post.content}
                            </p>

                            {post.media && post.media.length > 0 && (
                              <div className="grid grid-cols-2 gap-2 mt-3">
                                {post.media.slice(0, 4).map((media, index) => (
                                  <div key={index} className="aspect-square bg-gray-100 rounded-md overflow-hidden">
                                    {media.type.startsWith("image/") ? (
                                      <img
                                        src={media.url || "/placeholder.svg"}
                                        alt={media.filename}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center">
                                        <ImageIcon className="h-6 w-6 text-gray-400" />
                                      </div>
                                    )}
                                  </div>
                                ))}
                                {post.media.length > 4 && (
                                  <div className="aspect-square bg-gray-100 rounded-md flex items-center justify-center">
                                    <span className="text-sm text-gray-500">+{post.media.length - 4} more</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="post">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                {selectedPost ? (
                  <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
                    <CardHeader>
                      <CardTitle>Selected Post</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center space-x-2 mb-3">
                          <Badge className={`${getPlatformColor(selectedPost.platform)} text-white`}>
                            {platforms.find((p) => p.value === selectedPost.platform)?.label}
                          </Badge>
                          <Badge variant="outline">{selectedPost.tone}</Badge>
                        </div>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                          {selectedPost.content}
                        </p>
                        {selectedPost.media && selectedPost.media.length > 0 && (
                          <div className="grid grid-cols-2 gap-2">
                            {selectedPost.media.slice(0, 4).map((media, index) => (
                              <div key={index} className="aspect-square bg-gray-100 rounded-md overflow-hidden">
                                <img
                                  src={media.url || "/placeholder.svg"}
                                  alt={media.filename}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
                    <CardContent className="text-center py-12 text-gray-500">
                      <Type className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Select a post to share on social media</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              <div className="space-y-6">
                {selectedPost && (
                  <PostToSocial
                    content={selectedPost.content}
                    media={selectedPost.media}
                    connectedAccounts={connectedAccounts}
                  />
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="ai-agent">
            <div className="max-w-6xl mx-auto">
              <AIAgentDashboard />
            </div>
          </TabsContent>

          <TabsContent value="accounts">
            <div className="max-w-4xl mx-auto">
              <SocialAccounts />
            </div>
          </TabsContent>

          <TabsContent value="history">
            <div className="max-w-4xl mx-auto">
              <Card className="shadow-lg border-0 bg-white/70 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle>Post History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-gray-500">
                    <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>Post history feature coming soon</p>
                    <p className="text-sm">Track your published posts and their performance</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
