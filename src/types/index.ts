export interface AnalysisResult {
  projectRoot: string;
  language: 'javascript' | 'typescript' | 'java' | 'python' | 'go';
  packageManager?: 'npm' | 'yarn' | 'pnpm' | 'maven' | 'gradle' | 'pip';
  dependencies: DependencyInfo[];
  frameworkVersion?: FrameworkVersion;
  migrationTargets: MigrationTarget[];
  files: FileAnalysis[];
}

export interface DependencyInfo {
  name: string;
  currentVersion: string;
  latestVersion?: string;
  type: 'runtime' | 'dev';
  location: string; // package.json, pom.xml, etc.
}

export interface FrameworkVersion {
  name: string; // 'node', 'react', 'express', etc.
  current: string;
  recommended?: string;
  eol?: boolean; // End of life
}

export interface MigrationTarget {
  type: 'runtime' | 'framework' | 'library';
  from: string;
  to: string;
  complexity: 'low' | 'medium' | 'high';
  estimatedChanges: number;
  breakingChanges: string[];
}

export interface FileAnalysis {
  path: string;
  language: string;
  imports: string[];
  exports: string[];
  hasTests: boolean;
  lintIssues?: number;
}

export interface TransformResult {
  filePath: string;
  originalContent: string;
  transformedContent: string;
  changes: CodeChange[];
  success: boolean;
  errors?: string[];
}

export interface CodeChange {
  line: number;
  type: 'addition' | 'deletion' | 'modification';
  description: string;
  before?: string;
  after?: string;
}

export interface ValidationResult {
  success: boolean;
  testsRun: number;
  testsPassed: number;
  testsFailed: number;
  lintErrors: number;
  typeErrors: number;
  buildSuccess: boolean;
  errors: ValidationError[];
  suggestions: string[];
}

export interface ValidationError {
  type: 'test' | 'lint' | 'type' | 'build';
  file?: string;
  line?: number;
  message: string;
  severity: 'error' | 'warning';
}

export interface MigrationPlan {
  id: string;
  target: MigrationTarget;
  steps: MigrationStep[];
  estimatedDuration: string;
  rollbackStrategy: string;
}

export interface MigrationStep {
  order: number;
  description: string;
  type: 'dependency' | 'code' | 'config' | 'test';
  files: string[];
  automated: boolean;
}

export interface PullRequestData {
  title: string;
  body: string;
  branch: string;
  baseBranch: string;
  files: string[];
  commits: CommitInfo[];
}

export interface CommitInfo {
  message: string;
  files: string[];
  author?: string;
}

export interface MigrationConfig {
  target: string;
  includePatterns?: string[];
  excludePatterns?: string[];
  dryRun?: boolean;
  autoFix?: boolean;
  llmModel?: string;
  llmApiKey?: string;
}

export interface AgentResponse {
  agent: 'analyzer' | 'migrator' | 'validator' | 'pr-generator';
  status: 'success' | 'failure' | 'partial';
  data: any;
  message: string;
  nextSteps?: string[];
}
