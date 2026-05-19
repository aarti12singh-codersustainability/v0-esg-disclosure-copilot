import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const company = searchParams.get("company")

    if (!company) {
      return NextResponse.json(
        { error: "Missing company name" },
        { status: 400 }
      )
    }

    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.TAVILY_API_KEY}`,
      },
      body: JSON.stringify({
        query: `${company} sustainability report PDF latest`,
        search_depth: "basic",
        max_results: 5,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()

      return NextResponse.json(
        {
          error: "Tavily search failed",
          details: errorText,
        },
        { status: response.status }
      )
    }

    const data = await response.json()

    return NextResponse.json({
      success: true,
      company,
      results: data.results || [],
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: "Search failed",
        details: String(error),
      },
      { status: 500 }
    )
  }
}
