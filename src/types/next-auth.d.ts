import "next-auth";
import "next-auth/jwt";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    login: string;
    role: string;
    serviceId: string;
    serviceName: string;
    divisionName: string;
    organizationName: string;
    entityName: string;
    confidentialityLevel: number;
    visibilityLevel: number;
    modules: string[] | null;
    serviceAccessIds: string[];
  }

  interface Session {
    user: {
      id: string;
      login: string;
      role: string;
      serviceId: string;
      serviceName: string;
      divisionName: string;
      organizationName: string;
      entityName: string;
      confidentialityLevel: number;
      visibilityLevel: number;
      modules: string[] | null;
      serviceAccessIds: string[];
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    login: string;
    role: string;
    serviceId: string;
    serviceName: string;
    divisionName: string;
    organizationName: string;
    entityName: string;
    confidentialityLevel: number;
    visibilityLevel: number;
    modules: string[] | null;
    serviceAccessIds: string[];
    lastRefresh?: number;
  }
}
