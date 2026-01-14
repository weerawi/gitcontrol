"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  GitBranch,
  ExternalLink,
  Lock,
  Unlock,
  Loader2,
  CheckCircle2,
  XCircle,
  Star,
  StarOff,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  FileText,
  Eye,
  Edit,
} from "lucide-react";
import type { Repository } from "@/lib/github";
import { BranchFeaturesDialog } from "@/components/branch-features-dialog";
import { getBranchFeatures, Feature, toggleBranchSelection, getBranchSelection } from "@/lib/firebase";

interface Branch {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
  protected: boolean;
}

interface RepositoryTableProps {
  repositories: Repository[];
  isLoading: boolean;
  selectedRepo: Repository | null;
  onRepoSelect: (repo: Repository) => void;
  userLogin: string;
}

const ITEMS_PER_PAGE = 10;

export function RepositoryTable({
  repositories,
  isLoading,
  selectedRepo,
  onRepoSelect,
  userLogin,
}: RepositoryTableProps) {
  const [projectName, setProjectName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedRepo, setExpandedRepo] = useState<number | null>(null);
  const [branchesData, setBranchesData] = useState<Record<number, Branch[]>>({});
  const [loadingBranches, setLoadingBranches] = useState<Record<number, boolean>>({});
  const [branchFeatures, setBranchFeatures] = useState<Record<string, Feature[]>>({});
  const [selectedBranches, setSelectedBranches] = useState<Record<string, boolean>>({});
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    repoId: number;
    repoName: string;
    owner: string;
    branchName: string;
    mode: "view" | "edit";
    type: "organization" | "personal";
    organizationName?: string;
  }>({ open: false, repoId: 0, repoName: "", owner: "", branchName: "", mode: "view", type: "personal" });
  const [creationResult, setCreationResult] = useState<{
    repo: string;
    success: boolean;
    message: string;
  } | null>(null);

  const normalizedName = projectName.toLowerCase().replace(/\s+/g, "-");
  const mainBranchName = normalizedName;
  const devBranchName = `${normalizedName}-dev`;

  // Pagination calculations
  const totalPages = Math.ceil(repositories.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedRepositories = useMemo(
    () => repositories.slice(startIndex, endIndex),
    [repositories, startIndex, endIndex]
  );

  // Reset to first page when repositories change
  useEffect(() => {
    setCurrentPage(1);
  }, [repositories.length]);

  const handleToggleExpand = async (repo: Repository) => {
    const repoId = repo.id;
    
    // Toggle expanded state
    if (expandedRepo === repoId) {
      setExpandedRepo(null);
      return;
    }

    setExpandedRepo(repoId);

    // Fetch branches if not already loaded
    if (!branchesData[repoId]) {
      setLoadingBranches((prev) => ({ ...prev, [repoId]: true }));
      try {
        const res = await fetch(
          `/api/github/repos/${repo.owner.login}/${repo.name}/branches`
        );
        const data = await res.json();
        
        if (res.ok && data.branches) {
          setBranchesData((prev) => ({ ...prev, [repoId]: data.branches }));
          
          // Load features and selection status for all branches
          const branches = data.branches as Branch[];
          const branchDataPromises = branches.map(async (branch) => {
            const featureKey = `${repoId}_${branch.name}`;
            const [features, isSelected] = await Promise.all([
              getBranchFeatures(userLogin, repo.owner.login, repoId, repo.name, branch.name),
              getBranchSelection(userLogin, repo.owner.login, repo.name, branch.name)
            ]);
            return { featureKey, features, isSelected };
          });
          
          const branchData = await Promise.all(branchDataPromises);
          
          const featuresMap: Record<string, Feature[]> = {};
          const selectionMap: Record<string, boolean> = {};
          
          branchData.forEach(({ featureKey, features, isSelected }) => {
            featuresMap[featureKey] = features;
            selectionMap[featureKey] = isSelected;
          });
          
          setBranchFeatures((prev) => ({ ...prev, ...featuresMap }));
          setSelectedBranches((prev) => ({ ...prev, ...selectionMap }));
        } else {
          toast.error("Failed to load branches");
        }
      } catch (error) {
        console.error("Failed to fetch branches:", error);
        toast.error("Failed to load branches");
      } finally {
        setLoadingBranches((prev) => ({ ...prev, [repoId]: false }));
      }
    }
  };

  const handleCreateBranches = async () => {
    if (!selectedRepo || !projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    setIsCreating(true);
    setCreationResult(null);

    try {
      const res = await fetch("/api/github/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner: selectedRepo.owner.login,
          repo: selectedRepo.name,
          branchName: normalizedName,
          baseBranch: selectedRepo.default_branch,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setCreationResult({
          repo: selectedRepo.name,
          success: true,
          message: data.message,
        });
        toast.success("Branches created successfully!", {
          description: `Created ${mainBranchName} and ${devBranchName}`,
        });
        setProjectName("");
      } else {
        setCreationResult({
          repo: selectedRepo.name,
          success: false,
          message: data.error || "Failed to create branches",
        });
        toast.error("Failed to create branches", {
          description: data.error,
        });
      }
    } catch (error) {
      console.error("Failed to create branches:", error);
      toast.error("An error occurred while creating branches");
      setCreationResult({
        repo: selectedRepo.name,
        success: false,
        message: "Network error",
      });
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (repositories.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <GitBranch className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-center">No repositories found.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-17rem)]">
      {/* Repository List - 2/3 width */}
      <div className="lg:col-span-2 flex flex-col min-h-0">
        <Card className="flex flex-col h-full">
          <div className="border-b px-4 py-3 flex-shrink-0">
            <h3 className="text-sm font-medium">
              Repositories ({repositories.length})
            </h3>
          </div>
          <div className="flex-1 overflow-auto min-h-0">
            <Table>
              <TableHeader className="sticky top-0 bg-background/95 z-10 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Repository</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedRepositories.map((repo) => {
                  const isSelected = selectedRepo?.id === repo.id;
                  const isExpanded = expandedRepo === repo.id;
                  const branches = branchesData[repo.id] || [];
                  const isFetchingBranches = loadingBranches[repo.id];
                  
                  return (
                    <React.Fragment key={repo.id}>
                      <TableRow
                        key={repo.id}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-primary/20 hover:bg-primary/25"
                            : "hover:bg-secondary/50"
                        }`}
                        onClick={() => onRepoSelect(repo)}
                      >
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleToggleExpand(repo)}
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell>
                          {isSelected ? (
                            <Star className="h-4 w-4 text-primary fill-primary" />
                          ) : (
                            <StarOff className="h-4 w-4 text-muted-foreground" />
                          )}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{repo.name}</div>
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {repo.description || "No description"}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {repo.owner.login}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <GitBranch className="h-3 w-3" />
                            <span className="text-sm">{repo.default_branch}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={repo.private ? "secondary" : "outline"}
                            className="text-xs"
                          >
                            {repo.private ? (
                              <>
                                <Lock className="h-3 w-3 mr-1" />
                                Private
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3 w-3 mr-1" />
                                Public
                              </>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(repo.html_url, "_blank");
                            }}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                      
                      {/* Expanded Branch Table */}
                      {isExpanded && (
                        <TableRow>
                          <TableCell colSpan={7} className="bg-secondary/30 p-0">
                            <div className="p-4">
                              {isFetchingBranches ? (
                                <div className="flex items-center justify-center py-4">
                                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                  <span className="ml-2 text-sm text-muted-foreground">Loading branches...</span>
                                </div>
                              ) : branches.length > 0 ? (
                                <div className="border rounded-lg overflow-hidden">
                                  <Table>
                                    <TableHeader>
                                      <TableRow className="bg-secondary/70 hover:bg-secondary/70">
                                        <TableHead className="font-semibold">Branch Name</TableHead>
                                        <TableHead className="font-semibold">Features</TableHead>
                                        <TableHead className="font-semibold">Payment Tracking</TableHead>
                                        <TableHead className="text-right font-semibold">Actions</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {branches.map((branch) => {
                                        const featureKey = `${repo.id}_${branch.name}`;
                                        const features = branchFeatures[featureKey] || [];
                                        const isSelected = selectedBranches[featureKey] || false;
                                        
                                        return (
                                          <TableRow key={branch.name}>
                                            <TableCell>
                                              <div className="flex items-center gap-2">
                                                <GitBranch className="h-4 w-4 text-green-500" />
                                                <span className="text-sm text-white font-medium">{branch.name}</span>
                                                {branch.protected && (
                                                  <Badge variant="secondary" className="text-xs">
                                                    Protected
                                                  </Badge>
                                                )}
                                              </div>
                                            </TableCell>
                                            <TableCell>
                                              <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={async () => {
                                                  const repoType: "organization" | "personal" = repo.owner.login !== userLogin ? "organization" : "personal";
                                                  setDialogState({
                                                    open: true,
                                                    repoId: repo.id,
                                                    repoName: repo.name,
                                                    owner: repo.owner.login,
                                                    branchName: branch.name,
                                                    mode: "view",
                                                    type: repoType,
                                                    organizationName: repoType === "organization" ? repo.owner.login : undefined
                                                  });
                                                }}
                                              >
                                                <FileText className="h-4 w-4 mr-2" />
                                                {features.length > 0 ? `${features.length} feature${features.length > 1 ? 's' : ''}` : 'No features'}
                                              </Button>
                                            </TableCell>
                                            <TableCell>
                                              {isSelected ? (
                                                <Button
                                                  variant="outline"
                                                  size="sm"
                                                  className="text-red-500 hover:text-red-600"
                                                  onClick={async () => {
                                                    if (confirm(`Remove "${branch.name}" from payment tracking?\n\nThis will not delete any existing payment data.`)) {
                                                      const repoType: "organization" | "personal" = repo.owner.login !== userLogin ? "organization" : "personal";
                                                      try {
                                                        await toggleBranchSelection(
                                                          userLogin,
                                                          repo.owner.login,
                                                          repo.id,
                                                          repo.name,
                                                          branch.name,
                                                          false,
                                                          repoType,
                                                          repoType === "organization" ? repo.owner.login : undefined
                                                        );
                                                        setSelectedBranches(prev => ({
                                                          ...prev,
                                                          [featureKey]: false
                                                        }));
                                                        toast.success("Branch removed from payment tracking");
                                                      } catch (error) {
                                                        console.error("Failed to remove branch:", error);
                                                        toast.error("Failed to update selection");
                                                      }
                                                    }
                                                  }}
                                                >
                                                  Remove
                                                </Button>
                                              ) : (
                                                <Button
                                                  variant="outline"
                                                  size="sm"
                                                  className="text-green-500 hover:text-green-600"
                                                  onClick={async () => {
                                                    const repoType: "organization" | "personal" = repo.owner.login !== userLogin ? "organization" : "personal";
                                                    try {
                                                      await toggleBranchSelection(
                                                        userLogin,
                                                        repo.owner.login,
                                                        repo.id,
                                                        repo.name,
                                                        branch.name,
                                                        true,
                                                        repoType,
                                                        repoType === "organization" ? repo.owner.login : undefined
                                                      );
                                                      setSelectedBranches(prev => ({
                                                        ...prev,
                                                        [featureKey]: true
                                                      }));
                                                      toast.success("Branch added to payment tracking");
                                                    } catch (error) {
                                                      console.error("Failed to add branch:", error);
                                                      toast.error("Failed to update selection");
                                                    }
                                                  }}
                                                >
                                                  Add to Payments
                                                </Button>
                                              )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                              <div className="flex justify-end gap-2">
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={async () => {
                                                    // Load features if not already loaded
                                                    if (!branchFeatures[featureKey]) {
                                                      const loadedFeatures = await getBranchFeatures(userLogin, repo.owner.login, repo.id, repo.name, branch.name);
                                                      setBranchFeatures(prev => ({
                                                        ...prev,
                                                        [featureKey]: loadedFeatures
                                                      }));
                                                    }
                                                    const repoType: "organization" | "personal" = repo.owner.login !== userLogin ? "organization" : "personal";
                                                    setDialogState({
                                                      open: true,
                                                      repoId: repo.id,
                                                      repoName: repo.name,
                                                      owner: repo.owner.login,
                                                      branchName: branch.name,
                                                      mode: "view",
                                                      type: repoType,
                                                      organizationName: repoType === "organization" ? repo.owner.login : undefined
                                                    });
                                                  }}
                                                  title="View features"
                                                >
                                                  <Eye className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={async () => {
                                                    // Load features if not already loaded
                                                    if (!branchFeatures[featureKey]) {
                                                      const loadedFeatures = await getBranchFeatures(userLogin, repo.owner.login, repo.id, repo.name, branch.name);
                                                      setBranchFeatures(prev => ({
                                                        ...prev,
                                                        [featureKey]: loadedFeatures
                                                      }));
                                                    }
                                                    const repoType: "organization" | "personal" = repo.owner.login !== userLogin ? "organization" : "personal";
                                                    setDialogState({
                                                      open: true,
                                                      repoId: repo.id,
                                                      repoName: repo.name,
                                                      owner: repo.owner.login,
                                                      branchName: branch.name,
                                                      mode: "edit",
                                                      type: repoType,
                                                      organizationName: repoType === "organization" ? repo.owner.login : undefined
                                                    });
                                                  }}
                                                  title="Edit features"
                                                >
                                                  <Edit className="h-4 w-4" />
                                                </Button>
                                              </div>
                                            </TableCell>
                                          </TableRow>
                                        );
                                      })}
                                    </TableBody>
                                  </Table>
                                </div>
                              ) : (
                                <div className="text-center py-4 text-sm text-muted-foreground">
                                  No branches found
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="border-t px-4 py-3 flex items-center justify-between flex-shrink-0">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1}-{Math.min(endIndex, repositories.length)} of{" "}
                {repositories.length}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Branch Creation Panel - 1/3 width */}
      <div className="flex flex-col min-h-0">
        <Card className="flex flex-col h-full">
          <div className="border-b px-4 py-3 flex-shrink-0">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <GitBranch className="h-4 w-4" />
              Create Project Branches
            </h3>
          </div>
          <CardContent className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto min-h-0">
            {selectedRepo ? (
              <>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Selected Repository</Label>
                  <div className="p-3 bg-secondary/50 rounded-lg border">
                    <div className="font-medium text-sm">
                      {selectedRepo.name}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {selectedRepo.owner.login}/{selectedRepo.name}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                      <GitBranch className="h-3 w-3" />
                      Base: {selectedRepo.default_branch}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="projectName">Project Name</Label>
                  <Input
                    id="projectName"
                    placeholder="e.g., Erappo"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    disabled={isCreating}
                  />
                </div>

                {projectName && (
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Branches to create</Label>
                    <div className="space-y-2 p-3 bg-secondary/50 rounded-lg border">
                      <div className="flex items-center gap-2 text-sm">
                        <GitBranch className="h-4 w-4 text-green-500" />
                        <code className="text-primary">{mainBranchName}</code>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <GitBranch className="h-4 w-4 text-blue-500" />
                        <code className="text-primary">{devBranchName}</code>
                      </div>
                    </div>
                  </div>
                )}

                {creationResult && creationResult.repo === selectedRepo.name && (
                  <div
                    className={`p-3 rounded-lg border ${
                      creationResult.success
                        ? "bg-green-500/10 border-green-500/50"
                        : "bg-red-500/10 border-red-500/50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {creationResult.success ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}  <span className="text-sm">
                        {creationResult.message}
                      </span>
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleCreateBranches}
                  disabled={!projectName.trim() || isCreating}
                  className="w-full"
                >
                  {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Branches
                </Button>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <Star className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Select a repository to get started</p>
                  <p className="text-xs mt-1">
                    Click on any repository from the table
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Branch Features Dialog */}
      <BranchFeaturesDialog
        open={dialogState.open}
        onOpenChange={(open) => {
          setDialogState(prev => ({ ...prev, open }));
          if (!open) {
            // Reload features when dialog closes
            const featureKey = `${dialogState.repoId}_${dialogState.branchName}`;
            getBranchFeatures(userLogin, dialogState.owner, dialogState.repoId, dialogState.repoName, dialogState.branchName).then(features => {
              setBranchFeatures(prev => ({
                ...prev,
                [featureKey]: features
              }));
            });
          }
        }}
        repoId={dialogState.repoId}
        repoName={dialogState.repoName}
        owner={dialogState.owner}
        branchName={dialogState.branchName}
        mode={dialogState.mode}
        type={dialogState.type}
        organizationName={dialogState.organizationName}
        userLogin={userLogin}
      />
    </div>
  );
}
