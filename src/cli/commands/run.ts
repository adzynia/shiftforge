import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import prompts from 'prompts';
import { Analyzer } from '../../core/analyzer';
import { Migrator } from '../../core/migrator';
import { Validator } from '../../core/validator';
import { MigrationConfig } from '../../types';

interface RunOptions {
  path: string;
  target: string;
  dryRun?: boolean;
  autoFix?: boolean;
}

export async function run(options: RunOptions) {
  console.log(chalk.bold('\n🚀 ShiftForge Migration\n'));
  
  const projectPath = path.resolve(options.path);
  
  // Step 1: Analyze
  const analyzeSpinner = ora('Analyzing project...').start();
  const analyzer = new Analyzer(projectPath);
  const analysis = await analyzer.analyze();
  analyzeSpinner.succeed('Analysis complete');
  
  // Step 2: Validate target
  const targetMigration = analysis.migrationTargets.find(t => 
    t.to.toLowerCase().includes(options.target.toLowerCase()) ||
    options.target.toLowerCase().includes(t.to.toLowerCase())
  );
  
  if (!targetMigration) {
    console.log(chalk.red(`\n❌ No migration path found for target: ${options.target}`));
    console.log(chalk.yellow('\nAvailable targets:'));
    analysis.migrationTargets.forEach(t => {
      console.log(`  - ${t.from} → ${t.to} (${t.complexity})`);
    });
    process.exit(1);
  }
  
  // Step 3: Confirm
  console.log(chalk.cyan('\nMigration details:'));
  console.log(`  From: ${targetMigration.from}`);
  console.log(`  To: ${targetMigration.to}`);
  console.log(`  Complexity: ${targetMigration.complexity}`);
  console.log(`  Estimated changes: ${targetMigration.estimatedChanges}`);
  
  if (targetMigration.breakingChanges.length > 0) {
    console.log(chalk.red(`\n⚠️  Breaking changes detected:`));
    targetMigration.breakingChanges.forEach(change => {
      console.log(chalk.red(`  - ${change}`));
    });
  }
  
  if (!options.dryRun) {
    const response = await prompts({
      type: 'confirm',
      name: 'proceed',
      message: 'Proceed with migration?',
      initial: true
    });
    
    if (!response.proceed) {
      console.log(chalk.yellow('\nMigration cancelled'));
      process.exit(0);
    }
  }
  
  // Step 4: Execute migration
  const migrateSpinner = ora('Running migration...').start();
  
  const config: MigrationConfig = {
    target: options.target,
    dryRun: options.dryRun,
    autoFix: options.autoFix
  };
  
  try {
    const migrator = new Migrator(projectPath, config);
    const results = await migrator.migrate(targetMigration);
    
    migrateSpinner.succeed(chalk.green('Migration complete!'));
    
    // Display results
    console.log(chalk.bold('\n📝 Changes Summary:\n'));
    console.log(chalk.cyan('Files modified:'), results.length);
    
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);
    
    console.log(chalk.green(`  ✓ Successful: ${successful.length}`));
    if (failed.length > 0) {
      console.log(chalk.red(`  ✗ Failed: ${failed.length}`));
    }
    
    if (options.dryRun) {
      console.log(chalk.yellow('\n🔍 Dry run - no files were modified'));
    }
    
    // Step 5: Validate if not dry run
    if (!options.dryRun && !options.autoFix) {
      console.log(chalk.cyan('\n💡 Run `shiftforge validate` to check for issues'));
    } else if (!options.dryRun && options.autoFix) {
      const validateSpinner = ora('Running validation...').start();
      const validator = new Validator(projectPath);
      const validation = await validator.validate();
      
      if (validation.success) {
        validateSpinner.succeed(chalk.green('All checks passed!'));
      } else {
        validateSpinner.warn(chalk.yellow('Some checks failed'));
        console.log(chalk.red(`\n  Tests: ${validation.testsFailed}/${validation.testsRun} failed`));
        console.log(chalk.red(`  Lint errors: ${validation.lintErrors}`));
        console.log(chalk.red(`  Type errors: ${validation.typeErrors}`));
      }
    }
    
    console.log(chalk.green('\n✓ Migration complete!'));
    
  } catch (error) {
    migrateSpinner.fail(chalk.red('Migration failed'));
    console.error(error);
    process.exit(1);
  }
}
