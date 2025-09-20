import type { ObjectId } from "mongodb"

export interface User {
  _id?: ObjectId
  name: string
  email: string
  password: string
  socialAccounts: {
    linkedin?: {
      accessToken: string
      profile: any
    }
    instagram?: {
      accessToken: string
      profile: any
    }
    twitter?: {
      accessToken: string
      profile: any
    }
  }
  createdAt: Date
  updatedAt: Date
}

export interface Post {
  _id?: ObjectId
  userId: ObjectId
  content: string
  aiGenerated: boolean
  platforms: string[]
  mediaUrls: string[]
  scheduledFor?: Date
  status: "draft" | "scheduled" | "published" | "failed"
  publishedAt?: Date
  createdAt: Date
  updatedAt: Date
}
