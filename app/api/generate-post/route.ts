import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "../auth/[...nextauth]/route"

const GEMINI_API_KEY = "AIzaSyDV2K8bXONT3i-aft_IhoTwsj7q-GHJl44"
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { input, platform, tone } = await request.json()

    if (!input || !platform || !tone) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create platform-specific prompt
    const platformGuidelines = {
      linkedin:
        "Professional network - use professional language, include relevant hashtags, focus on career insights, industry trends, or business value. Keep it engaging but professional. Ideal length: 1-3 paragraphs.",
      instagram:
        "Visual-first platform - write engaging captions, use relevant hashtags (8-15), include call-to-action, make it visually descriptive. Can be more casual and creative. Ideal length: 1-2 paragraphs.",
      twitter:
        "Concise and engaging - keep under 280 characters, use relevant hashtags (1-3), make it punchy and shareable. Can include thread suggestions if needed.",
      facebook:
        "Community-focused - write engaging posts that encourage interaction, can be longer form, include questions to drive engagement. Mix of personal and professional tone.",
    }

    const toneGuidelines = {
      professional: "Use formal language, focus on expertise and credibility, include industry insights",
      casual: "Use conversational tone, be relatable and friendly, include personal touches",
      funny: "Use humor appropriately, include witty observations, make it entertaining while staying relevant",
      inspirational: "Use motivational language, include uplifting messages, focus on growth and positivity",
      educational: "Focus on teaching and sharing knowledge, include actionable insights, be informative",
    }

    const prompt = `Create a ${tone} social media post for ${platform} based on this input: "${input}"

Platform Guidelines: ${platformGuidelines[platform as keyof typeof platformGuidelines]}
Tone Guidelines: ${toneGuidelines[tone as keyof typeof toneGuidelines]}

Requirements:
- Make it engaging and platform-appropriate
- Include relevant hashtags where appropriate
- Ensure the content is original and valuable
- Match the requested tone perfectly
- Make it ready to post without any modifications

Generate only the post content, no additional explanations or formatting.`

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        },
      }),
    })

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`)
    }

    const data = await response.json()
    const generatedContent = data.candidates[0]?.content?.parts[0]?.text

    if (!generatedContent) {
      throw new Error("No content generated")
    }

    return NextResponse.json({
      generatedContent: generatedContent.trim(),
      platform,
      tone,
    })
  } catch (error) {
    console.error("Generate post error:", error)
    return NextResponse.json({ error: "Failed to generate post" }, { status: 500 })
  }
}
