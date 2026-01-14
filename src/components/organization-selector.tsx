"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Building2, User } from "lucide-react";
import type { Organization } from "@/lib/github";

interface OrganizationSelectorProps {
  organizations: Organization[];
  selectedOrg: string | null;
  onOrgSelect: (org: string | null) => void;
  userName: string;
}

export function OrganizationSelector({
  organizations,
  selectedOrg,
  onOrgSelect,
  userName,
}: OrganizationSelectorProps) {
  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
          <Building2 className="h-4 w-4" />
          Select account or organization
        </h3>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedOrg === null ? "default" : "outline"}
            onClick={() => onOrgSelect(null)}
            className="gap-2"
            size="sm"
          >
            <User className="h-4 w-4" />
            {userName}
          </Button>

          {organizations.map((org) => (
            <Button
              key={org.id}
              variant={selectedOrg === org.login ? "default" : "outline"}
              onClick={() => onOrgSelect(org.login)}
              className="gap-2"
              size="sm"
            >
              <Avatar className="h-5 w-5">
                <AvatarImage src={org.avatar_url} alt={org.login} />
                <AvatarFallback>
                  <Building2 className="h-3 w-3" />
                </AvatarFallback>
              </Avatar>
              {org.login}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
