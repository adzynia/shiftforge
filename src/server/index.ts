import express, { Request, Response } from 'express';
import { Analyzer } from '../core/analyzer';
import { Migrator } from '../core/migrator';
import { Validator } from '../core/validator';
import { MigrationConfig } from '../types';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'ShiftForge MCP Server' });
});

// Analyze endpoint
app.post('/analyze', async (req: Request, res: Response) => {
  try {
    const { projectPath } = req.body;

    if (!projectPath) {
      return res.status(400).json({ error: 'projectPath is required' });
    }

    const analyzer = new Analyzer(projectPath);
    const result = await analyzer.analyze();

    res.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Suggest endpoint - provides migration suggestions
app.post('/suggest', async (req: Request, res: Response) => {
  try {
    const { projectPath } = req.body;

    if (!projectPath) {
      return res.status(400).json({ error: 'projectPath is required' });
    }

    const analyzer = new Analyzer(projectPath);
    const result = await analyzer.analyze();

    // Return just the migration targets as suggestions
    res.json({
      success: true,
      suggestions: result.migrationTargets.map(target => ({
        from: target.from,
        to: target.to,
        complexity: target.complexity,
        estimatedChanges: target.estimatedChanges,
        breakingChanges: target.breakingChanges
      }))
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Migrate endpoint
app.post('/migrate', async (req: Request, res: Response) => {
  try {
    const { projectPath, target, dryRun = true } = req.body;

    if (!projectPath) {
      return res.status(400).json({ error: 'projectPath is required' });
    }

    if (!target) {
      return res.status(400).json({ error: 'target is required' });
    }

    // First analyze to find the target
    const analyzer = new Analyzer(projectPath);
    const analysis = await analyzer.analyze();

    const targetMigration = analysis.migrationTargets.find(t => 
      t.to.toLowerCase().includes(target.toLowerCase())
    );

    if (!targetMigration) {
      return res.status(404).json({
        success: false,
        error: 'Migration target not found',
        availableTargets: analysis.migrationTargets.map(t => t.to)
      });
    }

    // Run migration
    const config: MigrationConfig = {
      target,
      dryRun
    };

    const migrator = new Migrator(projectPath, config);
    const results = await migrator.migrate(targetMigration);

    res.json({
      success: true,
      dryRun,
      filesModified: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results: results.map(r => ({
        file: r.filePath,
        success: r.success,
        changesCount: r.changes.length,
        errors: r.errors
      }))
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Validate endpoint
app.post('/validate', async (req: Request, res: Response) => {
  try {
    const { projectPath } = req.body;

    if (!projectPath) {
      return res.status(400).json({ error: 'projectPath is required' });
    }

    const validator = new Validator(projectPath);
    const result = await validator.validate();

    res.json({
      success: result.success,
      data: {
        tests: {
          run: result.testsRun,
          passed: result.testsPassed,
          failed: result.testsFailed
        },
        lintErrors: result.lintErrors,
        typeErrors: result.typeErrors,
        buildSuccess: result.buildSuccess,
        errors: result.errors.slice(0, 20), // Limit errors
        suggestions: result.suggestions
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 ShiftForge MCP Server running on http://localhost:${PORT}`);
  console.log(`\nAvailable endpoints:`);
  console.log(`  GET  /health        - Health check`);
  console.log(`  POST /analyze       - Analyze a project`);
  console.log(`  POST /suggest       - Get migration suggestions`);
  console.log(`  POST /migrate       - Run a migration`);
  console.log(`  POST /validate      - Validate project`);
});

export default app;
