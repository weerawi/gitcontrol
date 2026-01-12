import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { getOrganizationRepositories } from "@/lib/github";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ org: string }> }
) {
  const session = await getServerSession(authOptions);
  const { org } = await params;

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const repositories = await getOrganizationRepositories(
      session.accessToken,
      org
    );
    return NextResponse.json({ repositories });
  } catch (error) {
    console.error("Failed to fetch organization repositories:", error);
    return NextResponse.json(
      { error: "Failed to fetch organization repositories" },
      { status: 500 }
    );
  }
}
