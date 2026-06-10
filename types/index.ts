export type UserRole = 'admin' | 'radiologist' | 'doctor' | 'patient';
export type ReportStatus = 'draft' | 'review' | 'signed' | 'final';
export type RestructuringMode = 'order' | 'concise' | 'academic' | 'personalized';
export type ReportInsertionMode = 'automatic' | 'manual';
export type DisplayMode = 'organ' | 'findings';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
}

// ─── Report Nodes (the live editor state) ────────────────────────────────────
export interface ReportNode {
  id: string;
  name: string;
  text: string;
  isNormal: boolean;
  isHeader?: boolean;
  category?: 'Technique' | 'Findings' | 'Impression';
}

export interface AiChange {
  nodeId: string;
  sectionName: string;
  oldText: string;
  newText: string;
  explanation: string;
}

// ─── Patient ──────────────────────────────────────────────────────────────────
export interface Patient {
  id: string;
  name: string;
  mrn: string;
  age: string;
  gender: string;
  accessionNumber: string;
  studyDate: string;
  referringPhysician: string;
  indication: string;
}

// ─── Template ────────────────────────────────────────────────────────────────
export interface ClinicalTemplate {
  id: string;
  name: string;
  modality?: string;
  nodes: ReportNode[];
}

// ─── DB Entities (API responses) ─────────────────────────────────────────────
export interface ReportItem {
  id?: number;
  sectionCode: string;
  sectionName: string;
  content: string;
  sortOrder: number;
}

export interface DbTemplate {
  id: number;
  title: string;
  modality: string;
  bodyPart: string;
  description: string;
  isGlobal: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  owner?: User;
  sections: DbTemplateSection[];
}

export interface DbTemplateSection {
  id: number;
  sectionCode: string;
  sectionName: string;
  defaultContent: string;
  sortOrder: number;
  isRequired: boolean;
}

export interface DbReport {
  id: number;
  patientName: string;
  accessionNumber: string;
  studyUid: string;
  status: ReportStatus;
  signedAt: string | null;
  createdAt: string;
  updatedAt: string;
  radiologist?: User;
  template?: DbTemplate;
  items: ReportItem[];
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

// ─── Backwards-compatible aliases ────────────────────────────────────────────
export type Report = DbReport;
export type Template = DbTemplate;
export type TemplateSection = DbTemplateSection;
