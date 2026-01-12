import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { getUserRepositories, getUserOrganizations } from "@/lib/github";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [repositories, organizations] = await Promise.all([
      getUserRepositories(session.accessToken),
      getUserOrganizations(session.accessToken),
    ]);

    return NextResponse.json({ repositories, organizations });
  } catch (error) {
    console.error("Failed to fetch GitHub data:", error);
    return NextResponse.json(
      { error: "Failed to fetch GitHub data" },
      { status: 500 }
    );
  }
}
