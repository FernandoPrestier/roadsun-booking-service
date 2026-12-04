export type AuthAccountType = 'USER' | 'CUSTOMER';

export interface JwtPayload {
  sub: string;
  email: string;
  accountType: AuthAccountType;
  agencyIds?: string[];
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  accountType: AuthAccountType;
  agencyIds: string[];
}
