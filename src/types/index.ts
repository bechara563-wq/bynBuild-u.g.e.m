export type ThemeMode = 'light' | 'dark';

export type UserRole = 'super_admin' | 'admin' | 'student';

export type ConfirmationStatus = 'pending' | 'confirmed' | 'excused';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export type SwapStatus = 'under_review' | 'approved' | 'rejected';

export type ArabicWeekday =
  | 'السبت'
  | 'الأحد'
  | 'الاثنين'
  | 'الثلاثاء'
  | 'الأربعاء'
  | 'الخميس'
  | 'الجمعة';

export type StudentAvatarCharacter = 'male' | 'female';

export interface StudentRegistrationInput {
  fullName: string;
  phone: string;
  universityId: string;
  faculty: string;
  major: string;
  academicLevel: string;
  avatarCharacter?: StudentAvatarCharacter | null;
}

export interface StudentRecord {
  id: number;
  profileId?: number;
  fullName: string;
  phone: string;
  universityId: string;
  faculty: string;
  major: string;
  academicLevel: string;
  avatarCharacter?: StudentAvatarCharacter | null;
  isActive: boolean;
  registeredAt: string;
}

export interface AdminUserProfile {
  adminId: number;
  profileId: number;
  email: string;
  fullName: string;
  titleAr: string;
  isSuperAdmin: boolean;
  permissions: string[];
}

export interface PermissionCatalogItem {
  id: number;
  code: string;
  nameAr: string;
  category: string;
}

export interface AdministratorItem {
  id: number;
  email: string;
  fullName: string;
  titleAr: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  permissions: string[];
}

export interface MediaAssetStatus {
  path: string;
  label: string;
  available: boolean;
  checked: boolean;
}

export interface DashboardStatItem {
  id: string;
  label: string;
  value: number | string;
  subtitle: string;
  tone: 'green' | 'gold' | 'neutral' | 'crimson';
}

export interface StudentSelfDutyItem {
  id: number;
  studentId: number;
  date: string;
  weekdayAr: string;
  startTime: string;
  endTime: string;
  status: 'confirmed' | 'cancelled';
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  slotRegisteredCount?: number;
  maxCapacity?: number;
}

export interface AdminSelfDutyItem extends StudentSelfDutyItem {
  studentName: string;
  universityId: string;
  phone: string;
  faculty: string;
  major: string;
}

export interface DutySlotSummary {
  key: string;
  date: string;
  weekdayAr: string;
  startTime: string;
  endTime: string;
  count: number;
  capacity: number;
  students: Array<{
    dutyId: number;
    studentId: number;
    fullName: string;
    universityId: string;
  }>;
}

export type DeveloperDonationStatus = 'sent_unverified' | 'confirmed' | 'rejected';

export interface DeveloperUserProfile {
  developerId: number;
  email: string;
  fullName: string;
  permissionCode: 'developer_admin';
}

export interface DeveloperSupportConfigDto {
  pageTitle: string;
  introText: string;
  instructionsText: string;
  suggestedAmountsMru: number[];
  suggestedAmountsUsdt: number[];
}

export interface DeveloperPaymentMethodDto {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  currency: 'MRU' | 'USDT';
  accountLabelAr: string;
  accountValue: string | null;
  accountHolderName: string | null;
  networks: string[];
  instructionsAr: string | null;
  logoUrl: string | null;
  isEnabled: boolean;
  displayOrder: number;
  isConfigured?: boolean;
}

export interface DeveloperDonationDto {
  id: number;
  referenceCode: string;
  paymentMethodId: number;
  paymentMethodCode: string;
  paymentMethodNameAr: string;
  currency: 'MRU' | 'USDT';
  amount: number;
  selectedNetwork: string | null;
  donorName: string | null;
  isAnonymous: boolean;
  donorNote: string | null;
  receiptFileName: string | null;
  receiptMimeType: string | null;
  hasReceipt: boolean;
  status: DeveloperDonationStatus;
  statusLabelAr?: string;
  developerNote: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

export interface DeveloperStatsSummaryDto {
  totalNotices: number;
  sentUnverifiedCount: number;
  confirmedCount: number;
  rejectedCount: number;
  confirmedAmountMru: number;
  confirmedAmountUsdt: number;
  unverifiedAmountMru: number;
  unverifiedAmountUsdt: number;
  byMethod: Array<{
    code: string;
    nameAr: string;
    currency: string;
    noticesCount: number;
    confirmedCount: number;
    confirmedAmount: number;
  }>;
}

export interface DeveloperAuditLogDto {
  id: number;
  developerId: number | null;
  actorEmail: string;
  actionType: string;
  entityType: string;
  entityId: string;
  previousValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: string;
}

export type InstitutionalPageSlug =
  | 'about'
  | 'what-we-offer'
  | 'terms'
  | 'privacy'
  | 'contact'
  | 'faq'
  | 'intellectual-property'
  | 'cookies';

export type SitePageSectionKind = 'article' | 'card' | 'faq' | 'pillar' | 'highlight';

export interface SitePageSection {
  id: string;
  heading: string;
  body: string;
  items?: string[];
  kind?: SitePageSectionKind;
}

export interface SitePageSummaryDto {
  slug: InstitutionalPageSlug;
  routePath: string;
  titleAr: string;
  subtitleAr: string;
  iconKey: string;
  tone: 'emerald' | 'gold' | 'teal' | 'sky' | 'violet' | 'crimson' | 'neutral';
  isPublished: boolean;
  showInNav: boolean;
  showInFooter: boolean;
  displayOrder: number;
  updatedAt: string;
}

export interface SitePageDto extends SitePageSummaryDto {
  id?: number;
  heroSummaryAr: string;
  sections: SitePageSection[];
  closingNoteAr: string | null;
}

export interface SiteContactInfoDto {
  organizationNameAr: string;
  facultyOfficeAr: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  addressAr: string | null;
  workingHoursAr: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  telegramUrl: string | null;
  xUrl: string | null;
  additionalNoteAr: string | null;
  updatedAt: string;
}


