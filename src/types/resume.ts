import type { MarkdownHeading } from '@/types/markdown';

export type ResumeIconName = `ri:${string}` | `/img/resume/${string}`;

export interface ResumeLink {
  label: string;
  href: string;
}

export interface ResumeContact {
  email: string;
  githubUrl: string;
  githubHandle: string;
}

export interface ResumeSkillGroup {
  title: string;
  icon: ResumeIconName;
  summary: string;
  coreSkills: string[];
  ecosystemSkills: string[];
}

export interface ResumeHighlight {
  title: string;
  metric?: string;
  link?: ResumeLink;
  prLinks?: ResumeLink[];
  description: string;
}

export interface ResumeDeliverableGroup {
  id: string;
  index: string;
  icon: ResumeIconName;
  title: string;
  stack: string[];
  highlights: ResumeHighlight[];
}

export interface ResumeDeliveryCase {
  title: string;
  category: string;
  icon: ResumeIconName;
  description: string;
}

export interface ResumeExperience {
  icon: ResumeIconName;
  id: string;
  company: string;
  brand?: string;
  role: string;
  period: string;
  links?: ResumeLink[];
  summary: string;
  stack?: string[];
  deliverableGroups?: ResumeDeliverableGroup[];
  cases?: ResumeDeliveryCase[];
}

export interface ResumeFeaturedOpenSource {
  icon: ResumeIconName;
  id: string;
  name: string;
  roleBadge: string;
  releaseBadge: string;
  repoUrl: string;
  repoLabel: string;
  stack: string[];
  highlights: ResumeHighlight[];
}

export interface ResumeUpstreamContribution {
  icon: ResumeIconName;
  project: string;
  scaleBadge?: string;
  prs: ResumeLink[];
  description: string;
}

export interface ResumePersonalProject {
  icon: ResumeIconName;
  id: string;
  name: string;
  roleBadge: string;
  repo?: ResumeLink;
  summary: string;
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
  skills: ResumeSkillGroup[];
  experiences: ResumeExperience[];
  featuredOpenSource: ResumeFeaturedOpenSource;
  upstreamContributions: ResumeUpstreamContribution[];
  personalProjects: ResumePersonalProject[];
  education: ResumeEducation[];
  headings: MarkdownHeading[];
}
