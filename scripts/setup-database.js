import { MongoClient } from "mongodb"

if (!process.env.MONGODB_URI) {
  throw new Error('Missing environment variable: "MONGODB_URI"')
}

const MONGODB_URI = process.env.MONGODB_URI

async function setupDatabase() {
  const client = new MongoClient(MONGODB_URI)

  try {
    await client.connect()
    console.log("Connected to MongoDB")

    const db = client.db("social-post-ai")

    // Create users collection with indexes
    const usersCollection = db.collection("users")
    await usersCollection.createIndex({ email: 1 }, { unique: true })
    console.log("Created users collection with email index")

    // Create posts collection with indexes
    const postsCollection = db.collection("posts")
    await postsCollection.createIndex({ userId: 1 })
    await postsCollection.createIndex({ createdAt: -1 })
    await postsCollection.createIndex({ scheduledFor: 1 })
    console.log("Created posts collection with indexes")

    // Create social_accounts collection
    const socialAccountsCollection = db.collection("social_accounts")
    await socialAccountsCollection.createIndex({ userId: 1, platform: 1 }, { unique: true })
    console.log("Created social_accounts collection with indexes")

    console.log("Database setup completed successfully!")
  } catch (error) {
    console.error("Database setup error:", error)
  } finally {
    await client.close()
  }
}

setupDatabase()
