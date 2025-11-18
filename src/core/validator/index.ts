import path from 'path';
import fs from 'fs-extra';
import { exec } from 'child_process';
import { promisify } from 'util';
import { ValidationResult, ValidationError } from '../../types';

const execAsync = promisify(exec);

export class Validator {
  constructor(private projectRoot: string) {}

  async validate(): Promise<ValidationResult> {
    const result: ValidationResult = {
      success: true,
      testsRun: 0,
      testsPassed: 0,
      testsFailed: 0,
      lintErrors: 0,
      typeErrors: 0,
      buildSuccess: true,
      errors: [],
      suggestions: []
    };

    // Run tests
    const testResult = await this.runTests();
    Object.assign(result, testResult);

    // Run linter
    const lintResult = await this.runLinter();
    result.lintErrors = lintResult.errorCount;
    result.errors.push(...lintResult.errors);

    // Run type checker
    const typeResult = await this.runTypeChecker();
    result.typeErrors = typeResult.errorCount;
    result.errors.push(...typeResult.errors);

    // Attempt build
    const buildResult = await this.runBuild();
    result.buildSuccess = buildResult.success;
    if (!buildResult.success) {
      result.errors.push(...buildResult.errors);
    }

    // Overall success
    result.success = 
      result.testsFailed === 0 &&
      result.lintErrors === 0 &&
      result.typeErrors === 0 &&
      result.buildSuccess;

    // Generate suggestions
    result.suggestions = this.generateSuggestions(result);

    return result;
  }

  private async runTests(): Promise<Partial<ValidationResult>> {
    const packageJsonPath = path.join(this.projectRoot, 'package.json');
    
    if (!await fs.pathExists(packageJsonPath)) {
      return { testsRun: 0, testsPassed: 0, testsFailed: 0 };
    }

    const packageJson = await fs.readJson(packageJsonPath);
    const testScript = packageJson.scripts?.test;

    if (!testScript || testScript === 'echo "Error: no test specified" && exit 1') {
      return { testsRun: 0, testsPassed: 0, testsFailed: 0 };
    }

    try {
      const { stdout, stderr } = await execAsync('npm test', {
        cwd: this.projectRoot,
        timeout: 60000
      });

      // Parse test output (basic parsing for common test runners)
      const output = stdout + stderr;
      const passMatch = output.match(/(\d+) passing/);
      const failMatch = output.match(/(\d+) failing/);

      const passed = passMatch ? parseInt(passMatch[1]) : 0;
      const failed = failMatch ? parseInt(failMatch[1]) : 0;

      return {
        testsRun: passed + failed,
        testsPassed: passed,
        testsFailed: failed
      };
    } catch (error: any) {
      // Tests failed
      return {
        testsRun: 0,
        testsPassed: 0,
        testsFailed: 1
      };
    }
  }

  private async runLinter(): Promise<{ errorCount: number; errors: ValidationError[] }> {
    const errors: ValidationError[] = [];
    
    try {
      await execAsync('npm run lint', {
        cwd: this.projectRoot,
        timeout: 30000
      });
      return { errorCount: 0, errors };
    } catch (error: any) {
      const output = error.stdout || error.stderr || '';
      
      // Parse ESLint output
      const errorLines = output.split('\n').filter((line: string) => line.includes('error'));
      
      errorLines.forEach((line: string) => {
        errors.push({
          type: 'lint',
          message: line.trim(),
          severity: 'error'
        });
      });

      return { errorCount: errorLines.length, errors };
    }
  }

  private async runTypeChecker(): Promise<{ errorCount: number; errors: ValidationError[] }> {
    const tsconfigPath = path.join(this.projectRoot, 'tsconfig.json');
    
    if (!await fs.pathExists(tsconfigPath)) {
      return { errorCount: 0, errors: [] };
    }

    const errors: ValidationError[] = [];
    
    try {
      await execAsync('npm run typecheck || tsc --noEmit', {
        cwd: this.projectRoot,
        timeout: 30000
      });
      return { errorCount: 0, errors };
    } catch (error: any) {
      const output = error.stdout || error.stderr || '';
      
      // Parse TypeScript errors
      const errorLines = output.split('\n').filter((line: string) => 
        line.includes('error TS')
      );
      
      errorLines.forEach((line: string) => {
        const match = line.match(/(.+?)\((\d+),\d+\): error (.+)/);
        if (match) {
          errors.push({
            type: 'type',
            file: match[1],
            line: parseInt(match[2]),
            message: match[3],
            severity: 'error'
          });
        } else {
          errors.push({
            type: 'type',
            message: line.trim(),
            severity: 'error'
          });
        }
      });

      return { errorCount: errorLines.length, errors };
    }
  }

  private async runBuild(): Promise<{ success: boolean; errors: ValidationError[] }> {
    const packageJsonPath = path.join(this.projectRoot, 'package.json');
    
    if (!await fs.pathExists(packageJsonPath)) {
      return { success: true, errors: [] };
    }

    const packageJson = await fs.readJson(packageJsonPath);
    const buildScript = packageJson.scripts?.build;

    if (!buildScript) {
      return { success: true, errors: [] };
    }

    try {
      await execAsync('npm run build', {
        cwd: this.projectRoot,
        timeout: 120000
      });
      return { success: true, errors: [] };
    } catch (error: any) {
      return {
        success: false,
        errors: [{
          type: 'build',
          message: 'Build failed',
          severity: 'error'
        }]
      };
    }
  }

  private generateSuggestions(result: ValidationResult): string[] {
    const suggestions: string[] = [];

    if (result.testsFailed > 0) {
      suggestions.push('Review and fix failing tests');
      suggestions.push('Consider updating test assertions for migration changes');
    }

    if (result.lintErrors > 0) {
      suggestions.push('Run `npm run lint -- --fix` to auto-fix lint issues');
    }

    if (result.typeErrors > 0) {
      suggestions.push('Update type definitions to match new framework versions');
      suggestions.push('Install latest @types packages');
    }

    if (!result.buildSuccess) {
      suggestions.push('Check build configuration and dependencies');
    }

    return suggestions;
  }
}
