export interface AuthorProfile {
  name: string;
  slug: string;
  role: string;
  bio: string;
  email?: string | null;
  avatar_url?: string | null;
  article_count?: number;
}

const DEFAULT_EDITORIAL_DESK_PROFILE = {
  name: 'Editorial Desk',
  slug: 'editorial-desk',
  role: 'Desk Editors & Digital Content Team',
  bio: 'Dedicated editorial team verifying breaking news, civic updates, administrative developments, and community stories across Gurugram and Haryana.',
  email: 'boltagurugram@gmail.com',
};

const KNOWN_REPORTER_DEFAULTS: Record<string, { role: string; bio: string; avatar_url?: string }> = {
  'sahil-manchanda': {
    role: 'Editor-in-Chief & Lead Reporter',
    bio: 'Over 5 years of local reporting experience covering Gurugram administration, civic issues, police beat, and Haryana political developments.',
    avatar_url: '/images/authors/sahil-manchanda.jpg',
  },
  'editorial-desk': {
    role: DEFAULT_EDITORIAL_DESK_PROFILE.role,
    bio: DEFAULT_EDITORIAL_DESK_PROFILE.bio,
  },
};

/** Normalize legacy or blank database author values into a public editorial byline. */
export function normalizeAuthorDisplayName(author?: string | null): string {
  const trimmed = (author || '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'admin' || trimmed.toLowerCase() === 'bolta gurugram editorial desk') {
    return 'Editorial Desk';
  }
  return trimmed;
}

/** Convert an author or desk name into a stable URL slug under /author/[slug]. */
export function authorNameToSlug(name?: string | null): string {
  const normalized = normalizeAuthorDisplayName(name);
  const slug = normalized
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'editorial-desk';
}

/** Return database author values that map onto a single public author profile. */
export function getAuthorAliases(nameOrSlug: string): string[] {
  const slug = authorNameToSlug(nameOrSlug);
  if (slug === 'editorial-desk') {
    return ['Editorial Desk', 'Admin', 'Bolta Gurugram Editorial Desk'];
  }
  return [normalizeAuthorDisplayName(nameOrSlug)];
}

/** Merge database reporter metadata with editorial policy fallbacks when DB bio/role are blank. */
export function buildAuthorProfile(input: {
  name?: string | null;
  role?: string | null;
  bio?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  article_count?: number;
}): AuthorProfile {
  const displayName = normalizeAuthorDisplayName(input.name);
  const slug = authorNameToSlug(displayName);
  const known = KNOWN_REPORTER_DEFAULTS[slug];

  const rawRole = (input.role || '').trim();
  const normalizedRole =
    !rawRole || rawRole.toLowerCase() === 'admin' || rawRole.toLowerCase() === 'reporter'
      ? known?.role || 'Staff Reporter'
      : rawRole;

  const rawBio = (input.bio || '').trim();
  const bio =
    rawBio ||
    known?.bio ||
    `Reporter covering verified local news, civic affairs, and public interest developments across Gurugram and Haryana for Bolta Gurugram.`;

  return {
    name: displayName,
    slug,
    role: normalizedRole,
    bio,
    email: input.email || (slug === 'editorial-desk' ? DEFAULT_EDITORIAL_DESK_PROFILE.email : null),
    avatar_url: (input.avatar_url || '').trim() || known?.avatar_url || null,
    article_count: input.article_count ?? 0,
  };
}
