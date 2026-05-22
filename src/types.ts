export interface TestCase {
  input: string;
  expectedOutput: string;
}

export interface Question {
  id: string;
  title: string;
  titleSlug: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: 'Arrays' | 'Strings' | 'Dynamic Programming' | 'Trees' | 'Graphs' | 'Greedy' | 'Math';
  description: string;
  constraints: string[];
  starterCode: {
    javascript: string;
    python: string;
    cpp: string;
    java: string;
  };
  testCases: TestCase[];
}

export interface Submission {
  id: string;
  questionId: string;
  questionTitle: string;
  language: string;
  code: string;
  status: 'Accepted' | 'Wrong Answer' | 'Compile Error' | 'Runtime Error' | 'Pending';
  errorMessage?: string;
  runtime: number; // in ms
  memory: string; // e.g. "O(N)" or in KB
  timeComplexity: string; // e.g., "O(N)"
  spaceComplexity: string; // e.g., "O(1)"
  analysis: string; // Detailed AI output explaining complexity and correctness
  suggestions: string[]; // List of optimization ideas
  submittedAt: string;
  beatsRuntime?: number;
  beatsMemory?: number;
}

export interface UserProfile {
  username: string;
  email: string;
  streak: number;
  solvedCount: number;
  solvedList: string[]; // questionIds
  categoryStats: Record<string, number>; // arrays, trees, etc. Solved counts.
  joinedAt: string;
}

export interface EmailLog {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  sentAt: string;
  type: 'Welcome' | 'Submission' | 'Streak' | 'System';
}

export interface PostmanCall {
  method: 'GET' | 'POST';
  endpoint: string;
  headers: Record<string, string>;
  body: string;
  responseStatus?: number;
  responseHeaders?: Record<string, string>;
  responseBody?: string;
  latency?: number;
}
