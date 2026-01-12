import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { createProjectBranches } from "@/lib/github";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { owner, repo, projectName, baseBranch } = body;

    if (!owner || !repo || !projectName || !baseBranch) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const result = await createProjectBranches(
      session.accessToken,
      owner,
      repo,
      projectName,
      baseBranch
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to create branches:", error);
    return NextResponse.json(
      { error: "Failed to create branches" },
      { status: 500 }
    );
  }
}
