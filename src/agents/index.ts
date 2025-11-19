import Anthropic from '@anthropic-ai/sdk';
import { AgentResponse, AnalysisResult, MigrationTarget } from '../types';

/**
 * LLM Agent Orchestration System
 * 
 * Uses Claude to provide intelligent code migration assistance:
 * - Analyzer Agent: Deep code understanding and migration identification
 * - Migrator Agent: Context-aware code transformations
 * - Validator Agent: Intelligent error analysis and fixes
 * - PR Generator Agent: Natural language PR descriptions
 */

export class AgentOrchestrator {
  private client: Anthropic;
  private model: string;

  constructor(apiKey?: string, model?: string) {
    const key = apiKey || process.env.ANTHROPIC_API_KEY;
    if (!key) {
      throw new Error('ANTHROPIC_API_KEY not provided. Set environment variable or pass to constructor.');
    }
    this.client = new Anthropic({ apiKey: key });
    
    // Use provided model, env var, or default to latest Sonnet 4.5
    this.model = model || process.env.CLAUDE_MODEL || 'claude-sonnet-4-5-20250929';
  }

  /**
   * Analyzer Agent - Deep code analysis with Claude
   */
  async analyzeWithAI(
    codeContext: string,
    existingAnalysis: AnalysisResult
  ): Promise<AgentResponse> {
    try {
      const prompt = `You are an expert software engineer analyzing code for migration opportunities.

Project Information:
- Language: ${existingAnalysis.language}
- Dependencies: ${existingAnalysis.dependencies.length}
- Current Framework: ${existingAnalysis.frameworkVersion?.name || 'unknown'} ${existingAnalysis.frameworkVersion?.current || ''}

Code Sample:
${codeContext.slice(0, 3000)}

Task: Analyze this code and identify:
1. Technical debt and deprecated patterns
2. Security vulnerabilities
3. Performance issues
4. Migration opportunities to modern frameworks/versions
5. Breaking changes that would occur
6. Estimated effort (low/medium/high)

Provide a detailed analysis in JSON format:
{
  "issues": [{"type": "deprecated", "description": "...", "location": "...", "severity": "high/medium/low"}],
  "migrations": [{"from": "...", "to": "...", "reason": "...", "effort": "...", "benefits": [...]}],
  "recommendations": ["..."],
  "risks": ["..."]
}`;

      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }]
      });

      const content = message.content[0];
      const analysisText = content.type === 'text' ? content.text : '';
      
      // Parse AI response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      const analysisData = jsonMatch ? JSON.parse(jsonMatch[0]) : { issues: [], migrations: [], recommendations: [] };

      return {
        agent: 'analyzer',
        status: 'success',
        data: analysisData,
        message: 'AI analysis complete',
        nextSteps: analysisData.recommendations?.slice(0, 3) || []
      };
    } catch (error: any) {
      return {
        agent: 'analyzer',
        status: 'failure',
        data: null,
        message: `AI analysis failed: ${error.message}`
      };
    }
  }

  /**
   * Migrator Agent - Intelligent code transformations
   */
  async migrateWithAI(
    code: string,
    migrationTarget: MigrationTarget
  ): Promise<AgentResponse> {
    try {
      const prompt = `You are an expert software engineer performing a code migration.

Migration: ${migrationTarget.from} → ${migrationTarget.to}
Complexity: ${migrationTarget.complexity}

Original Code:
${code}

Task: Transform this code for the migration. Follow these rules:
1. Maintain functionality exactly
2. Update imports/requires
3. Modify API calls to match new version
4. Add comments explaining major changes
5. Preserve code style and formatting
6. Handle edge cases

Provide the transformed code and explanation in this JSON format:
{
  "transformedCode": "...",
  "changes": [{"line": 1, "description": "...", "reasoning": "..."}],
  "warnings": ["..."],
  "manualReviewNeeded": ["..."]
}`;

      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 8192,
        messages: [{ role: 'user', content: prompt }]
      });

      const content = message.content[0];
      const responseText = content.type === 'text' ? content.text : '';
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      const migrationData = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

      return {
        agent: 'migrator',
        status: migrationData ? 'success' : 'failure',
        data: migrationData,
        message: migrationData ? 'Code migrated successfully' : 'Migration parsing failed',
        nextSteps: migrationData?.manualReviewNeeded || []
      };
    } catch (error: any) {
      return {
        agent: 'migrator',
        status: 'failure',
        data: null,
        message: `Migration failed: ${error.message}`
      };
    }
  }

  /**
   * Validator Agent - Intelligent error analysis and fixes
   */
  async validateWithAI(
    errors: string[],
    codeContext: string
  ): Promise<AgentResponse> {
    try {
      const prompt = `You are an expert software engineer debugging migration errors.

Errors Found:
${errors.slice(0, 10).map((e, i) => `${i + 1}. ${e}`).join('\n')}

Code Context:
${codeContext.slice(0, 2000)}

Task: Analyze these errors and provide fixes. For each error:
1. Identify the root cause
2. Suggest a fix with code changes
3. Explain why this error occurred during migration
4. Rate fix confidence (high/medium/low)

Provide response in JSON format:
{
  "fixes": [
    {
      "error": "...",
      "rootCause": "...",
      "fix": "code here",
      "explanation": "...",
      "confidence": "high"
    }
  ],
  "generalRecommendations": ["..."],
  "requiresManualIntervention": ["..."]
}`;

      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }]
      });

      const content = message.content[0];
      const responseText = content.type === 'text' ? content.text : '';
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      const validationData = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

      return {
        agent: 'validator',
        status: validationData ? 'success' : 'failure',
        data: validationData,
        message: validationData ? `Analyzed ${errors.length} errors` : 'Validation analysis failed',
        nextSteps: validationData?.generalRecommendations?.slice(0, 3) || []
      };
    } catch (error: any) {
      return {
        agent: 'validator',
        status: 'failure',
        data: null,
        message: `Validation failed: ${error.message}`
      };
    }
  }

  /**
   * PR Generator Agent - Natural language PR descriptions
   */
  async generatePRWithAI(
    changes: string[],
    migrationTarget: MigrationTarget
  ): Promise<AgentResponse> {
    try {
      const prompt = `You are an expert software engineer writing a pull request description.

Migration: ${migrationTarget.from} → ${migrationTarget.to}

Changes Made:
${changes.slice(0, 20).join('\n')}

Breaking Changes:
${migrationTarget.breakingChanges.join('\n')}

Task: Create a comprehensive, professional PR description that includes:
1. Clear title
2. Summary of changes
3. Why this migration is necessary
4. What was changed
5. Testing done
6. Checklist for reviewers
7. Risks and mitigation

Provide response in JSON format:
{
  "title": "...",
  "body": "markdown formatted PR description",
  "labels": ["migration", "..."]
}`;

      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }]
      });

      const content = message.content[0];
      const responseText = content.type === 'text' ? content.text : '';
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      const prData = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

      return {
        agent: 'pr-generator',
        status: prData ? 'success' : 'failure',
        data: prData,
        message: prData ? 'PR description generated' : 'PR generation failed'
      };
    } catch (error: any) {
      return {
        agent: 'pr-generator',
        status: 'failure',
        data: null,
        message: `PR generation failed: ${error.message}`
      };
    }
  }

}

/**
 * Example usage:
 * 
 * // Initialize with API key
 * const orchestrator = new AgentOrchestrator(process.env.ANTHROPIC_API_KEY);
 * 
 * // Analyze code with AI
 * const analysis = await analyzer.analyze();
 * const codeContext = await getCodeSamples(projectPath);
 * const aiResult = await orchestrator.analyzeWithAI(codeContext, analysis);
 * 
 * // Migrate with AI
 * const migrationResult = await orchestrator.migrateWithAI(code, target);
 * 
 * // Validate with AI
 * const validationResult = await orchestrator.validateWithAI(errors, codeContext);
 * 
 * // Generate PR with AI
 * const prResult = await orchestrator.generatePRWithAI(changes, target);
 */
