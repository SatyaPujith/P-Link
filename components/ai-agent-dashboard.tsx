"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Brain, Zap, Target, TrendingUp, Bot } from "lucide-react"

interface AgentTask {
  id: string
  type: "content_generation" | "posting" | "analysis" | "optimization"
  status: "pending" | "running" | "completed" | "failed"
  description: string
  progress: number
  result?: any
  createdAt: Date
}

export default function AIAgentDashboard() {
  const [tasks, setTasks] = useState<AgentTask[]>([])
  const [isAgentActive, setIsAgentActive] = useState(false)
  const [agentSettings, setAgentSettings] = useState({
    autoPost: false,
    contentFrequency: "daily",
    platforms: ["linkedin", "twitter"],
    contentTypes: ["professional", "educational"],
  })

  const startAIAgent = async () => {
    setIsAgentActive(true)

    // Create initial tasks
    const initialTasks: AgentTask[] = [
      {
        id: "1",
        type: "analysis",
        status: "running",
        description: "Analyzing audience engagement patterns",
        progress: 30,
        createdAt: new Date(),
      },
      {
        id: "2",
        type: "content_generation",
        status: "pending",
        description: "Generating personalized content ideas",
        progress: 0,
        createdAt: new Date(),
      },
      {
        id: "3",
        type: "optimization",
        status: "pending",
        description: "Optimizing posting schedule",
        progress: 0,
        createdAt: new Date(),
      },
    ]

    setTasks(initialTasks)

    // Simulate AI agent working
    simulateAgentWork(initialTasks)
  }

  const simulateAgentWork = (initialTasks: AgentTask[]) => {
    let currentTasks = [...initialTasks]

    const interval = setInterval(() => {
      currentTasks = currentTasks.map((task) => {
        if (task.status === "running" && task.progress < 100) {
          return { ...task, progress: Math.min(task.progress + 10, 100) }
        }
        if (task.status === "running" && task.progress >= 100) {
          return { ...task, status: "completed" as const }
        }
        if (task.status === "pending" && currentTasks.some((t) => t.status === "completed")) {
          return { ...task, status: "running" as const, progress: 10 }
        }
        return task
      })

      setTasks([...currentTasks])

      // Stop when all tasks are completed
      if (currentTasks.every((task) => task.status === "completed")) {
        clearInterval(interval)
        setIsAgentActive(false)
      }
    }, 1000)
  }

  const getTaskIcon = (type: AgentTask["type"]) => {
    switch (type) {
      case "content_generation":
        return <Brain className="h-4 w-4" />
      case "posting":
        return <Zap className="h-4 w-4" />
      case "analysis":
        return <TrendingUp className="h-4 w-4" />
      case "optimization":
        return <Target className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: AgentTask["status"]) => {
    switch (status) {
      case "pending":
        return "bg-gray-500"
      case "running":
        return "bg-blue-500"
      case "completed":
        return "bg-green-500"
      case "failed":
        return "bg-red-500"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="h-6 w-6 text-blue-600" />
          <h2 className="text-2xl font-bold">AI Agent Control Center</h2>
          {isAgentActive && (
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse" />
              Active
            </Badge>
          )}
        </div>
        <Button
          onClick={startAIAgent}
          disabled={isAgentActive}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          {isAgentActive ? "Agent Running..." : "Start AI Agent"}
        </Button>
      </div>

      <Tabs defaultValue="tasks" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="tasks">Active Tasks</TabsTrigger>
          <TabsTrigger value="settings">Agent Settings</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-4">
          {tasks.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Bot className="h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-500 text-center">
                  No active tasks. Start the AI agent to begin automated content creation and posting.
                </p>
              </CardContent>
            </Card>
          ) : (
            tasks.map((task) => (
              <Card key={task.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getTaskIcon(task.type)}
                      <span className="font-medium">{task.description}</span>
                    </div>
                    <Badge className={getStatusColor(task.status)}>{task.status}</Badge>
                  </div>
                  {task.status === "running" && <Progress value={task.progress} className="mt-2" />}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Automation Settings</CardTitle>
              <CardDescription>
                Configure how your AI agent behaves and what tasks it performs automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Auto-posting</label>
                <Button
                  variant={agentSettings.autoPost ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAgentSettings((prev) => ({ ...prev, autoPost: !prev.autoPost }))}
                >
                  {agentSettings.autoPost ? "Enabled" : "Disabled"}
                </Button>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Content Frequency</label>
                <div className="flex gap-2">
                  {["daily", "weekly", "bi-weekly"].map((freq) => (
                    <Button
                      key={freq}
                      variant={agentSettings.contentFrequency === freq ? "default" : "outline"}
                      size="sm"
                      onClick={() => setAgentSettings((prev) => ({ ...prev, contentFrequency: freq }))}
                    >
                      {freq.charAt(0).toUpperCase() + freq.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Performance Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Engagement Rate</span>
                    <span className="font-medium">+23%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Optimal Posting Time</span>
                    <span className="font-medium">2:00 PM</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Best Platform</span>
                    <span className="font-medium">LinkedIn</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  AI Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p>• Post educational content on weekdays</p>
                  <p>• Use more visual content for Instagram</p>
                  <p>• Schedule LinkedIn posts for business hours</p>
                  <p>• Include trending hashtags in Twitter posts</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
