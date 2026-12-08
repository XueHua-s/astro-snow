import type { ResumeContact } from '@/types/resume';

export interface ResumePrivacyViolation {
  rule: string;
  match: string;
}

const SENSITIVE_TEXT_RULES: ReadonlyArray<{ name: string; pattern: RegExp }> = [
  {
    name: 'cn-mobile-phone',
    pattern: /(?<!\d)1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g,
  },
  {
    name: 'cn-national-id',
    pattern:
      /(?<!\d)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g,
  },
  {
    name: 'wechat-or-qq-contact',
    pattern: /(?:微信号?|wechat|vx|qq号?)\s*[:：]?\s*[a-zA-Z0-9_-]{4,}/gi,
  },
  {
    name: 'phone-or-address-label',
    pattern:
      /(?:手机号?|电话|联系电话|家庭住址|居住地址|意向城市|期望薪资)\s*[:：]/gi,
  },
  {
    name: 'birth-or-age-label',
    pattern: /(?:出生日期|出生年月|年龄)\s*[:：]\s*\d+/gi,
  },
  {
    name: 'availability-or-status-leak',
    pattern: /(?:随时到岗|(?:到岗时间|求职状态)\s*[:：])/gi,
  },
];

const ALLOWED_CONTACT_KEYS = new Set<keyof ResumeContact>([
  'email',
  'githubUrl',
  'githubHandle',
]);

/**
 * Scan serialized resume copy for sensitive PII patterns that must never appear
 * on the public `/resume/` page.
 */
export function findResumePrivacyViolations(
  content: string,
): ResumePrivacyViolation[] {
  const violations: ResumePrivacyViolation[] = [];

  for (const { name, pattern } of SENSITIVE_TEXT_RULES) {
    pattern.lastIndex = 0;
    let match = pattern.exec(content);
    while (match !== null) {
      violations.push({ rule: name, match: match[0] });
      match = pattern.exec(content);
    }
  }

  return violations;
}

/**
 * Ensure the contact payload exposes strictly Email and GitHub fields only.
 */
export function validateResumeContactKeys(
  contact: Record<string, unknown>,
): string[] {
  const unexpectedKeys: string[] = [];

  for (const key of Object.keys(contact)) {
    if (!ALLOWED_CONTACT_KEYS.has(key as keyof ResumeContact)) {
      unexpectedKeys.push(key);
    }
  }

  return unexpectedKeys;
}
