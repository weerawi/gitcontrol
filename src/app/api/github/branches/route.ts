import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { Octokit } from "@octokit/rest";
import { authOptions } from "@/lib/auth"; // Make sure this path points to your auth config

export async function POST(request: Request) {
  // 1. Get the current user's session
  const session = await getServerSession(authOptions);

  if (!session || !session.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Initialize Octokit with THE USER'S token
  const octokit = new Octokit({
    auth: session.accessToken,
  });

  try {
    const { owner, repo, branchName, baseBranch = "main" } = await request.json();

    if (!branchName) {
      return NextResponse.json({ error: "Branch name is required" }, { status: 400 });
    }

    // 3. Get the SHA of the base branch (usually 'main' or 'master')
    // We need this SHA to know where to start the new branches
    const { data: refData } = await octokit.git.getRef({
      owner,
      repo,
      ref: `heads/${baseBranch}`,
    });
    
    const baseSha = refData.object.sha;

    // 4. Create the first branch (e.g., "feature-1")
    await octokit.git.createRef({
      owner,
      repo,
      ref: `refs/heads/${branchName}`,
      sha: baseSha,
    });

    // 5. Create the dev branch (e.g., "feature-1-dev")
    await octokit.git.createRef({
      owner,
      repo,
      ref: `refs/heads/${branchName}-dev`,
      sha: baseSha,
    });

    return NextResponse.json({ 
      success: true, 
      message: `Created branches: ${branchName} and ${branchName}-dev` 
    });

  } catch (error: unknown) {
    console.error("GitHub API Error:", error);
    const message = error instanceof Error ? error.message : "Failed to create branches";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}