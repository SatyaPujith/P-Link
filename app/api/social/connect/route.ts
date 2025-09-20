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

    const { platform, accessToken, refreshToken, profileData } = await request.json()

    const client = await clientPromise
    const db = client.db("social-post-ai")
    const socialAccounts = db.collection("social_accounts")

    // Store or update social media account connection
    await socialAccounts.updateOne(
      { userId: session.user.id, platform },
      {
        $set: {
          userId: session.user.id,
          platform,
          accessToken,
          refreshToken,
          profileData,
          connectedAt: new Date(),
          isActive: true,
        },
      },
      { upsert: true },
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Social connect error:", error)
    return NextResponse.json({ error: "Connection failed" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db("social-post-ai")
    const socialAccounts = db.collection("social_accounts")

    const accounts = await socialAccounts
      .find({ userId: session.user.id, isActive: true })
      .project({ accessToken: 0, refreshToken: 0 }) // Don't expose tokens
      .toArray()

    return NextResponse.json({ accounts })
  } catch (error) {
    console.error("Get social accounts error:", error)
    return NextResponse.json({ error: "Failed to get accounts" }, { status: 500 })
  }
}
