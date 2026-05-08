// ─── Auth ────────────────────────────────────────────────────────────────────

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  plan: 'free' | 'premium';
  currency: string;
  locale: string;
  theme: 'system' | 'light' | 'dark';
  biometricEnabled: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

// ─── Transaction ─────────────────────────────────────────────────────────────

export type TransactionCategory =
  | 'Food'
  | 'Transport'
  | 'Housing'
  | 'Health'
  | 'Income'
  | 'Other';

export type TransactionStatus = 'pending' | 'settled' | 'failed';

export interface Transaction {
  id: string;
  merchant: string;
  amount: number;          // negative = debit, positive = credit
  currency: string;
  category: TransactionCategory;
  date: string;            // ISO 8601
  reviewed: boolean;
  status: TransactionStatus;
  paymentMethod: string;
  reference: string;
  description: string | null;
}

export interface TransactionsResponse {
  data: Transaction[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
}

export interface TransactionsQuery {
  cursor?: string;
  limit?: string;
  q?: string;
  category?: TransactionCategory;
  type?: 'debit' | 'credit' | 'all';
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export interface CategoryTotal {
  category: TransactionCategory;
  amount: number;
  color: string;
}

export interface DashboardSummary {
  totalBalance: number;
  monthlySpend: number;
  budgetLimit: number;
  categoryBreakdown: CategoryTotal[];
  recentTransactions: Transaction[];
}

// ─── Simulation controls ─────────────────────────────────────────────────────

export interface SimConfig {
  delayMs: number;        // artificial delay added to every response
  failureRate: number;    // 0.0 – 1.0  (0 = never fail, 0.2 = 20% chance)
  failStatusCode: number; // HTTP status returned on simulated failure
}
