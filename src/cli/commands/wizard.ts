import prompts from 'prompts';
import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import { Analyzer } from '../../core/analyzer';
import { Migrator } from '../../core/migrator';
import { Validator } from '../../core/validator';
import { PRGenerator } from '../../core/pr-generator';

/**
 * Interactive wizard for guided migration setup
 * Walks users through the entire migration process step-by-step
 */
export async function wizard() {
  console.log(chalk.bold.cyan('\n🔮 Welcome to ShiftForge Migration Wizard!\n'));
  console.log('I\'ll help you migrate your codebase step by step.\n');

  // Step 1: Project path
  const { projectPath } = await prompts({
    type: 'text',
    name: 'projectPath',
    message: 'What is the path to your project?',
    initial: process.cwd(),
    validate: (value: string) => value.length > 0 || 'Please provide a project path'
  });

  if (!projectPath) {
    console.log(chalk.yellow('\n👋 Migration cancelled.'));
    return;
  }

  // Step 2: Analyze project
  const analyzeSpinner = ora('Analyzing your project...').start();
  
  try {
    const analyzer = new Analyzer(path.resolve(projectPath));
    const analysis = await analyzer.analyze();
    
    analyzeSpinner.succeed(chalk.green('Project analyzed successfully!'));

    // Display project info
    console.log(chalk.bold('\n📊 Project Information:\n'));
    console.log(`  Language: ${chalk.cyan(analysis.language)}`);
    console.log(`  Dependencies: ${chalk.cyan(analysis.dependencies.length)}`);
    console.log(`  Files: ${chalk.cyan(analysis.files.length)}`);
    
    if (analysis.frameworkVersion) {
      console.log(`\n  Framework: ${chalk.cyan(analysis.frameworkVersion.name)} ${analysis.frameworkVersion.current}`);
      if (analysis.frameworkVersion.eol) {
        console.log(chalk.red('  ⚠️  This version is end-of-life!'));
      }
    }

    // Check for migration opportunities
    if (analysis.migrationTargets.length === 0) {
      console.log(chalk.green('\n✨ No migrations detected! Your project looks up-to-date.'));
      return;
    }

    // Step 3: Select migration target
    console.log(chalk.bold('\n🎯 Available Migrations:\n'));
    
    const migrationChoices = analysis.migrationTargets.map((target, index) => ({
      title: `${target.from} → ${target.to}`,
      description: `${target.type} migration (${target.complexity} complexity, ~${target.estimatedChanges} changes)`,
      value: index
    }));

    const { migrationIndex } = await prompts({
      type: 'select',
      name: 'migrationIndex',
      message: 'Which migration would you like to perform?',
      choices: migrationChoices
    });

    if (migrationIndex === undefined) {
      console.log(chalk.yellow('\n👋 Migration cancelled.'));
      return;
    }

    const selectedTarget = analysis.migrationTargets[migrationIndex];

    // Display migration details
    console.log(chalk.bold('\n📋 Migration Details:\n'));
    console.log(`  From: ${chalk.red(selectedTarget.from)}`);
    console.log(`  To: ${chalk.green(selectedTarget.to)}`);
    console.log(`  Type: ${chalk.cyan(selectedTarget.type)}`);
    console.log(`  Complexity: ${chalk.yellow(selectedTarget.complexity)}`);
    console.log(`  Estimated changes: ${chalk.cyan(selectedTarget.estimatedChanges)}`);
    
    if (selectedTarget.breakingChanges.length > 0) {
      console.log(chalk.bold('\n  Breaking Changes:'));
      selectedTarget.breakingChanges.forEach(change => {
        console.log(chalk.red(`    • ${change}`));
      });
    }

    // Step 4: Configuration options
    console.log(chalk.bold('\n⚙️  Configuration:\n'));

    const { dryRun, autoFix, createPR } = await prompts([
      {
        type: 'confirm',
        name: 'dryRun',
        message: 'Run in dry-run mode (preview changes without applying)?',
        initial: true
      },
      {
        type: 'confirm',
        name: 'autoFix',
        message: 'Automatically fix validation issues after migration?',
        initial: false
      },
      {
        type: 'confirm',
        name: 'createPR',
        message: 'Create a pull request after migration?',
        initial: false
      }
    ]);

    // Step 5: Confirm execution
    const { proceed } = await prompts({
      type: 'confirm',
      name: 'proceed',
      message: dryRun 
        ? 'Preview the migration?' 
        : chalk.yellow('⚠️  This will modify your code. Proceed with migration?'),
      initial: true
    });

    if (!proceed) {
      console.log(chalk.yellow('\n👋 Migration cancelled.'));
      return;
    }

    // Step 6: Execute migration
    const migrateSpinner = ora('Running migration...').start();

    const config = {
      target: selectedTarget.to,
      dryRun,
      autoFix
    };

    const migrator = new Migrator(path.resolve(projectPath), config);
    const results = await migrator.migrate(selectedTarget);

    migrateSpinner.succeed(chalk.green('Migration complete!'));

    // Display results
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(chalk.bold('\n✨ Migration Results:\n'));
    console.log(`  ${chalk.green('✓')} Successful: ${successful.length}`);
    if (failed.length > 0) {
      console.log(`  ${chalk.red('✗')} Failed: ${failed.length}`);
    }

    if (dryRun) {
      console.log(chalk.cyan('\n  🔍 Dry run complete - no files were modified'));
      
      // Ask if they want to see a preview
      const { showPreview } = await prompts({
        type: 'confirm',
        name: 'showPreview',
        message: 'Would you like to see the changes?',
        initial: true
      });

      if (showPreview && results.length > 0) {
        console.log(chalk.bold('\n📝 Preview of changes:\n'));
        results.slice(0, 3).forEach(result => {
          console.log(chalk.cyan(`\n  File: ${result.filePath}`));
          console.log(chalk.gray(`  Changes: ${result.changes.length}`));
          result.changes.slice(0, 2).forEach(change => {
            console.log(chalk.yellow(`    • ${change.description}`));
          });
        });
        
        if (results.length > 3) {
          console.log(chalk.gray(`\n  ... and ${results.length - 3} more files`));
        }
      }

      // Ask if they want to run for real
      const { runForReal } = await prompts({
        type: 'confirm',
        name: 'runForReal',
        message: 'Run the migration for real (will modify files)?',
        initial: false
      });

      if (runForReal) {
        // Recursively call wizard or run migration again
        console.log(chalk.cyan('\n  Re-run with: shiftforge run --target ' + selectedTarget.to));
      }

      return;
    }

    // Step 7: Validation (if not dry run)
    if (autoFix) {
      const validateSpinner = ora('Running validation...').start();
      
      const validator = new Validator(path.resolve(projectPath));
      const validation = await validator.validate();

      if (validation.success) {
        validateSpinner.succeed(chalk.green('All validation checks passed!'));
      } else {
        validateSpinner.warn(chalk.yellow('Some validation checks failed'));
        
        console.log(chalk.bold('\n⚠️  Validation Issues:\n'));
        console.log(`  Tests: ${validation.testsFailed}/${validation.testsRun} failed`);
        console.log(`  Lint errors: ${validation.lintErrors}`);
        console.log(`  Type errors: ${validation.typeErrors}`);
        
        if (validation.suggestions.length > 0) {
          console.log(chalk.bold('\n💡 Suggestions:\n'));
          validation.suggestions.slice(0, 3).forEach(suggestion => {
            console.log(chalk.yellow(`  • ${suggestion}`));
          });
        }
      }
    }

    // Step 8: Create PR (if requested)
    if (createPR && !dryRun) {
      const { prTitle, pushToRemote } = await prompts([
        {
          type: 'text',
          name: 'prTitle',
          message: 'Pull request title:',
          initial: `Migrate to ${selectedTarget.to}`
        },
        {
          type: 'confirm',
          name: 'pushToRemote',
          message: 'Push branch to remote?',
          initial: true
        }
      ]);

      const prSpinner = ora('Creating pull request...').start();

      try {
        const prGenerator = new PRGenerator(path.resolve(projectPath));
        const prData = await prGenerator.generate({
          title: prTitle,
          baseBranch: 'main',
          push: pushToRemote
        });

        prSpinner.succeed(chalk.green('Pull request prepared!'));

        console.log(chalk.bold('\n📦 Pull Request:\n'));
        console.log(`  Title: ${chalk.cyan(prData.title)}`);
        console.log(`  Branch: ${chalk.cyan(prData.branch)}`);
        console.log(`  Files: ${chalk.cyan(prData.files.length)}`);

        if (pushToRemote) {
          console.log(chalk.green('\n  ✓ Branch pushed to remote'));
          console.log(chalk.cyan('  💡 Create PR on GitHub/GitLab'));
        }
      } catch (error: any) {
        prSpinner.fail(chalk.red('PR generation failed'));
        console.error(chalk.red(`  Error: ${error.message}`));
      }
    }

    // Final summary
    console.log(chalk.bold.green('\n✨ Migration wizard complete!\n'));
    
    if (!dryRun) {
      console.log(chalk.cyan('Next steps:'));
      console.log('  1. Review the changes');
      console.log('  2. Run tests: npm test');
      console.log('  3. Verify your application works');
      if (!createPR) {
        console.log('  4. Create a PR: shiftforge pr');
      }
    }

    console.log(chalk.gray('\n  Thank you for using ShiftForge! 🚀\n'));

  } catch (error: any) {
    analyzeSpinner.fail(chalk.red('An error occurred'));
    console.error(chalk.red(`\nError: ${error.message}`));
    process.exit(1);
  }
}
