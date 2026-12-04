export type AuthAccountType = 'USER' | 'CUSTOMER';

export interface AuthenticatedUser {
    id: string;
    email: string;
    name: string;
    accountType: AuthAccountType;
    agencyIds: string[];
}

export interface LoginRequest {
    email: string;
    password: string;
    accountType: AuthAccountType;
}

export interface LoginResponse {
    accessToken: string;
    user: AuthenticatedUser;
}
