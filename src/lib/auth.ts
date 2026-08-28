import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { checkRateLimit, resetRateLimit } from "./rate-limit";

function normalizeModules(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const modules = value.filter((item): item is string => typeof item === "string");
  return modules.length > 0 ? modules : null;
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        login: { label: "Login", type: "text" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.login || !credentials?.password) return null;

        const rateCheck = checkRateLimit(credentials.login);
        if (!rateCheck.allowed) {
          throw new Error(`Trop de tentatives. Réessayez dans ${Math.ceil((rateCheck.retryAfterMs || 0) / 60000)} minutes.`);
        }

        const user = await prisma.user.findUnique({
          where: { login: credentials.login },
          include: {
            service: { include: { division: { include: { organization: { include: { entity: true } } } } } },
            serviceAccess: true,
          },
        });

        if (!user || !user.isActive) return null;

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;

        resetRateLimit(credentials.login);

        return {
          id: user.id,
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          login: user.login,
          role: user.role,
          serviceId: user.serviceId,
          serviceName: user.service.name,
          divisionName: user.service.division.name,
          organizationName: user.service.division.organization.name,
          entityName: user.service.division.organization.entity.name,
          confidentialityLevel: user.confidentialityLevel,
          visibilityLevel: user.visibilityLevel,
          modules: normalizeModules(user.modules),
          serviceAccessIds: user.serviceAccess.map((a) => a.serviceId),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.login = user.login;
        token.role = user.role;
        token.serviceId = user.serviceId;
        token.serviceName = user.serviceName;
        token.divisionName = user.divisionName;
        token.organizationName = user.organizationName;
        token.entityName = user.entityName;
        token.confidentialityLevel = user.confidentialityLevel;
        token.visibilityLevel = user.visibilityLevel;
        token.modules = user.modules;
        token.serviceAccessIds = user.serviceAccessIds;
        token.iat = Math.floor(Date.now() / 1000);
      }

      const lastRefresh = token.lastRefresh;
      const now = Math.floor(Date.now() / 1000);
      if (!lastRefresh || now - lastRefresh > 300) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            include: {
              service: true,
              serviceAccess: true,
            },
          });
          if (dbUser) {
            token.role = dbUser.role;
            token.confidentialityLevel = dbUser.confidentialityLevel;
            token.visibilityLevel = dbUser.visibilityLevel;
            token.modules = normalizeModules(dbUser.modules);
            token.serviceAccessIds = dbUser.serviceAccess.map((a) => a.serviceId);
            token.lastRefresh = now;
          }
        } catch {}
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.login = token.login;
        session.user.role = token.role;
        session.user.serviceId = token.serviceId;
        session.user.serviceName = token.serviceName;
        session.user.divisionName = token.divisionName;
        session.user.organizationName = token.organizationName;
        session.user.entityName = token.entityName;
        session.user.confidentialityLevel = token.confidentialityLevel;
        session.user.visibilityLevel = token.visibilityLevel;
        session.user.modules = token.modules;
        session.user.serviceAccessIds = token.serviceAccessIds;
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
  secret: process.env.NEXTAUTH_SECRET,
};
