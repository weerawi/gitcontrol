# GitControl Project Instructions

## Project Overview
GitControl is a Next.js dashboard application for managing GitHub repositories with automatic branch creation.

## Tech Stack
- Next.js 14 with App Router
- TypeScript
- Tailwind CSS v4
- shadcn/ui components
- NextAuth.js for GitHub OAuth
- Octokit for GitHub API

## Key Directories
- `src/app/` - Next.js App Router pages and API routes
- `src/components/` - React components including shadcn/ui
- `src/lib/` - Utility functions, auth config, and GitHub API helpers
- `src/types/` - TypeScript type definitions

## Authentication Flow
- Uses NextAuth.js with GitHub provider
- Requires `repo` and `read:org` scopes for branch creation
- Access token stored in JWT session

## Branch Creation Logic
- Creates two branches from the default branch: `{projectName}` and `{projectName}-dev`
- Names are normalized to lowercase with hyphens

## Development Commands
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run lint` - Run ESLint
