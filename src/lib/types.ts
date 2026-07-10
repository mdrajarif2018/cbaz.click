export interface LinkSummary {
  id: number;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title: string | null;
  clicks: number;
  isActive: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface LinkDetails {
  link: LinkSummary;
  analytics: {
    totalClicks: number;
    last24h: number;
    daily: { day: string; count: number }[];
    topReferers: { referer: string; count: number }[];
  };
  recentClicks: {
    id: number;
    clickedAt: string;
    userAgent: string | null;
    referer: string | null;
    country: string | null;
  }[];
}
