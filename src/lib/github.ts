import { Octokit } from "@octokit/rest";

export interface Repository {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  html_url: string;
  default_branch: string;
  owner: {
    login: string;
    avatar_url: string;
  };
}

export interface Organization {
  id: number;
  login: string;
  avatar_url: string;
  description: string | null;
}

export function createOctokitClient(accessToken: string): Octokit {
  return new Octokit({
    auth: accessToken,
  });
}

export async function getUserRepositories(
  accessToken: string
): Promise<Repository[]> {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.repos.listForAuthenticatedUser({
    visibility: "public",
    sort: "updated",
    per_page: 100,
  });
  return data as Repository[];
}

export async function getUserOrganizations(
  accessToken: string
): Promise<Organization[]> {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.orgs.listForAuthenticatedUser({
    per_page: 100,
  });
  return data as Organization[];
}

export async function getOrganizationRepositories(
  accessToken: string,
  org: string
): Promise<Repository[]> {
  const octokit = createOctokitClient(accessToken);
  const { data } = await octokit.repos.listForOrg({
    org,
    type: "public",
    sort: "updated",
    per_page: 100,
  });
  return data as Repository[];
}

export async function createBranch(
  accessToken: string,
  owner: string,
  repo: string,
  branchName: string,
  baseBranch: string
): Promise<{ success: boolean; message: string }> {
  const octokit = createOctokitClient(accessToken);

  try {
    // Get the SHA of the base branch
    const { data: refData } = await octokit.git.getRef({
      owner,
      repo,
      ref: `heads/${baseBranch}`,
    });

    const sha = refData.object.sha;

    // Create the new branch
    await octokit.git.createRef({
      owner,
      repo,
      ref: `refs/heads/${branchName}`,
      sha,
    });

    return { success: true, message: `Branch '${branchName}' created successfully` };
  } catch (error) {
    const err = error as { status?: number; message?: string };
    if (err.status === 422) {
      return { success: false, message: `Branch '${branchName}' already exists` };
    }
    return { success: false, message: err.message || "Failed to create branch" };
  }
}

export async function createProjectBranches(
  accessToken: string,
  owner: string,
  repo: string,
  projectName: string,
  baseBranch: string
): Promise<{
  mainBranch: { success: boolean; message: string };
  devBranch: { success: boolean; message: string };
}> {
  const normalizedName = projectName.toLowerCase().replace(/\s+/g, "-");
  const mainBranchName = normalizedName;
  const devBranchName = `${normalizedName}-dev`;

  const mainBranch = await createBranch(
    accessToken,
    owner,
    repo,
    mainBranchName,
    baseBranch
  );

  const devBranch = await createBranch(
    accessToken,
    owner,
    repo,
    devBranchName,
    baseBranch
  );

  return { mainBranch, devBranch };
}
