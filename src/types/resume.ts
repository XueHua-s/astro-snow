import type { MarkdownHeading } from '@/types/markdown';

export interface ResumeLink {
  label: string;
  href: string;
}

export interface ResumeContact {
  email: string;
  githubUrl: string;
  githubHandle: string;
}

export interface ResumeMetric {
  value: string;
  label: string;
  detail: string;
}

export interface ResumeStrength {
  icon: string;
  title: string;
  metric: string;
  body: string;
}

export interface ResumeSkillGroup {
  title: string;
  icon: string;
  summary: string;
  coreSkills: string[];
  ecosystemSkills: string[];
}

export interface ResumeExperience {
  id: string;
  company: string;
  role: string;
  period: string;
  summary: string;
  scopes: string[];
}

export interface ResumeHighlight {
  title: string;
  metric?: string;
  description: string;
}

export interface ResumeFeaturedProject {
  id: string;
  index: string;
  title: string;
  role: string;
  links: ResumeLink[];
  prLinks?: ResumeLink[];
  stack: string[];
  summary: string;
  highlights: ResumeHighlight[];
}

export interface ResumeDeliveryCase {
  title: string;
  category: string;
  icon: string;
  stack: string[];
  description: string;
}

export interface ResumeEnterprisePortfolio {
  id: string;
  index: string;
  title: string;
  role: string;
  period: string;
  stack: string[];
  cases: ResumeDeliveryCase[];
}

export interface ResumeFeaturedOpenSource {
  id: string;
  name: string;
  roleBadge: string;
  stars: string;
  releaseBadge: string;
  repoUrl: string;
  repoLabel: string;
  kpis: string[];
  stack: string[];
  highlights: ResumeHighlight[];
}

export interface ResumeUpstreamContribution {
  project: string;
  stars?: string;
  scale?: string;
  prs: ResumeLink[];
  description: string;
}

export interface ResumePersonalProject {
  id: string;
  name: string;
  roleBadge: string;
  repoUrl: string;
  repoLabel: string;
  stack: string[];
  highlights: ResumeHighlight[];
}

export interface ResumeEducation {
  school: string;
  degree: string;
  period: string;
  status: string;
}

export interface ResumeProfile {
  pageTitle: string;
  description: string;
  displayName: string;
  role: string;
  positioning: string;
  experienceBadge: string;
  updated: string;
  privacyNote: string;
  contact: ResumeContact;
}

export interface ResumeData {
  profile: ResumeProfile;
  metrics: ResumeMetric[];
  strengths: ResumeStrength[];
  skills: ResumeSkillGroup[];
  experiences: ResumeExperience[];
  featuredProjects: ResumeFeaturedProject[];
  enterprisePortfolio: ResumeEnterprisePortfolio;
  featuredOpenSource: ResumeFeaturedOpenSource;
  upstreamContributions: ResumeUpstreamContribution[];
  personalProjects: ResumePersonalProject[];
  education: ResumeEducation[];
  headings: MarkdownHeading[];
}
