import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { PRGenerator } from '../../core/pr-generator';

interface PROptions {
  path: string;
  title?: string;
  base: string;
  push?: boolean;
}

export async function pr(options: PROptions) {
  const spinner = ora('Generating pull request...').start();
  
  try {
    const projectPath = path.resolve(options.path);
    const generator = new PRGenerator(projectPath);
    
    const prData = await generator.generate({
      title: options.title,
      baseBranch: options.base,
      push: options.push
    });
    
    spinner.succeed(chalk.green('Pull request prepared!'));
    
    console.log(chalk.bold('\n📦 Pull Request Details\n'));
    console.log(chalk.cyan('Title:'), prData.title);
    console.log(chalk.cyan('Branch:'), prData.branch);
    console.log(chalk.cyan('Base:'), prData.baseBranch);
    console.log(chalk.cyan('Files:'), prData.files.length);
    console.log(chalk.cyan('Commits:'), prData.commits.length);
    
    console.log(chalk.bold('\n📝 Description:\n'));
    console.log(prData.body);
    
    if (options.push) {
      console.log(chalk.green('\n✓ Branch pushed to remote'));
      console.log(chalk.cyan('\n💡 Next: Create PR on GitHub/GitLab'));
    } else {
      console.log(chalk.yellow('\n💡 Run with --push to push to remote'));
    }
    
  } catch (error) {
    spinner.fail(chalk.red('PR generation failed'));
    console.error(error);
    process.exit(1);
  }
}
