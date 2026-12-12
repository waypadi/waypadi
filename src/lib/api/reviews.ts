import { apiClient } from './client';
import { endpoints } from './endpoints';
import type { Paginated, Review } from './types';

export type CreateReviewInput = {
  bookingId: string;
  rating: number;
  comment?: string;
};

export function createReview(input: CreateReviewInput) {
  return apiClient.post<Review>(endpoints.reviews.create, input);
}

export function listReviewsForUser(userId: string) {
  return apiClient.get<Paginated<Review>>(
    endpoints.reviews.listForUser(userId),
  );
}
