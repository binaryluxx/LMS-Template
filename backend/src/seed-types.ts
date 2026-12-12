export interface News {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  imageUrl: string;
  category: string;
  status: string;
  metaTitle: string;
  metaDesc: string;
  createdAt: string;
  updatedAt: string;
}

export interface Achievement {
  id: string;
  title: string;
  slug: string;
  description: string;
  studentName: string;
  level: string;
  date: string;
  imageUrl: string;
  status: string;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  eventDate: string;
  imageUrl: string;
  albumUrl?: string;
  status: string;
  createdAt: string;
}