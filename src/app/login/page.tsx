"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Github } from "lucide-react";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Card className="w-full max-w-md mx-4 bg-gray-800/50 border-gray-700">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Github className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl text-white">GitControl</CardTitle>
          <CardDescription className="text-gray-400">
            Manage your GitHub repositories with ease. Create project branches
            automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={() => signIn("github", { callbackUrl: "/dashboard" })}
            className="w-full gap-2"
            size="lg"
          >
            <Github className="h-5 w-5" />
            Continue with GitHub
          </Button>
          <p className="text-center text-xs text-gray-500">
            We&apos;ll request access to your public repositories and organizations.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
