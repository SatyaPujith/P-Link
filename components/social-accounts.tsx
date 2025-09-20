"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { signIn } from "next-auth/react"
import { Loader2, Plus, CheckCircle, AlertCircle } from "lucide-react"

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

export function SocialAccounts() {
  const [accounts, setAccounts] = useState<SocialAccount[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isConnecting, setIsConnecting] = useState<string | null>(null)

  const platforms = [
    {
      id: "linkedin",
      name: "LinkedIn",
      color: "bg-blue-600",
      description: "Professional networking",
    },
    {
      id: "twitter",
      name: "Twitter/X",
      color: "bg-black",
      description: "Microblogging platform",
    },
    {
      id: "facebook",
      name: "Facebook",
      color: "bg-blue-700",
      description: "Social networking",
    },
    {
      id: "instagram",
      name: "Instagram",
      color: "bg-pink-600",
      description: "Photo & video sharing",
    },
  ]

  useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/social/connect")
      if (response.ok) {
        const data = await response.json()
        setAccounts(data.accounts)
      }
    } catch (error) {
      console.error("Failed to fetch accounts:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const connectAccount = async (platform: string) => {
    setIsConnecting(platform)
    try {
      await signIn(platform, { callbackUrl: "/dashboard?connected=" + platform })
    } catch (error) {
      console.error("Connection failed:", error)
    } finally {
      setIsConnecting(null)
    }
  }

  const isConnected = (platformId: string) => {
    return accounts.some((account) => account.platform === platformId && account.isActive)
  }

  const getConnectedAccount = (platformId: string) => {
    return accounts.find((account) => account.platform === platformId && account.isActive)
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
          <span>Connected Accounts</span>
          <Badge variant="secondary">{accounts.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {platforms.map((platform) => {
          const connected = isConnected(platform.id)
          const account = getConnectedAccount(platform.id)
          const connecting = isConnecting === platform.id

          return (
            <div key={platform.id} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 ${platform.color} rounded-lg flex items-center justify-center`}>
                  <span className="text-white font-bold text-sm">{platform.name[0]}</span>
                </div>
                <div>
                  <h3 className="font-medium">{platform.name}</h3>
                  <p className="text-sm text-gray-500">{platform.description}</p>
                  {connected && account && (
                    <p className="text-xs text-green-600 flex items-center mt-1">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Connected as {account.profileData.name}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {connected ? (
                  <Badge variant="outline" className="text-green-600 border-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => connectAccount(platform.id)} disabled={connecting}>
                    {connecting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Connect
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          )
        })}

        {accounts.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No social accounts connected yet</p>
            <p className="text-sm">Connect your accounts to start posting directly to social media</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
