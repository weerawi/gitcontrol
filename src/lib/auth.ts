import { NextAuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";

export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID!,
      clientSecret: process.env.GITHUB_SECRET!,
      authorization: {
        params: {
          // 'repo' scope is required to create branches and manage private repos
          // 'read:org' scope is required to access organization repositories
          scope: "read:user user:email repo read:org", 
        },
      },
    }),
  ],
  callbacks: {
    // 1. When GitHub returns the token, save it to the JWT
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      if (profile) {
        token.login = (profile as { login?: string }).login;
      }
      return token;
    },
    // 2. Expose the token in the session object so the frontend/API can see it
    async session({ session, token }) {
      session.accessToken = token.accessToken;
      if (session.user) {
        session.user.id = token.sub;
        session.user.login = token.login;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
};