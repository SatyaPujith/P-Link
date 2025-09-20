import { type NextRequest, NextResponse } from "next/server"
import clientPromise from "@/lib/mongodb"

export async function POST(request: NextRequest) {
  try {
    // This endpoint would be called by a cron job or background worker
    const client = await clientPromise
    const db = client.db("social-post-ai")
    const scheduledPosts = db.collection("scheduled_posts")
    const socialAccounts = db.collection("social_accounts")

    // Find posts that are ready to be published
    const now = new Date()
    const postsToPublish = await scheduledPosts
      .find({
        status: "scheduled",
        scheduledFor: { $lte: now },
        attempts: { $lt: 3 },
      })
      .toArray()

    const results = []

    for (const post of postsToPublish) {
      try {
        // Get the user's connected account for this platform
        const account = await socialAccounts.findOne({
          userId: post.userId,
          platform: post.platform,
          isActive: true,
        })

        if (!account) {
          await scheduledPosts.updateOne(
            { _id: post._id },
            {
              $set: {
                status: "failed",
                error: "Account not connected",
                lastAttempt: now,
              },
              $inc: { attempts: 1 },
            },
          )
          continue
        }

        // Publish the post (reuse logic from social/post route)
        let postResult
        switch (post.platform) {
          case "linkedin":
            postResult = await postToLinkedIn(account.accessToken, post.content, post.mediaUrls)
            break
          case "twitter":
            postResult = await postToTwitter(account.accessToken, post.content, post.mediaUrls)
            break
          case "facebook":
            postResult = await postToFacebook(account.accessToken, post.content, post.mediaUrls)
            break
          case "instagram":
            postResult = await postToInstagram(account.accessToken, post.content, post.mediaUrls)
            break
          default:
            throw new Error("Unsupported platform")
        }

        // Update post status to published
        await scheduledPosts.updateOne(
          { _id: post._id },
          {
            $set: {
              status: "published",
              publishedAt: now,
              postId: postResult.id,
              postUrl: postResult.url,
            },
          },
        )

        // Store in posts collection
        const posts = db.collection("posts")
        await posts.insertOne({
          userId: post.userId,
          platform: post.platform,
          content: post.content,
          mediaUrls: post.mediaUrls,
          postId: postResult.id,
          postUrl: postResult.url,
          postedAt: now,
          status: "published",
          scheduledPost: true,
        })

        results.push({ postId: post._id, status: "published", url: postResult.url })
      } catch (error) {
        console.error(`Failed to publish post ${post._id}:`, error)

        await scheduledPosts.updateOne(
          { _id: post._id },
          {
            $set: {
              status: post.attempts >= 2 ? "failed" : "scheduled",
              error: error.message,
              lastAttempt: now,
            },
            $inc: { attempts: 1 },
          },
        )

        results.push({ postId: post._id, status: "failed", error: error.message })
      }
    }

    return NextResponse.json({ results, processed: results.length })
  } catch (error) {
    console.error("Publish scheduled posts error:", error)
    return NextResponse.json({ error: "Failed to publish scheduled posts" }, { status: 500 })
  }
}

// Helper functions (same as in social/post route)
async function postToLinkedIn(accessToken: string, content: string, mediaUrls: string[]) {
  const response = await fetch("https://api.linkedin.com/v2/ugcPosts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      author: "urn:li:person:PERSON_ID",
      lifecycleState: "PUBLISHED",
      specificContent: {
        "com.linkedin.ugc.ShareContent": {
          shareCommentary: { text: content },
          shareMediaCategory: mediaUrls.length > 0 ? "IMAGE" : "NONE",
        },
      },
      visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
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
      link: mediaUrls[0],
    }),
  })

  const result = await response.json()
  return { id: result.id, url: `https://facebook.com/${result.id}` }
}

async function postToInstagram(accessToken: string, content: string, mediaUrls: string[]) {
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
