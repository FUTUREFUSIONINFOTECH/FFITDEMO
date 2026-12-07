export type DeviceViewport = 'desktop' | 'tablet' | 'mobile' | 'mobile_app';
export type BuiltinTemplateId = 'builders' | 'healthcare' | 'ecommerce' | 'automotive';
export type PreviewMode = 'builtin' | 'external';
export type FeedbackType = 'correction' | 'requirement';
export type FeedbackPriority = 'normal' | 'high' | 'urgent';
export type FeedbackStatus = 'pending' | 'in_progress' | 'completed';

export interface DemoCatalogItem {
  id: string;
  title: string;
  thumbnailUrl: string;
  previewMode: PreviewMode;
  builtinTemplateId?: BuiltinTemplateId;
}

export interface ClientAccount {
  companyName: string;
  expiresAt: number;
}

export interface FeedbackItem {
  id: string;
  type: FeedbackType;
  section: string;
  priority: FeedbackPriority;
  message: string;
  status: FeedbackStatus;
  adminReply: string;
  createdAt: number;
}

export interface LaunchDemoResponse {
  demo: DemoCatalogItem;
  externalUrl?: string;
  watermarkText: string;
  viewedAt: number;
}
