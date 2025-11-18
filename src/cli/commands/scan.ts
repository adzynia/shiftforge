import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import ora from 'ora';
import { Analyzer } from '../../core/analyzer';
import { AnalysisResult } from '../../types';

interface ScanOptions {
  path: string;
  output?: string;
}

export async function scan(options: ScanOptions) {
  const spinner = ora('Analyzing codebase...').start();
  
  try {
    const projectPath = path.resolve(options.path);
    
    // Verify project exists
    if (!await fs.pathExists(projectPath)) {
      spinner.fail(chalk.red(`Project path does not exist: ${projectPath}`));
      process.exit(1);
    }

    // Run analysis
    const analyzer = new Analyzer(projectPath);
    const result: AnalysisResult = await analyzer.analyze();
    
    spinner.succeed(chalk.green('Analysis complete!'));
    
    // Display results
    displayAnalysis(result);
    
    // Save to file if requested
    if (options.output) {
      await fs.writeJson(options.output, result, { spaces: 2 });
      console.log(chalk.blue(`\n✓ Analysis saved to ${options.output}`));
    }
    
  } catch (error) {
    spinner.fail(chalk.red('Analysis failed'));
    console.error(error);
    process.exit(1);
  }
}

function displayAnalysis(result: AnalysisResult) {
  console.log(chalk.bold('\n📊 Analysis Results\n'));
  
  console.log(chalk.cyan('Project:'), result.projectRoot);
  console.log(chalk.cyan('Language:'), result.language);
  if (result.packageManager) {
    console.log(chalk.cyan('Package Manager:'), result.packageManager);
  }
  
  if (result.frameworkVersion) {
    console.log(chalk.cyan('\nFramework:'), result.frameworkVersion.name);
    console.log(chalk.cyan('Current Version:'), result.frameworkVersion.current);
    if (result.frameworkVersion.recommended) {
      console.log(chalk.cyan('Recommended:'), result.frameworkVersion.recommended);
    }
    if (result.frameworkVersion.eol) {
      console.log(chalk.red('⚠️  EOL: This version is end-of-life'));
    }
  }
  
  if (result.migrationTargets.length > 0) {
    console.log(chalk.bold('\n🎯 Migration Opportunities:\n'));
    result.migrationTargets.forEach((target, idx) => {
      console.log(chalk.yellow(`${idx + 1}. ${target.from} → ${target.to}`));
      console.log(`   Type: ${target.type}`);
      console.log(`   Complexity: ${target.complexity}`);
      console.log(`   Estimated changes: ${target.estimatedChanges}`);
      if (target.breakingChanges.length > 0) {
        console.log(chalk.red(`   Breaking changes: ${target.breakingChanges.length}`));
      }
      console.log();
    });
  } else {
    console.log(chalk.green('\n✓ No migrations detected'));
  }
  
  console.log(chalk.cyan('\nFiles analyzed:'), result.files.length);
  console.log(chalk.cyan('Dependencies:'), result.dependencies.length);
}
