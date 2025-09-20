import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/app/api/auth/[...nextauth]/route"
import clientPromise from "@/lib/mongodb"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { content, mediaUrls = [], platforms, scheduledFor } = await request.json()

    if (!content || !platforms || platforms.length === 0 || !scheduledFor) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const scheduledDate = new Date(scheduledFor)
    if (scheduledDate <= new Date()) {
      return NextResponse.json({ error: "Scheduled time must be in the future" }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db("social-post-ai")
    const scheduledPosts = db.collection("scheduled_posts")

    // Create scheduled post entries for each platform
    const schedulePromises = platforms.map(async (platform: string) => {
      return await scheduledPosts.insertOne({
        userId: session.user.id,
        platform,
        content,
        mediaUrls,
        scheduledFor: scheduledDate,
        status: "scheduled",
        createdAt: new Date(),
        attempts: 0,
        maxAttempts: 3,
      })
    })

    await Promise.all(schedulePromises)

    return NextResponse.json({ success: true, scheduledFor: scheduledDate })
  } catch (error) {
    console.error("Schedule post error:", error)
    return NextResponse.json({ error: "Failed to schedule post" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status") || "scheduled"

    const client = await clientPromise
    const db = client.db("social-post-ai")
    const scheduledPosts = db.collection("scheduled_posts")

    const posts = await scheduledPosts.find({ userId: session.user.id, status }).sort({ scheduledFor: 1 }).toArray()

    return NextResponse.json({ posts })
  } catch (error) {
    console.error("Get scheduled posts error:", error)
    return NextResponse.json({ error: "Failed to get scheduled posts" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { postId } = await request.json()

    const client = await clientPromise
    const db = client.db("social-post-ai")
    const scheduledPosts = db.collection("scheduled_posts")

    await scheduledPosts.deleteOne({
      _id: postId,
      userId: session.user.id,
      status: "scheduled",
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete scheduled post error:", error)
    return NextResponse.json({ error: "Failed to delete scheduled post" }, { status: 500 })
  }
}
