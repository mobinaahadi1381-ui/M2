// Common types for Ketabino Library Management System

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'inactive';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: UserRole;
  status: UserStatus;
  membershipDate: string;
  lastLogin?: string;
}

export interface UserSettings {
  userId: string;
  theme: 'light' | 'dark' | 'system';
  emailNotifications: boolean;
  dueDateReminder: boolean;
  overdueAlert: boolean;
  reservationAlert: boolean;
  bookAvailableAlert: boolean;
  recommendationAlert: boolean;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
  description: string;
  bookCount: number;
  iconName: string;
}

export interface Author {
  id: string;
  name: string;
  biography: string;
  birthYear?: number;
  country: string;
  bookCount: number;
}

export interface Publisher {
  id: string;
  name: string;
  city: string;
  foundedYear?: number;
}

export type CopyStatus = 'AVAILABLE' | 'BORROWED' | 'LOST' | 'DAMAGED' | 'MAINTENANCE' | 'RESERVED';

export interface BookCopy {
  id: string;
  bookId: string;
  copyCode: string;
  status: CopyStatus;
  condition: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  shelfLocation: string;
  createdAt: string;
}

export interface TaaghcheBookAuthor {
  id?: number;
  firstName?: string;
  lastName?: string;
  type?: number;
  slug?: string;
}

export interface TaaghcheBookType {
  id: number;
  name: string;
  price: number;
  beforeOffPrice?: number;
}

export interface TaaghcheBookComment {
  user: string;
  rate: number;
  comment: string;
  creationDate: string;
}

export interface LiveTaaghcheData {
  id: number;
  title: string;
  authors: TaaghcheBookAuthor[];
  authorsText: string;
  publisher: string;
  price: number; // in Tomans
  beforeOffPrice: number;
  hasDiscount: boolean;
  discountPercent: number;
  rating: number;
  ratesCount: number;
  coverUri: string;
  types: TaaghcheBookType[];
  formatName: string; // 'کتاب صوتی' | 'کتاب الکترونیکی' | 'کتاب چاپی'
  isAudio: boolean;
  publishDate?: string;
  numberOfPages?: number;
  description?: string;
  shareUrl: string;
  webUrl: string;
  subscriptionAvailable?: boolean;
  comments?: TaaghcheBookComment[];
}

export interface Book {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  translator?: string;
  publisherId: string;
  publisherName: string;
  isbn: string;
  genreId: string;
  genreName: string;
  genreSlug: string;
  publicationYear: number;
  pages: number;
  language: string;
  summary: string;
  description: string;
  rating: number;
  reviewCount: number;
  coverUrl: string;
  coverSource: string;
  coverStoragePath?: string;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  lostCopies: number;
  viewCount: number;
  borrowCount: number;
  createdAt: string;
  updatedAt: string;
  copies?: BookCopy[];
  isFavorite?: boolean;
  userActiveLoan?: Loan;
  userActiveReservation?: Reservation;
  taaghcheData?: LiveTaaghcheData | null;
  taaghcheId?: number;
}

export type LoanStatus = 'ACTIVE' | 'RETURNED' | 'OVERDUE';

export interface Loan {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  bookId: string;
  bookTitle?: string;
  bookCover?: string;
  authorName?: string;
  copyId: string;
  copyCode?: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  status: LoanStatus;
  renewalCount: number;
  lateDays: number;
  fineAmount: number;
  fineStatus?: 'NONE' | 'UNPAID' | 'PAID';
  createdAt: string;
}

export type ReservationStatus = 'PENDING' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';

export interface Reservation {
  id: string;
  userId: string;
  userName?: string;
  bookId: string;
  bookTitle?: string;
  bookCover?: string;
  reservationDate: string;
  status: ReservationStatus;
  queuePosition: number;
  notifiedAt?: string;
  expiresAt?: string;
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  bookId: string;
  book?: Book;
  createdAt: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  bookId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type NotificationType = 
  | 'loan' 
  | 'return' 
  | 'due_soon' 
  | 'overdue' 
  | 'reservation' 
  | 'available' 
  | 'recommendation' 
  | 'payment' 
  | 'system';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface Fine {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  loanId: string;
  bookTitle?: string;
  amount: number;
  reason: string;
  status: 'UNPAID' | 'PAID';
  paidAt?: string;
  paymentId?: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  fineId: string;
  amount: number;
  trackingCode: string;
  cardNumberMasked: string;
  paymentMethod: string;
  status: 'SUCCESS' | 'FAILED';
  createdAt: string;
}

export interface ReadingHistoryItem {
  id: string;
  userId: string;
  bookId: string;
  bookTitle: string;
  bookCover: string;
  authorName: string;
  genreName: string;
  action: 'view' | 'search' | 'borrow' | 'return' | 'favorite';
  createdAt: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendedBooks?: Book[];
  suggestedActions?: {
    type: 'borrow' | 'reserve' | 'view_book' | 'view_genre' | 'search';
    label: string;
    bookId?: string;
    genreSlug?: string;
    query?: string;
  }[];
  timestamp: string;
}

export interface AssistantConversation {
  id: string;
  userId?: string;
  sessionId: string;
  title: string;
  messages: AssistantMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface LibraryStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  lostCopies: number;
  totalUsers: number;
  activeLoans: number;
  overdueLoans: number;
  totalReservations: number;
  pendingFinesAmount: number;
  paidFinesAmount: number;
  totalReviews: number;
  genresCount: number;
  imagesHealth: {
    total: number;
    valid: number;
    broken: number;
  };
}
