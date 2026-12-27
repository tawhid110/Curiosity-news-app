export type CategoryId =
  | 'human-body'
  | 'space-astronomy'
  | 'animals-wildlife'
  | 'nature-earth'
  | 'physics-chemistry'
  | 'tech-inventions'
  | 'psychology-brain'
  | 'history-science';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type ThemeMode = 'light' | 'dark' | 'system';

export type TextSize = 'small' | 'medium' | 'large';

export type NavigationTab = 'home' | 'explore' | 'quiz' | 'library' | 'profile';

export type DiagramKind =
  | 'enteric-nerve'
  | 'capillary-rbc'
  | 'glymphatic'
  | 'cmb-radiation'
  | 'venus-orbit'
  | 'tardigrade'
  | 'bird-magnet'
  | 'mycorrhiza'
  | 'plate-subduction'
  | 'quantum-tunneling'
  | 'glass-network'
  | 'gps-relativity'
  | 'transistor-gate'
  | 'fiber-optics'
  | 'olfactory-bulb'
  | 'spacing-curve'
  | 'color-cones'
  | 'eratosthenes'
  | 'photo-51'
  | 'penicillin-dish';

export interface Category {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  editorialLead: string;
}

export interface SourceReference {
  title: string;
  publisher: string;
  url: string;
  year?: string;
}

export interface QuizQuestion {
  id: string;
  discoveryId: string;
  question: string;
  options: [string, string, string, string];
  correctAnswerIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export type DiscoveryOrigin = 'builtin' | 'manual-pack' | 'daily-feed';

export type DiscoverySourceType = 'peer-reviewed' | 'preprint' | 'agency' | 'editorial';

export interface Discovery {
  id: string;
  title: string;
  categoryId: CategoryId;
  hook: string;
  body: string[];
  additionalDetails: {
    heading: string;
    detail: string;
  }[];
  didYouKnow: string;
  imageUrl?: string;
  diagramKind?: DiagramKind;
  imageCaption: string;
  imageAttribution: string;
  imageLicense: string;
  readingTimeMinutes: number;
  difficulty: Difficulty;
  tags: string[];
  sourceReferences: SourceReference[];
  relatedDiscoveryIds: string[];
  popularityScore: number;
  createdAt: string;
  quizQuestions: QuizQuestion[];
  origin?: DiscoveryOrigin;
  discoveredDate?: string;
  sourceType?: DiscoverySourceType;
  canonicalSourceHash?: string;
}

export interface Bookmark {
  discoveryId: string;
  savedAt: string;
  collectionIds: string[];
}

export interface ReadingProgress {
  discoveryId: string;
  scrollPercent: number;
  completed: boolean;
  xpAwarded: boolean;
  lastReadAt: string;
  completedAt?: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
}

export type QuizMode = 'category' | 'random' | 'daily' | 'article' | 'review-missed';

export interface QuizAttempt {
  id: string;
  mode: QuizMode;
  categoryId?: CategoryId;
  discoveryId?: string;
  dateKey: string;
  completedAt: string;
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  xpEarned: number;
  answers: QuizAnswerRecord[];
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export type AchievementId =
  | 'first-discovery'
  | 'curious-mind'
  | 'knowledge-seeker'
  | 'master-scholar'
  | 'perfect-score'
  | 'quiz-ace'
  | 'bookworm'
  | 'deep-diver'
  | 'seven-day-streak'
  | 'science-explorer';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  target: number;
}

export interface UnlockedAchievement {
  id: AchievementId;
  unlockedAt: string;
}

export interface UserStatistics {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDateKey: string | null;
  activeDateKeys: string[];
  completedArticleIds: string[];
  completedDailyChallengeDates: string[];
  awardedQuizSignatures: string[];
}

export interface UserPreferences {
  theme: ThemeMode;
  textSize: TextSize;
  dailyReminderEnabled: boolean;
  reminderTime: string;
  dailyGoalArticles: number;
}

export interface PersonalizationState {
  onboardingCompleted: boolean;
  selectedInterests: CategoryId[];
  exploredTopics: string[];
}

export interface DailyFeedMeta {
  lastSyncedAt: string | null;
  lastFeedVersion: string | null;
  autoSyncEnabled: boolean;
  customFeedUrl?: string;
}

export interface PersistedUserState {
  schemaVersion: number;
  bookmarks: Record<string, Bookmark>;
  readingProgress: Record<string, ReadingProgress>;
  quizAttempts: QuizAttempt[];
  collections: Collection[];
  achievements: Record<string, UnlockedAchievement>;
  statistics: UserStatistics;
  preferences: UserPreferences;
  personalization: PersonalizationState;
  importedDiscoveries: Discovery[];
  dailyFeed: DailyFeedMeta;
}

export interface ContentPackPayload {
  packName: string;
  version: string;
  discoveries: Discovery[];
}
