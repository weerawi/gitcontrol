"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GitBranch, ExternalLink, Lock, Unlock } from "lucide-react";
import type { Repository } from "@/lib/github";

interface RepositoryListProps {
  repositories: Repository[];
  isLoading: boolean;
  onRepoSelect: (repo: Repository) => void;
}

export function RepositoryList({
  repositories,
  isLoading,
  onRepoSelect,
}: RepositoryListProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="bg-gray-800/50 border-gray-700 animate-pulse">
            <CardHeader>
              <div className="h-5 bg-gray-700 rounded w-3/4"></div>
              <div className="h-4 bg-gray-700 rounded w-1/2 mt-2"></div>
            </CardHeader>
            <CardContent>
              <div className="h-4 bg-gray-700 rounded w-full"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (repositories.length === 0) {
    return (
      <Card className="bg-gray-800/50 border-gray-700">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <GitBranch className="h-12 w-12 text-gray-500 mb-4" />
          <p className="text-gray-400 text-center">
            No public repositories found.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {repositories.map((repo) => (
        <Card
          key={repo.id}
          className="bg-gray-800/50 border-gray-700 hover:border-gray-600 transition-colors cursor-pointer group"
          onClick={() => onRepoSelect(repo)}
        >
          <CardHeader>
            <div className="flex items-start justify-between">
              <CardTitle className="text-lg text-white group-hover:text-primary transition-colors">
                {repo.name}
              </CardTitle>
              <Badge variant={repo.private ? "secondary" : "outline"} className="ml-2">
                {repo.private ? (
                  <Lock className="h-3 w-3 mr-1" />
                ) : (
                  <Unlock className="h-3 w-3 mr-1" />
                )}
                {repo.private ? "Private" : "Public"}
              </Badge>
            </div>
            <CardDescription className="text-gray-400 line-clamp-2">
              {repo.description || "No description"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center text-sm text-gray-500">
                <GitBranch className="h-4 w-4 mr-1" />
                {repo.default_branch}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(repo.html_url, "_blank");
                  }}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRepoSelect(repo);
                  }}
                >
                  Setup
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
