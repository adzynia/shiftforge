#!/usr/bin/env node

// Load environment variables from .env file
import dotenv from 'dotenv';
dotenv.config();

import { Command } from 'commander';
import { scan } from './commands/scan';
import { run } from './commands/run';
import { validate } from './commands/validate';
import { pr } from './commands/pr';
import { wizard } from './commands/wizard';
import { aiScan } from './commands/ai-scan';

const program = new Command();

program
  .name('shiftforge')
  .description('Autonomous Code Migration Assistant')
  .version('0.1.0');

program
  .command('scan')
  .description('Analyze codebase and detect migration opportunities')
  .option('-p, --path <path>', 'Project path', process.cwd())
  .option('-o, --output <file>', 'Output analysis to JSON file')
  .action(scan);

program
  .command('run')
  .description('Execute a migration')
  .option('-p, --path <path>', 'Project path', process.cwd())
  .requiredOption('-t, --target <target>', 'Migration target (e.g., node20, react19)')
  .option('--dry-run', 'Preview changes without applying')
  .option('--auto-fix', 'Automatically fix validation issues')
  .action(run);

program
  .command('validate')
  .description('Run tests, lints, and type checks')
  .option('-p, --path <path>', 'Project path', process.cwd())
  .option('--fix', 'Attempt to fix issues automatically')
  .action(validate);

program
  .command('pr')
  .description('Generate a pull request from migration changes')
  .option('-p, --path <path>', 'Project path', process.cwd())
  .option('-t, --title <title>', 'PR title')
  .option('-b, --base <branch>', 'Base branch', 'main')
  .option('--push', 'Push to remote')
  .action(pr);

program
  .command('wizard')
  .description('Interactive wizard for guided migration setup')
  .action(wizard);

program
  .command('ai-scan')
  .description('AI-powered code analysis with Claude (requires ANTHROPIC_API_KEY)')
  .option('-p, --path <path>', 'Project path', process.cwd())
  .option('-o, --output <file>', 'Output analysis to JSON file')
  .action(aiScan);

program.parse();
