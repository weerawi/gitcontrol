# GitControl - GitHub Repository Manager

A Next.js dashboard for managing GitHub repositories with automatic branch creation.

## Features

- 🔐 GitHub OAuth authentication
- 📁 View public repositories and organizations
- 🏢 Switch between personal account and organization repos
- 🌿 Create project branches automatically (creates `{name}` and `{name}-dev` branches)
- 🎨 Modern UI with shadcn/ui components

## Setup

### 1. Create a GitHub OAuth App

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Click "New OAuth App"
3. Fill in the details:
   - **Application name**: GitControl (or your preferred name)
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**: `http://localhost:3000/api/auth/callback/github`
4. Click "Register application"
5. Copy the **Client ID**
6. Generate a new **Client Secret** and copy it

### 2. Configure Environment Variables

1. Copy the example environment file:
   ```bash
   cp .env.local.example .env.local
   ```

2. Edit `.env.local` and fill in your values:
   ```
   GITHUB_ID=your_github_client_id
   GITHUB_SECRET=your_github_client_secret
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your_secret_here
   ```

3. Generate a secure `NEXTAUTH_SECRET`:
   ```bash
   openssl rand -base64 32
   ```
   Or use any random string generator.

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Use

1. **Login**: Click "Continue with GitHub" to authenticate
2. **Select Account/Organization**: Choose between your personal account or any organization you belong to
3. **Select Repository**: Browse and click on a repository you want to set up
4. **Enter Project Name**: In the dialog, enter your desired project name (e.g., "Erappo")
5. **Create Branches**: Click "Create Branches" to create:
   - `erappo` - Main project branch
   - `erappo-dev` - Development branch

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts  # NextAuth API route
│   │   └── github/
│   │       ├── repos/route.ts            # Get user repos
│   │       ├── orgs/[org]/repos/route.ts # Get org repos
│   │       └── branches/route.ts         # Create branches
│   ├── dashboard/page.tsx                # Main dashboard
│   ├── login/page.tsx                    # Login page
│   └── layout.tsx                        # Root layout
├── components/
│   ├── ui/                               # shadcn/ui components
│   ├── header.tsx                        # Navigation header
│   ├── organization-selector.tsx         # Org/account switcher
│   ├── repository-list.tsx               # Repository grid
│   ├── branch-creation-dialog.tsx        # Branch creation modal
│   └── providers.tsx                     # NextAuth provider
├── lib/
│   ├── auth.ts                           # NextAuth configuration
│   ├── github.ts                         # GitHub API functions
│   └── utils.ts                          # Utility functions
└── types/
    └── next-auth.d.ts                    # NextAuth type extensions
```

## Technologies Used

- [Next.js 14](https://nextjs.org/) - React framework
- [NextAuth.js](https://next-auth.js.org/) - Authentication
- [Octokit](https://github.com/octokit/octokit.js) - GitHub API client
- [shadcn/ui](https://ui.shadcn.com/) - UI components
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [TypeScript](https://www.typescriptlang.org/) - Type safety

## License

MIT
