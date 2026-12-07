export type DemoCategory =
  | 'Builders & Real Estate'
  | 'Healthcare & Clinics'
  | 'E-Commerce & Retail'
  | 'Automotive & Mobility'
  | 'Enterprise SaaS'
  | 'Custom Web App';

export type PreviewMode = 'builtin' | 'external';

export type BuiltinTemplateId = 'builders' | 'healthcare' | 'ecommerce' | 'automotive';

export type DeviceViewport =
  | 'desktop'
  | 'tablet'
  | 'mobile'
  | 'mobile_app';

export type SeatRole = 'primary' | 'reviewer';

export interface ApprovedSeat {
  id: string;
  name: string;
  phone: string;
  role: SeatRole;
  approvedAt: number;
  lastLoginAt: number | null;
  activeSessionId?: string | null;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export interface PhoneAccessRequest {
  id: string;
  clientId: string;
  userId: string;
  companyName: string;
  requesterName: string;
  phone: string;
  status: AccessRequestStatus;
  issuedOtp?: string;
  otpExpiresAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface AccessAuditEntry {
  id: string;
  clientId: string;
  companyName: string;
  userId: string;
  actorLabel: string;
  event: string;
  timestamp: number;
}

export interface DemoCatalogItem {
  id: string;
  title: string;
  category: DemoCategory;
  summary: string;
  thumbnailUrl: string;
  techStack: string[];
  previewMode: PreviewMode;
  builtinTemplateId?: BuiltinTemplateId;
  active: boolean;
  updatedAt: number;
  unlocked?: boolean;
  hasExternalSource?: boolean;
}

export interface AdminDemoItem extends DemoCatalogItem {
  sourceUrl: string;
  viewCount: number;
}

export interface ClientAccount {
  id: string;
  userId: string;
  companyName: string;
  contactName: string;
  phone: string;
  assignedDemoIds: string[];
  maxSeats: number;
  approvedSeats: ApprovedSeat[];
  createdAt: number;
  expiresAt: number;
  expiryDays: number;
  active: boolean;
  lastLoginAt: number | null;
  lastViewedAt: number | null;
  viewCount: number;
}

export type FeedbackType = 'correction' | 'requirement';
export type FeedbackPriority = 'normal' | 'high' | 'urgent';
export type FeedbackStatus = 'pending' | 'in_progress' | 'completed';

export interface FeedbackItem {
  id: string;
  demoId: string;
  demoTitle: string;
  clientId: string;
  clientName: string;
  userId: string;
  type: FeedbackType;
  section: string;
  priority: FeedbackPriority;
  message: string;
  status: FeedbackStatus;
  adminReply: string;
  createdAt: number;
  updatedAt: number;
}

export interface ClientSession {
  token: string;
  client: ClientAccount;
  seatLabel: string;
  seatPhone: string;
  seatRole: SeatRole;
}

export interface LaunchDemoResponse {
  demo: DemoCatalogItem;
  externalUrl?: string;
  watermarkText: string;
  viewedAt: number;
}
