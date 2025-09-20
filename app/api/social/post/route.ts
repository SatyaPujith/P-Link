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

    const { platform, content, mediaUrls = [] } = await request.json()

    const client = await clientPromise
    const db = client.db("social-post-ai")
    const socialAccounts = db.collection("social_accounts")

    // Get the connected account for this platform
    const account = await socialAccounts.findOne({
      userId: session.user.id,
      platform,
      isActive: true,
    })

    if (!account) {
      return NextResponse.json({ error: "Account not connected" }, { status: 400 })
    }

    let postResult
    switch (platform) {
      case "linkedin":
        postResult = await postToLinkedIn(account.accessToken, content, mediaUrls)
        break
      case "twitter":
        postResult = await postToTwitter(account.accessToken, content, mediaUrls)
        break
      case "facebook":
        postResult = await postToFacebook(account.accessToken, content, mediaUrls)
        break
      case "instagram":
        postResult = await postToInstagram(account.accessToken, content, mediaUrls)
        break
      default:
        return NextResponse.json({ error: "Unsupported platform" }, { status: 400 })
    }

    // Store post record
    const posts = db.collection("posts")
    await posts.insertOne({
      userId: session.user.id,
      platform,
      content,
      mediaUrls,
      postId: postResult.id,
      postUrl: postResult.url,
      postedAt: new Date(),
      status: "published",
    })

    return NextResponse.json({ success: true, postUrl: postResult.url })
  } catch (error) {
    console.error("Social post error:", error)
    return NextResponse.json({ error: "Failed to post" }, { status: 500 })
  }
}

async function postToLinkedIn(accessToken: string, content: string, mediaUrls: string[]) {
  const response = await fetch("https://api.linkedin.com/v2/ugcPosts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      author: "urn:li:person:PERSON_ID", // This would be retrieved from profile
      lifecycleState: "PUBLISHED",
      specificContent: {
        "com.linkedin.ugc.ShareContent": {
          shareCommentary: {
            text: content,
          },
          shareMediaCategory: mediaUrls.length > 0 ? "IMAGE" : "NONE",
        },
      },
      visibility: {
        "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
      },
    }),
  })

  const result = await response.json()
  return { id: result.id, url: `https://linkedin.com/feed/update/${result.id}` }
}

async function postToTwitter(accessToken: string, content: string, mediaUrls: string[]) {
  const response = await fetch("https://api.twitter.com/2/tweets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: content,
      media: mediaUrls.length > 0 ? { media_ids: mediaUrls } : undefined,
    }),
  })

  const result = await response.json()
  return { id: result.data.id, url: `https://twitter.com/user/status/${result.data.id}` }
}

async function postToFacebook(accessToken: string, content: string, mediaUrls: string[]) {
  const response = await fetch("https://graph.facebook.com/v18.0/me/feed", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: content,
      link: mediaUrls[0], // Facebook handles media differently
    }),
  })

  const result = await response.json()
  return { id: result.id, url: `https://facebook.com/${result.id}` }
}

async function postToInstagram(accessToken: string, content: string, mediaUrls: string[]) {
  // Instagram requires a two-step process: create media, then publish
  const mediaResponse = await fetch("https://graph.facebook.com/v18.0/me/media", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image_url: mediaUrls[0],
      caption: content,
    }),
  })

  const mediaResult = await mediaResponse.json()

  const publishResponse = await fetch("https://graph.facebook.com/v18.0/me/media_publish", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      creation_id: mediaResult.id,
    }),
  })

  const result = await publishResponse.json()
  return { id: result.id, url: `https://instagram.com/p/${result.id}` }
}
