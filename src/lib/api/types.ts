/**
 * Response types for the live WayPadi API.
 *
 * These mirror the Prisma models as they are serialised by the backend
 * (`Date` -> ISO string, kobo amounts stay integers). Optional relations are
 * marked optional because not every endpoint includes them.
 */

export type Paginated<T> = {
  items: T[];
  nextCursor: string | null;
};

export type ApiRole = "passenger" | "driver" | "support" | "admin";

export type UserStatus = "active" | "suspended" | "deactivated" | "deleted";

export type PublicUser = {
  id: string;
  phoneE164?: string;
  phone?: string;
  email?: string | null;
  status?: string;
  profile?: {
    firstName: string | null;
    lastName: string | null;
    avatarKey?: string | null;
    ratingAvg?: number;
    ratingCount?: number;
  } | null;
};

export type RideOfferStatus =
  "DRAFT" | "PUBLISHED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "EXPIRED";

export type GeoPoint = {
  type: "Point";
  /** `[longitude, latitude]` */
  coordinates: [number, number];
};

export type GeoLineString = {
  type: "LineString";
  coordinates: [number, number][];
};

export type WaitingPoint = {
  label: string;
  address: string;
  point: GeoPoint;
  note: string | null;
  updatedAt: string;
};

export type DetourEvaluation = {
  accepted: boolean;
  detourSeconds: number;
  maxDetourSeconds: number;
  baselineDurationS: number;
  routeDurationS: number;
  routeDistanceM: number;
  route: GeoLineString;
};

export type RideOfferVehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  seatCapacity: number;
};

export type RideOfferDriver = {
  id: string;
  phone: string;
  profile: {
    firstName: string | null;
    lastName: string | null;
    avatarKey: string | null;
    ratingAvg: number;
    ratingCount: number;
  } | null;
};

export type RideOffer = {
  id: string;
  driverId: string;
  vehicleId: string;
  serviceAreaId: string;
  originLabel: string;
  originAddress: string;
  origin: GeoPoint;
  destinationLabel: string;
  destinationAddress: string;
  destination: GeoPoint;
  route: GeoLineString | null;
  routeDistanceM: number;
  routeDurationS: number;
  departureAt: string;
  departureTimezone: string;
  seatsTotal: number;
  seatsAvailable: number;
  farePerSeatKobo: number;
  currency: string;
  bookingPolicy: "APPROVAL" | "INSTANT";
  status: RideOfferStatus;
  notes: string | null;
  waitingPoint?: WaitingPoint | null;
  version: number;
  publishedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  driver?: RideOfferDriver;
  vehicle?: RideOfferVehicle;
};

export type RideOfferSearchResult = {
  id: string;
  originLabel: string;
  destinationLabel: string;
  departureAt: string;
  departureTimezone: string;
  seatsTotal: number;
  seatsAvailable: number;
  farePerSeatKobo: number;
  currency: string;
  driver: {
    profile: Pick<
      NonNullable<RideOfferDriver["profile"]>,
      "firstName" | "lastName" | "ratingAvg" | "ratingCount"
    > | null;
  } | null;
  vehicle: Pick<
    RideOfferVehicle,
    "make" | "model" | "year" | "color" | "seatCapacity"
  > | null;

  waitingPoint?: WaitingPoint | null;
};

export type RideLiveLocation = {
  point: GeoPoint;
  updatedAt: string;
};

export type RideRequestStatus = "OPEN" | "MATCHED" | "CANCELLED" | "EXPIRED";

export type RideRequest = {
  id: string;
  passengerId: string;
  serviceAreaId: string;
  originLabel: string;
  originAddress: string;
  origin: GeoPoint;
  destinationLabel: string;
  destinationAddress: string;
  destination: GeoPoint;
  earliestDepartureAt: string;
  latestDepartureAt: string;
  seatsNeeded: number;
  budgetPerSeatKobo: number | null;
  notes: string | null;
  status: RideRequestStatus;
  expiresAt: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  passenger?: RideOfferDriver;
};

export type RequestOfferStatus =
  "PENDING" | "ACCEPTED" | "DECLINED" | "WITHDRAWN" | "EXPIRED";

export type RequestOffer = {
  id: string;
  rideRequestId: string;
  driverId: string;
  rideOfferId: string;
  seatsOffered: number;
  proposedFarePerSeatKobo: number;
  pickupLabel: string;
  pickupAddress: string;
  pickup: GeoPoint;
  pickupAt: string;
  estimatedArrivalAt: string | null;
  message: string | null;
  terms: string | null;
  status: RequestOfferStatus;
  expiresAt: string;
  respondedAt: string | null;
  withdrawnAt: string | null;
  createdAt: string;
  updatedAt: string;
  driver?: RideOfferDriver;
};

export type ServiceArea = {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  timezone: string;
  currency: string;
  status: string;
  launchPhase: number;
};

export type Place = {
  id: string;
  serviceAreaId: string;
  name: string;
  address: string;
  landmark: string | null;
  location: GeoPoint;
  source: string;
  /** `0` for text search, metres for nearby search. */
  distanceM: number;
};

export type BookingStatus =
  | "PENDING_DRIVER_APPROVAL"
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "DECLINED"
  | "NO_SHOW";

export type BookingPaymentStatus =
  | "NOT_REQUIRED"
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

export type Booking = {
  id: string;
  reference: string;
  rideOfferId: string;
  passengerId: string;
  requestOfferId: string | null;
  bookingType: "DIRECT" | "REQUEST_OFFER";
  status: BookingStatus;
  seats: number;
  farePerSeatKobo: number;
  subtotalKobo: number;
  platformFeeKobo: number;
  totalKobo: number;
  currency: string;
  fareSnapshot: unknown;
  paymentMethod: "ONLINE" | "CASH" | "NONE";
  paymentStatus: BookingPaymentStatus;
  approvalStatus: "NOT_REQUIRED" | "PENDING" | "APPROVED" | "DECLINED";
  pickupLabel: string;
  pickupAddress: string;
  dropoffLabel: string;
  dropoffAddress: string;
  holdExpiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  cancelledBy: "PASSENGER" | "DRIVER" | "SYSTEM" | "ADMIN" | null;
  cancellationReason: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  rideOffer?: RideOffer;
  passenger?: PublicUser;
};

export type Payment = {
  id: string;
  bookingId: string;
  payerId: string;
  provider: string;
  providerReference: string | null;
  amountKobo: number;
  currency: string;
  method: string;
  status: string;
  authorizationUrl: string | null;
  paidAt: string | null;
  failureCode: string | null;
  failureMessage: string | null;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
  booking?: Booking;
};

export type Refund = {
  id: string;
  paymentId: string;
  bookingId: string;
  amountKobo: number;
  reason: string;
  status: string;
  providerRefundReference: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Notification = {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data: unknown;
  readAt: string | null;
  createdAt: string;
};

export type ConversationParticipant = {
  conversationId: string;
  userId: string;
  joinedAt: string;
  lastReadAt: string | null;
  mutedAt: string | null;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string | null;
  attachmentKey: string | null;
  createdAt: string;
  deletedAt: string | null;
};

export type Conversation = {
  id: string;
  bookingId: string | null;
  requestOfferId: string | null;
  createdAt: string;
  updatedAt: string;
  participants: ConversationParticipant[];
  messages: Message[];
};

export type Review = {
  id: string;
  bookingId: string;
  reviewerId: string;
  revieweeId: string;
  reviewerRole: "passenger" | "driver";
  rating: number;
  comment: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type SafetyReport = {
  id: string;
  reporterId: string;
  bookingId: string | null;
  reportedUserId: string | null;
  category: string;
  description: string;
  severity: string;
  status: string;
  assignedToId: string | null;
  resolution: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BlockedUser = {
  blockerId: string;
  blockedId: string;
  createdAt: string;
};

export type Payout = {
  id: string;
  driverId: string;
  periodStart: string;
  periodEnd: string;
  grossKobo: number;
  commissionKobo: number;
  netKobo: number;
  status: string;
  providerTransferReference: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LedgerEntry = {
  id: string;
  accountType: string;
  accountId: string | null;
  bookingId: string | null;
  paymentId: string | null;
  refundId: string | null;
  payoutId: string | null;
  entryType: string;
  debitKobo: number;
  creditKobo: number;
  currency: string;
  createdAt: string;
};

export type AdminMetrics = {
  users: number;
  drivers: number;
  bookings: number;
  paidPayments: number;
  pendingDriverReviews: number;
  pendingVehicleReviews: number;
  pendingDocuments: number;
  grossCollectedKobo: number;
  commissionEarnedKobo: number;
  cashCommissionOutstandingKobo: number;
  pendingPayouts: number;
};

export type AdminUserRole = "passenger" | "driver" | "support" | "admin";
export type AdminAccountStatus = "active" | "suspended" | "deactivated";

export type AdminUserSummary = {
  id: string;
  phone: string;
  phoneVerifiedAt: string | null;
  email: string | null;
  emailVerifiedAt: string | null;
  status: AdminAccountStatus | "deleted";
  roles: AdminUserRole[];
  profile: {
    firstName: string | null;
    lastName: string | null;
    avatarKey: string | null;
    ratingAvg: number;
    ratingCount: number;
  } | null;
  createdAt?: string;
  updatedAt?: string;
  driverStatus: string | null;
  counts: { bookings: number; rideOffers: number; vehicles: number };
};

export type AdminUserDetail = AdminUserSummary & {
  lastLoginAt: string | null;
  driverProfile: (DriverProfile & { documents?: DriverDocument[] }) | null;
  vehicles: Vehicle[];
};

export type CommissionSettings = {
  platformCommissionBps: number;
  cashCommissionThresholdKobo: number;
  cashPaymentsEnabled: boolean;
  updatedAt: string | null;
  updatedById: string | null;
};

export type GeneralSettings = {
  requirePhoneVerification: boolean;
  requireEmailVerification: boolean;
  requiredDriverDocumentTypes?: DriverDocumentType[];
  requiredVehicleDocumentTypes?: DriverDocumentType[];
  updatedAt: string | null;
  updatedById: string | null;
};

export type AdminSettings = {
  commission: CommissionSettings;
  general: GeneralSettings;
  capabilities: {
    paystackMockMode: boolean;
    paystackTransferEnabled: boolean;
    paystackSplitEnabled: boolean;
    paystackSubaccountPercentageCharge: number;
  };
};

export type UpdateCommissionSettingsInput = {
  platformCommissionBps?: number;
  cashCommissionThresholdKobo?: number;
  cashPaymentsEnabled?: boolean;
};

export type UpdateGeneralSettingsInput = {
  requirePhoneVerification?: boolean;
  requireEmailVerification?: boolean;
  requiredDriverDocumentTypes?: DriverDocumentType[];
  requiredVehicleDocumentTypes?: DriverDocumentType[];
};

export type RegistrationPolicy = {
  requirePhoneVerification: boolean;
  requireEmailVerification: boolean;
};

export type AdminConfigValueType =
  | "string"
  | "secret"
  | "url"
  | "integer"
  | "decimal"
  | "boolean"
  | "enum"
  | "string_list";

export type AdminConfigSource = "database" | "environment" | "default";

export type AdminConfigSetting = {
  key: string;
  label: string;
  group: string;
  type: AdminConfigValueType;
  description: string;
  secret: boolean;
  restartRequired: boolean;
  readOnly: boolean;
  source: AdminConfigSource;
  configured: boolean;
  value: string | number | boolean | string[] | null;
  choices?: string[];
  min?: number;
  max?: number;
};

export type AdminConfigGroup = {
  id: string;
  label: string;
  description: string;
};

export type AdminConfigSettings = {
  settings: AdminConfigSetting[];
  groups: AdminConfigGroup[];
  updatedAt: string | null;
  updatedById: string | null;
  restartRequiredKeys: string[];
};

export type UpdateAdminConfigInput = {
  values?: Record<string, unknown>;
  reset?: string[];
};

export type UpdateAdminConfigResult = {
  view: AdminConfigSettings;
  changedKeys: string[];
  restartRequiredKeys: string[];
};

export type AuditLog = {
  id: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  entityKey: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: string;
};

export type DriverDocumentType =
  | "drivers_license"
  | "nin"
  | "proof_of_address"
  | "guarantor"
  | "vehicle_registration"
  | "insurance"
  | "roadworthiness"
  | "vehicle_photo";

export type DriverDocument = {
  id: string;
  vehicleId: string | null;
  type: DriverDocumentType;
  mimeType: string;
  sizeBytes: number;
  status: "pending" | "approved" | "rejected" | "expired" | string;
  expiresAt: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type VehicleStatus = "pending" | "approved" | "rejected" | "suspended";

export type Vehicle = {
  id: string;
  driverId?: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  seatCapacity: number;
  status: VehicleStatus | string;
  approvedAt: string | null;
  rejectionReason: string | null;
  suspensionReason: string | null;
  documents?: DriverDocument[];
  createdAt: string;
  updatedAt: string;
};

export type DriverProfile = {
  userId: string;
  status: string;
  licenseNumber: string;
  licenseExpiry: string;
  yearsExperience: number | null;
  submittedAt: string;
  approvedAt: string | null;
  rejectionReason: string | null;
  suspensionReason: string | null;
  documents: DriverDocument[];
  vehicles: Vehicle[];
  createdAt: string;
  updatedAt: string;
};

export type DriverSummary = {
  userId: string;
  phone: string;
  email: string | null;
  accountStatus: string;
  name: {
    firstName: string | null;
    lastName: string | null;
  } | null;
  status: string;
  submittedAt: string;
  approvedAt: string | null;
  vehicleCount: number;
  pendingDocumentCount: number;
  createdAt: string;
};

export type DriverEligibility = {
  driverStatus: string;
  canAcceptBookings: boolean;
  canPublishTrips: boolean;
  licenseValid: boolean;
  requiredDocumentsComplete: boolean;
  missingDocumentTypes: DriverDocumentType[];
  approvedVehicleCount: number;
  reasons: string[];
};

export type VerificationEvent = {
  id: string;
  action: string;
  actorUserId?: string;
  actor?: { id: string; phone: string };
  metadata: unknown;
  createdAt: string;
};

export type UploadUrl = {
  uploadUrl: string;
  fileKey: string;
  method: "PUT";
  headers: Record<string, string>;
  expiresAt: string;
  maxBytes: number;
};

export type DriverBalance = {
  driverId: string;
  payableKobo: number;
  outstandingCommissionKobo: number;
  lifetimeEarnedKobo: number;
  lifetimeCommissionKobo: number;
  lifetimePaidOutKobo: number;
  cashCommissionBlocked: boolean;
};

export type SettlementAccount = {
  id: string;
  provider: string;
  accountName: string;
  accountNumberLast4: string;
  bankCode: string;
  bankName: string | null;
  active: boolean;
};

export type Bank = {
  name: string;
  code: string;
};

export type UpsertSettlementAccountInput = {
  bankCode: string;
  accountNumber: string;
  accountName?: string;
};
