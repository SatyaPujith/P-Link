const { MongoClient } = require("mongodb")

async function setupScheduler() {
  const client = new MongoClient(process.env.MONGODB_URI)

  try {
    await client.connect()
    console.log("Connected to MongoDB")

    const db = client.db("social-post-ai")

    // Create scheduled_posts collection with indexes
    const scheduledPosts = db.collection("scheduled_posts")

    // Create indexes for efficient querying
    await scheduledPosts.createIndex({ userId: 1, status: 1 })
    await scheduledPosts.createIndex({ scheduledFor: 1, status: 1 })
    await scheduledPosts.createIndex({ status: 1, attempts: 1 })

    console.log("Created scheduled_posts collection with indexes")

    // Create a sample cron job configuration (this would typically be handled by your deployment platform)
    console.log(`
    To complete the scheduler setup, you need to configure a cron job or background worker to call:
    POST ${process.env.NEXTAUTH_URL}/api/schedule/publish
    
    Recommended schedule: Every 5 minutes
    Cron expression: */5 * * * *
    
    For Vercel, you can use Vercel Cron Jobs:
    https://vercel.com/docs/cron-jobs
    
    Add this to your vercel.json:
    {
      "crons": [
        {
          "path": "/api/schedule/publish",
          "schedule": "*/5 * * * *"
        }
      ]
    }
    `)
  } catch (error) {
    console.error("Error setting up scheduler:", error)
  } finally {
    await client.close()
  }
}

setupScheduler()
