import { apiClient } from './client';
import { endpoints } from './endpoints';
import type {
  Bank,
  DriverBalance,
  LedgerEntry,
  Paginated,
  Payout,
  SettlementAccount,
  UpsertSettlementAccountInput,
} from './types';

export type CreatePayoutInput = {
  driverId: string;
  periodStart: string;
  periodEnd: string;
  grossKobo: number;
  commissionKobo?: number;
  netKobo: number;
};

/** Admin only. */
export function createPayout(input: CreatePayoutInput) {
  return apiClient.post<Payout>(endpoints.payouts.create, input);
}

/** Admins see every payout; drivers see their own. */
export function listPayouts() {
  return apiClient.get<Paginated<Payout>>(endpoints.payouts.list);
}

/** Admin only. */
export function markPayoutPaid(
  payoutId: string,
  providerTransferReference: string,
) {
  return apiClient.post<Payout>(endpoints.payouts.markPaid(payoutId), {
    providerTransferReference,
  });
}

/** Admin only. */
export function getLedgerEntries() {
  return apiClient.get<Paginated<LedgerEntry>>(endpoints.payouts.ledger);
}

export function requestWithdrawal() {
  return apiClient.post<Payout>(endpoints.payouts.requestWithdrawal);
}

export function getDriverBalance() {
  return apiClient.get<DriverBalance>(endpoints.payouts.balance);
}

export function getSettlementAccount() {
  return apiClient.get<SettlementAccount | null>(endpoints.payouts.settlementAccount);
}

export function upsertSettlementAccount(input: UpsertSettlementAccountInput) {
  return apiClient.put<SettlementAccount>(endpoints.payouts.settlementAccount, input);
}

export function listBanks() {
  return apiClient.get<Bank[]>(endpoints.payouts.banks);
}
