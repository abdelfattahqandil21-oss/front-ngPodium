export interface BlogPost {
  id: number;
  slug: string;
  date: string;
  title: string;
  body: string;
  imageUrl?: string;
  tags?: string[];
}

export interface BlogPostSummary {
  id: string;
  date: string;
  title: string;
  snippet: string;
  imageUrl?: string;
  tags?: string[];
}
