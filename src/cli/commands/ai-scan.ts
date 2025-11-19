import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import ora from 'ora';
import { Analyzer } from '../../core/analyzer';
import { AgentOrchestrator } from '../../agents';

interface AIScanOptions {
  path: string;
  output?: string;
}

/**
 * AI-powered code analysis using Claude
 * Provides deep insights beyond basic static analysis
 */
export async function aiScan(options: AIScanOptions) {
  console.log(chalk.bold.cyan('\n🤖 AI-Powered Analysis with Claude\n'));

  const spinner = ora('Analyzing codebase...').start();
  
  try {
    const projectPath = path.resolve(options.path);
    
    // Verify project exists
    if (!await fs.pathExists(projectPath)) {
      spinner.fail(chalk.red(`Project path does not exist: ${projectPath}`));
      process.exit(1);
    }

    // Step 1: Run basic analysis
    const analyzer = new Analyzer(projectPath);
    const basicAnalysis = await analyzer.analyze();
    
    spinner.text = 'Running AI analysis with Claude...';

    // Step 2: Get code samples for AI analysis
    const codeContext = await getCodeContext(projectPath, basicAnalysis.files.slice(0, 5));

    // Step 3: Use AI to analyze
    let aiOrchestrator: AgentOrchestrator;
    try {
      aiOrchestrator = new AgentOrchestrator();
    } catch (error: any) {
      spinner.fail(chalk.red('AI analysis failed'));
      console.error(chalk.yellow('\n⚠️  ' + error.message));
      console.log(chalk.cyan('\nTo use AI features:'));
      console.log('1. Get API key from https://console.anthropic.com');
      console.log('2. Set environment variable: export ANTHROPIC_API_KEY=your_key');
      console.log('3. Or create .env file with ANTHROPIC_API_KEY=your_key\n');
      process.exit(1);
    }

    const aiResponse = await aiOrchestrator.analyzeWithAI(codeContext, basicAnalysis);
    
    spinner.succeed(chalk.green('AI Analysis complete! 🎉'));

    // Display basic analysis
    console.log(chalk.bold('\n📊 Project Overview\n'));
    console.log(chalk.cyan('Language:'), basicAnalysis.language);
    console.log(chalk.cyan('Dependencies:'), basicAnalysis.dependencies.length);
    console.log(chalk.cyan('Files analyzed:'), basicAnalysis.files.length);
    
    if (basicAnalysis.frameworkVersion) {
      console.log(chalk.cyan('\nFramework:'), basicAnalysis.frameworkVersion.name);
      console.log(chalk.cyan('Version:'), basicAnalysis.frameworkVersion.current);
      if (basicAnalysis.frameworkVersion.eol) {
        console.log(chalk.red('⚠️  This version is end-of-life!'));
      }
    }

    // Display AI insights
    if (aiResponse.status === 'success' && aiResponse.data) {
      const aiData = aiResponse.data;

      // Issues found
      if (aiData.issues && aiData.issues.length > 0) {
        console.log(chalk.bold('\n🔍 AI-Detected Issues:\n'));
        aiData.issues.forEach((issue: any, index: number) => {
          // Handle string or object issues
          if (typeof issue === 'string') {
            console.log(`${index + 1}. ${issue}`);
          } else if (typeof issue === 'object' && issue !== null) {
            const severityColor = issue.severity === 'high' ? chalk.red :
                                  issue.severity === 'medium' ? chalk.yellow :
                                  chalk.gray;
            const severity = issue.severity ? severityColor(issue.severity.toUpperCase()) : 'ISSUE';
            const type = issue.type || 'general';
            console.log(`${index + 1}. ${severity} - ${type}`);
            
            const description = issue.description || issue.message || JSON.stringify(issue);
            console.log(`   ${description}`);
            
            if (issue.location) {
              console.log(chalk.gray(`   Location: ${issue.location}`));
            }
            if (issue.fix || issue.solution) {
              console.log(chalk.green(`   Solution: ${issue.fix || issue.solution}`));
            }
          }
          console.log();
        });
      }

      // Migration opportunities
      if (aiData.migrations && aiData.migrations.length > 0) {
        console.log(chalk.bold('🎯 AI-Suggested Migrations:\n'));
        aiData.migrations.forEach((migration: any, index: number) => {
          // Handle string or object migrations
          if (typeof migration === 'string') {
            console.log(chalk.yellow(`${index + 1}. ${migration}`));
          } else if (typeof migration === 'object' && migration !== null) {
            const from = migration.from || 'current';
            const to = migration.to || 'target';
            console.log(chalk.yellow(`${index + 1}. ${from} → ${to}`));
            
            if (migration.reason || migration.description) {
              console.log(`   Reason: ${migration.reason || migration.description}`);
            }
            if (migration.effort) {
              console.log(`   Effort: ${chalk.cyan(migration.effort)}`);
            }
            if (migration.priority) {
              console.log(`   Priority: ${chalk.cyan(migration.priority)}`);
            }
            
            // Benefits
            if (migration.benefits && Array.isArray(migration.benefits) && migration.benefits.length > 0) {
              console.log(chalk.green('   Benefits:'));
              migration.benefits.forEach((benefit: any) => {
                const benefitText = typeof benefit === 'string' ? benefit : benefit.description || JSON.stringify(benefit);
                console.log(chalk.green(`     • ${benefitText}`));
              });
            }
            
            // Show any additional fields
            if (migration.impact) {
              console.log(chalk.gray(`   Impact: ${migration.impact}`));
            }
          }
          console.log();
        });
      }

      // Recommendations
      if (aiData.recommendations && aiData.recommendations.length > 0) {
        console.log(chalk.bold('💡 AI Recommendations:\n'));
        aiData.recommendations.forEach((rec: any, index: number) => {
          // Handle both string and object recommendations
          if (typeof rec === 'string') {
            console.log(chalk.cyan(`${index + 1}. ${rec}`));
          } else if (typeof rec === 'object' && rec !== null) {
            // Display the main recommendation text
            const mainText = rec.action || rec.title || rec.recommendation || rec.description || 'Recommendation';
            console.log(chalk.cyan(`${index + 1}. ${mainText}`));
            
            // Show priority if available
            if (rec.priority) {
              const priorityColor = rec.priority === 'critical' ? chalk.red :
                                    rec.priority === 'high' ? chalk.yellow :
                                    chalk.gray;
              console.log(`   Priority: ${priorityColor(rec.priority)}`);
            }
            
            // Show category if available
            if (rec.category) {
              console.log(chalk.gray(`   Category: ${rec.category}`));
            }
            
            // Show implementation details if available
            if (rec.implementation) {
              console.log(chalk.green(`   Implementation: ${rec.implementation}`));
            }
            
            // Show description/details if available
            if (rec.description && rec.description !== mainText) {
              console.log(chalk.gray(`   ${rec.description}`));
            }
            if (rec.details) {
              console.log(chalk.gray(`   Details: ${rec.details}`));
            }
            
            // Show reason if available
            if (rec.reason) {
              console.log(chalk.gray(`   Reason: ${rec.reason}`));
            }
          }
        });
        console.log();
      }

      // Risks
      if (aiData.risks && aiData.risks.length > 0) {
        console.log(chalk.bold('⚠️  Potential Risks:\n'));
        aiData.risks.forEach((risk: any, index: number) => {
          // Handle string or object risks
          if (typeof risk === 'string') {
            console.log(chalk.red(`${index + 1}. ${risk}`));
          } else if (typeof risk === 'object' && risk !== null) {
            const riskText = risk.description || risk.risk || risk.message || JSON.stringify(risk);
            console.log(chalk.red(`${index + 1}. ${riskText}`));
            if (risk.severity) {
              console.log(chalk.gray(`   Severity: ${risk.severity}`));
            }
            if (risk.mitigation) {
              console.log(chalk.yellow(`   Mitigation: ${risk.mitigation}`));
            }
          }
        });
        console.log();
      }

      // Next steps
      if (aiResponse.nextSteps && aiResponse.nextSteps.length > 0) {
        console.log(chalk.bold('📋 Next Steps:\n'));
        aiResponse.nextSteps.forEach((step: any, index: number) => {
          // Handle string or object steps
          if (typeof step === 'string') {
            console.log(chalk.green(`${index + 1}. ${step}`));
          } else if (typeof step === 'object' && step !== null) {
            const stepText = step.action || step.step || step.description || JSON.stringify(step);
            console.log(chalk.green(`${index + 1}. ${stepText}`));
            if (step.priority) {
              console.log(chalk.gray(`   Priority: ${step.priority}`));
            }
          }
        });
        console.log();
      }

      // Save to file if requested
      if (options.output) {
        const fullReport = {
          basicAnalysis,
          aiAnalysis: aiData,
          timestamp: new Date().toISOString()
        };
        await fs.writeJson(options.output, fullReport, { spaces: 2 });
        console.log(chalk.blue(`\n✓ Full report saved to ${options.output}`));
      }
    } else {
      console.error(chalk.red('\n❌ AI analysis failed:'), aiResponse.message);
    }

    console.log(chalk.bold.cyan('\n✨ Analysis complete!\n'));
    console.log(chalk.gray('Powered by Claude Sonnet 4.5'));
    
  } catch (error: any) {
    spinner.fail(chalk.red('Analysis failed'));
    console.error(chalk.red('\nError:'), error.message);
    if (error.message.includes('API key')) {
      console.log(chalk.cyan('\nTo use AI features:'));
      console.log('export ANTHROPIC_API_KEY=your_api_key');
    }
    process.exit(1);
  }
}

/**
 * Get representative code samples for AI analysis
 */
async function getCodeContext(projectPath: string, files: any[]): Promise<string> {
  let context = '';
  
  for (const file of files.slice(0, 5)) { // Limit to 5 files
    const filePath = path.join(projectPath, file.path);
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      context += `\n\n// File: ${file.path}\n${content.slice(0, 1000)}\n`;
    } catch (error) {
      // Skip files that can't be read
      continue;
    }
  }
  
  return context.slice(0, 4000); // Limit total context
}
