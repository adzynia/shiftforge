import path from 'path';
import fs from 'fs-extra';
import { glob } from 'glob';
import semver from 'semver';
import { AnalysisResult, DependencyInfo, FrameworkVersion, MigrationTarget, FileAnalysis } from '../../types';

export class Analyzer {
  constructor(private projectRoot: string) {}

  async analyze(): Promise<AnalysisResult> {
    const language = await this.detectLanguage();
    const packageManager = await this.detectPackageManager();
    const dependencies = await this.analyzeDependencies();
    const frameworkVersion = await this.detectFrameworkVersion();
    const files = await this.analyzeFiles();
    const migrationTargets = await this.identifyMigrationTargets(dependencies, frameworkVersion);

    return {
      projectRoot: this.projectRoot,
      language,
      packageManager,
      dependencies,
      frameworkVersion,
      migrationTargets,
      files
    };
  }

  private async detectLanguage(): Promise<'javascript' | 'typescript' | 'java' | 'python' | 'go'> {
    // Check for TypeScript
    if (await fs.pathExists(path.join(this.projectRoot, 'tsconfig.json'))) {
      return 'typescript';
    }
    
    // Check for JavaScript
    if (await fs.pathExists(path.join(this.projectRoot, 'package.json'))) {
      return 'javascript';
    }
    
    // Check for Java
    if (await fs.pathExists(path.join(this.projectRoot, 'pom.xml')) ||
        await fs.pathExists(path.join(this.projectRoot, 'build.gradle'))) {
      return 'java';
    }
    
    // Check for Python
    if (await fs.pathExists(path.join(this.projectRoot, 'requirements.txt')) ||
        await fs.pathExists(path.join(this.projectRoot, 'setup.py')) ||
        await fs.pathExists(path.join(this.projectRoot, 'pyproject.toml'))) {
      return 'python';
    }
    
    // Check for Go
    if (await fs.pathExists(path.join(this.projectRoot, 'go.mod'))) {
      return 'go';
    }
    
    // Default to JavaScript
    return 'javascript';
  }

  private async detectPackageManager(): Promise<'npm' | 'yarn' | 'pnpm' | 'maven' | 'gradle' | 'pip' | undefined> {
    if (await fs.pathExists(path.join(this.projectRoot, 'pnpm-lock.yaml'))) {
      return 'pnpm';
    }
    if (await fs.pathExists(path.join(this.projectRoot, 'yarn.lock'))) {
      return 'yarn';
    }
    if (await fs.pathExists(path.join(this.projectRoot, 'package-lock.json'))) {
      return 'npm';
    }
    if (await fs.pathExists(path.join(this.projectRoot, 'pom.xml'))) {
      return 'maven';
    }
    if (await fs.pathExists(path.join(this.projectRoot, 'build.gradle'))) {
      return 'gradle';
    }
    if (await fs.pathExists(path.join(this.projectRoot, 'requirements.txt'))) {
      return 'pip';
    }
    return undefined;
  }

  private async analyzeDependencies(): Promise<DependencyInfo[]> {
    const packageJsonPath = path.join(this.projectRoot, 'package.json');
    
    if (!await fs.pathExists(packageJsonPath)) {
      return [];
    }

    const packageJson = await fs.readJson(packageJsonPath);
    const dependencies: DependencyInfo[] = [];

    // Runtime dependencies
    if (packageJson.dependencies) {
      for (const [name, version] of Object.entries(packageJson.dependencies)) {
        dependencies.push({
          name,
          currentVersion: version as string,
          type: 'runtime',
          location: 'package.json'
        });
      }
    }

    // Dev dependencies
    if (packageJson.devDependencies) {
      for (const [name, version] of Object.entries(packageJson.devDependencies)) {
        dependencies.push({
          name,
          currentVersion: version as string,
          type: 'dev',
          location: 'package.json'
        });
      }
    }

    return dependencies;
  }

  private async detectFrameworkVersion(): Promise<FrameworkVersion | undefined> {
    const packageJsonPath = path.join(this.projectRoot, 'package.json');
    
    if (!await fs.pathExists(packageJsonPath)) {
      return undefined;
    }

    const packageJson = await fs.readJson(packageJsonPath);
    
    // Check for Node version
    if (packageJson.engines?.node) {
      const nodeVersion = packageJson.engines.node.replace(/[^0-9.]/g, '');
      const majorVersion = semver.major(semver.coerce(nodeVersion) || '0.0.0');
      
      return {
        name: 'node',
        current: nodeVersion,
        recommended: majorVersion < 20 ? '20' : undefined,
        eol: majorVersion < 18
      };
    }
    
    // Check for React
    if (packageJson.dependencies?.react) {
      const reactVersion = packageJson.dependencies.react.replace(/[^0-9.]/g, '');
      const majorVersion = semver.major(semver.coerce(reactVersion) || '0.0.0');
      
      return {
        name: 'react',
        current: reactVersion,
        recommended: majorVersion < 19 ? '19' : undefined,
        eol: majorVersion < 17
      };
    }
    
    // Check for Express
    if (packageJson.dependencies?.express) {
      const expressVersion = packageJson.dependencies.express.replace(/[^0-9.]/g, '');
      
      return {
        name: 'express',
        current: expressVersion,
        recommended: undefined,
        eol: false
      };
    }

    return undefined;
  }

  private async analyzeFiles(): Promise<FileAnalysis[]> {
    const patterns = ['**/*.js', '**/*.ts', '**/*.jsx', '**/*.tsx'];
    const ignorePatterns = ['**/node_modules/**', '**/dist/**', '**/build/**'];
    
    const files = await glob(patterns, {
      cwd: this.projectRoot,
      ignore: ignorePatterns
    });

    const analyses: FileAnalysis[] = [];

    for (const file of files.slice(0, 100)) { // Limit to 100 files for performance
      const filePath = path.join(this.projectRoot, file);
      const content = await fs.readFile(filePath, 'utf-8');
      
      analyses.push({
        path: file,
        language: path.extname(file).substring(1),
        imports: this.extractImports(content),
        exports: this.extractExports(content),
        hasTests: file.includes('.test.') || file.includes('.spec.')
      });
    }

    return analyses;
  }

  private extractImports(content: string): string[] {
    const importRegex = /import\s+.*?\s+from\s+['"]([^'"]+)['"]/g;
    const requireRegex = /require\(['"]([^'"]+)['"]\)/g;
    
    const imports: string[] = [];
    let match;

    while ((match = importRegex.exec(content)) !== null) {
      imports.push(match[1]);
    }

    while ((match = requireRegex.exec(content)) !== null) {
      imports.push(match[1]);
    }

    return [...new Set(imports)];
  }

  private extractExports(content: string): string[] {
    const exportRegex = /export\s+(const|function|class|let|var)\s+(\w+)/g;
    const exports: string[] = [];
    let match;

    while ((match = exportRegex.exec(content)) !== null) {
      exports.push(match[2]);
    }

    return exports;
  }

  private async identifyMigrationTargets(
    dependencies: DependencyInfo[],
    frameworkVersion?: FrameworkVersion
  ): Promise<MigrationTarget[]> {
    const targets: MigrationTarget[] = [];

    // Node version migration
    if (frameworkVersion?.name === 'node') {
      const currentMajor = semver.major(semver.coerce(frameworkVersion.current) || '0.0.0');
      
      if (currentMajor < 20) {
        targets.push({
          type: 'runtime',
          from: `Node ${currentMajor}`,
          to: 'Node 20',
          complexity: currentMajor < 16 ? 'high' : 'medium',
          estimatedChanges: 15,
          breakingChanges: [
            'OpenSSL 3.0 changes',
            'V8 engine updates',
            'Deprecated API removals'
          ]
        });
      }
    }

    // React migration
    if (frameworkVersion?.name === 'react') {
      const currentMajor = semver.major(semver.coerce(frameworkVersion.current) || '0.0.0');
      
      if (currentMajor < 19) {
        targets.push({
          type: 'framework',
          from: `React ${currentMajor}`,
          to: 'React 19',
          complexity: currentMajor < 17 ? 'high' : 'medium',
          estimatedChanges: 25,
          breakingChanges: [
            'Server Components changes',
            'New JSX Transform',
            'Concurrent rendering updates'
          ]
        });
      }
    }

    // Express to Fastify
    const expressDep = dependencies.find(d => d.name === 'express');
    if (expressDep) {
      targets.push({
        type: 'framework',
        from: 'Express',
        to: 'Fastify',
        complexity: 'high',
        estimatedChanges: 40,
        breakingChanges: [
          'Middleware API changes',
          'Request/Response object differences',
          'Plugin system introduction'
        ]
      });
    }

    return targets;
  }
}
