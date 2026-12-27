export type UserRole =
  | "buyer"
  | "tenant"
  | "owner"
  | "seller"
  | "broker"
  | "channel_partner"
  | "builder"
  | "admin"
  | "staff";

export type RoleApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export type StaffRoleType =
  | "super_admin"
  | "property_verification_staff"
  | "enquiry_manager"
  | "deal_manager"
  | "channel_partner_manager"
  | "finance_manager"
  | "support_staff";

export type VerificationStatus =
  | "unverified"
  | "submitted"
  | "under_review"
  | "verified"
  | "rejected"
  | "suspended";

export type PropertyCategory =
  | "residential_apartment"
  | "independent_house"
  | "villa"
  | "plot"
  | "agricultural_land"
  | "commercial_office"
  | "shop"
  | "warehouse"
  | "industrial_property"
  | "new_builder_project"
  | "other";

export type ListingIntent = "sale" | "rent";

export type ListingStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "correction_required"
  | "approved"
  | "published"
  | "paused"
  | "rejected"
  | "expired"
  | "sold"
  | "rented";

export type FurnishingStatus =
  | "unfurnished"
  | "semi_furnished"
  | "fully_furnished";

export type EnquiryStatus =
  | "new"
  | "assigned"
  | "contacted"
  | "site_visit_scheduled"
  | "qualified"
  | "closed"
  | "spam";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  state: string | null;
  avatar_url: string | null;
  verification_status: VerificationStatus;
  is_active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRecord {
  id: string;
  user_id: string;
  role: UserRole;
  status: RoleApprovalStatus;
  approved_by: string | null;
  approved_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface StaffPermissionRecord {
  id: string;
  user_id: string;
  staff_role: StaffRoleType;
  permissions: Record<string, boolean>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRecord {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface PublicProperty {
  id: string;
  public_listing_id: string;
  category: PropertyCategory;
  intent: ListingIntent;
  title: string;
  description: string;
  asking_price: number;
  is_negotiable: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  carpet_area_sqft: number | null;
  built_up_area_sqft: number | null;
  plot_area_sq_yd: number | null;
  furnishing: FurnishingStatus | null;
  floor_number: number | null;
  total_floors: number | null;
  parking_spaces: number;
  age_of_property: string | null;
  availability: string;
  country: string;
  state: string;
  city: string;
  locality: string;
  approx_lat: number | null;
  approx_lng: number | null;
  status: ListingStatus;
  is_verified: boolean;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
}

export interface PublicPropertyMedia {
  id: string;
  property_id: string;
  media_type: "photo" | "video" | "floor_plan";
  public_url: string | null;
  is_watermarked: boolean;
  sort_order: number;
}
