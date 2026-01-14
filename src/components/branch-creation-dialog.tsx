"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { GitBranch, Loader2, CheckCircle2, XCircle } from "lucide-react";
import type { Repository } from "@/lib/github";

interface BranchCreationDialogProps {
  repository: Repository | null;
  isOpen: boolean;
  onClose: () => void;
}

export function BranchCreationDialog({
  repository,
  isOpen,
  onClose,
}: BranchCreationDialogProps) {
  const [projectName, setProjectName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [result, setResult] = useState<{
    mainBranch: { success: boolean; message: string };
    devBranch: { success: boolean; message: string };
  } | null>(null);

  const normalizedName = projectName.toLowerCase().replace(/\s+/g, "-");
  const mainBranchName = normalizedName;
  const devBranchName = `${normalizedName}-dev`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!repository || !projectName.trim()) return;

    setIsCreating(true);
    setResult(null);

    try {
      const res = await fetch("/api/github/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner: repository.owner.login,
          repo: repository.name,
          branchName: normalizedName,
          baseBranch: repository.default_branch,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setResult({
          mainBranch: { success: true, message: `Branch '${mainBranchName}' created successfully` },
          devBranch: { success: true, message: `Branch '${devBranchName}' created successfully` }
        });
        toast.success("Branches created successfully!", {
          description: data.message,
        });
      } else {
        setResult({
          mainBranch: { success: false, message: data.error || "Failed to create branches" },
          devBranch: { success: false, message: data.error || "Failed to create branches" }
        });
        toast.error("Failed to create branches", {
          description: data.error,
        });
      }
    } catch (error) {
      console.error("Failed to create branches:", error);
      toast.error("An error occurred while creating branches");
      setResult({
        mainBranch: { success: false, message: "Network error" },
        devBranch: { success: false, message: "Network error" }
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    setProjectName("");
    setResult(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Create Project Branches
          </DialogTitle>
          <DialogDescription>
            Set up your project by creating two branches for{" "}
            <strong>{repository?.full_name}</strong>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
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
                <Label>Branches to create</Label>
                <div className="flex flex-col gap-2 p-3 bg-gray-100 dark:bg-gray-800 rounded-md">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-green-600" />
                    <Badge variant="outline">{mainBranchName}</Badge>
                    <span className="text-xs text-gray-500">Main branch</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-blue-600" />
                    <Badge variant="outline">{devBranchName}</Badge>
                    <span className="text-xs text-gray-500">Development branch</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  Based on: <strong>{repository?.default_branch}</strong>
                </p>
              </div>
            )}

            {result && (
              <div className="space-y-2">
                <Label>Results</Label>
                <div className="flex flex-col gap-2 p-3 bg-gray-100 dark:bg-gray-800 rounded-md">
                  <div className="flex items-center gap-2">
                    {result.mainBranch.success ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span className="text-sm">{result.mainBranch.message}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {result.devBranch.success ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span className="text-sm">{result.devBranch.message}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              {result ? "Close" : "Cancel"}
            </Button>
            {!result && (
              <Button type="submit" disabled={!projectName.trim() || isCreating}>
                {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Branches
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
