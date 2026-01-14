import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export async function POST() {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Revoke the OAuth token with GitHub
    const clientId = process.env.GITHUB_ID;
    const clientSecret = process.env.GITHUB_SECRET;
    
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    const response = await fetch(
      `https://api.github.com/applications/${clientId}/token`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          access_token: session.accessToken,
        }),
      }
    );

    if (response.status === 204 || response.status === 404) {
      // 204 = successfully revoked, 404 = token already revoked
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Failed to revoke access" },
      { status: 500 }
    );
  } catch (error) {
    console.error("Failed to revoke access:", error);
    return NextResponse.json(
      { error: "Failed to revoke access" },
      { status: 500 }
    );
  }
}
