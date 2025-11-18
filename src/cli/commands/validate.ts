import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { Validator } from '../../core/validator';

interface ValidateOptions {
  path: string;
  fix?: boolean;
}

export async function validate(options: ValidateOptions) {
  const spinner = ora('Running validation...').start();
  
  try {
    const projectPath = path.resolve(options.path);
    const validator = new Validator(projectPath);
    const result = await validator.validate();
    
    if (result.success) {
      spinner.succeed(chalk.green('All checks passed! ✨'));
    } else {
      spinner.warn(chalk.yellow('Validation completed with issues'));
    }
    
    // Display detailed results
    console.log(chalk.bold('\n📋 Validation Results\n'));
    
    // Tests
    if (result.testsRun > 0) {
      console.log(chalk.cyan('Tests:'));
      console.log(`  Passed: ${chalk.green(result.testsPassed)}/${result.testsRun}`);
      if (result.testsFailed > 0) {
        console.log(`  Failed: ${chalk.red(result.testsFailed)}`);
      }
    }
    
    // Linting
    if (result.lintErrors > 0) {
      console.log(chalk.cyan('\nLint:'));
      console.log(`  Errors: ${chalk.red(result.lintErrors)}`);
    } else {
      console.log(chalk.cyan('\nLint:'), chalk.green('✓ No issues'));
    }
    
    // Type checking
    if (result.typeErrors > 0) {
      console.log(chalk.cyan('\nType Check:'));
      console.log(`  Errors: ${chalk.red(result.typeErrors)}`);
    } else {
      console.log(chalk.cyan('\nType Check:'), chalk.green('✓ No issues'));
    }
    
    // Build
    console.log(chalk.cyan('\nBuild:'), result.buildSuccess ? chalk.green('✓ Success') : chalk.red('✗ Failed'));
    
    // Errors
    if (result.errors.length > 0) {
      console.log(chalk.bold('\n🔴 Errors:\n'));
      result.errors.slice(0, 10).forEach((err, idx) => {
        console.log(chalk.red(`${idx + 1}. [${err.type}] ${err.message}`));
        if (err.file) {
          console.log(chalk.gray(`   ${err.file}${err.line ? `:${err.line}` : ''}`));
        }
      });
      
      if (result.errors.length > 10) {
        console.log(chalk.gray(`\n... and ${result.errors.length - 10} more`));
      }
    }
    
    // Suggestions
    if (result.suggestions.length > 0) {
      console.log(chalk.bold('\n💡 Suggestions:\n'));
      result.suggestions.forEach((suggestion, idx) => {
        console.log(chalk.yellow(`${idx + 1}. ${suggestion}`));
      });
    }
    
    if (!result.success && options.fix) {
      console.log(chalk.cyan('\n🔧 Attempting auto-fix...'));
      // TODO: Implement auto-fix logic
      console.log(chalk.yellow('Auto-fix not yet implemented'));
    }
    
    process.exit(result.success ? 0 : 1);
    
  } catch (error) {
    spinner.fail(chalk.red('Validation failed'));
    console.error(error);
    process.exit(1);
  }
}
