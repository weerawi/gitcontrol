"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Header } from "@/components/header";
import { OrganizationSelector } from "@/components/organization-selector";
import { RepositoryList } from "@/components/repository-list";
import { BranchCreationDialog } from "@/components/branch-creation-dialog";
import { Toaster } from "@/components/ui/sonner";
import type { Repository, Organization } from "@/lib/github";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<string | null>(null);
  const [selectedRepo, setSelectedRepo] = useState<Repository | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      redirect("/login");
    }
  }, [status]);

  useEffect(() => {
    async function fetchData() {
      if (status !== "authenticated") return;

      setIsLoading(true);
      try {
        if (selectedOrg) {
          const res = await fetch(`/api/github/orgs/${selectedOrg}/repos`);
          const data = await res.json();
          setRepositories(data.repositories || []);
        } else {
          const res = await fetch("/api/github/repos");
          const data = await res.json();
          setRepositories(data.repositories || []);
          setOrganizations(data.organizations || []);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [status, selectedOrg]);

  const handleOrgSelect = (org: string | null) => {
    setSelectedOrg(org);
    setSelectedRepo(null);
  };

  const handleRepoSelect = (repo: Repository) => {
    setSelectedRepo(repo);
    setIsDialogOpen(true);
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />
      <main className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-gray-400">
            Select a repository to set up your project branches
          </p>
        </div>

        <OrganizationSelector
          organizations={organizations}
          selectedOrg={selectedOrg}
          onOrgSelect={handleOrgSelect}
          userName={session.user?.login || ""}
        />

        <RepositoryList
          repositories={repositories}
          isLoading={isLoading}
          onRepoSelect={handleRepoSelect}
        />

        <BranchCreationDialog
          repository={selectedRepo}
          isOpen={isDialogOpen}
          onClose={() => {
            setIsDialogOpen(false);
            setSelectedRepo(null);
          }}
        />
      </main>
      <Toaster />
    </div>
  );
}
