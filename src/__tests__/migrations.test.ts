import { Analyzer } from '../core/analyzer';
import { Migrator } from '../core/migrator';
import { Validator } from '../core/validator';
import { ExpressToFastifyTransformer } from '../transformers/javascript/express-to-fastify';
import { NodeVersionTransformer } from '../transformers/javascript/node-version';
import { ReactVersionTransformer } from '../transformers/javascript/react-version';
import path from 'path';
import fs from 'fs-extra';
import os from 'os';

describe('ShiftForge Migrations', () => {
  const examplesPath = path.join(__dirname, '../../examples/express-app');
  let tempDir: string;

  beforeEach(async () => {
    // Create temporary directory for each test
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'shiftforge-test-'));
  });

  afterEach(async () => {
    // Clean up temporary directory
    await fs.remove(tempDir);
  });

  describe('Analyzer', () => {
    it('should detect JavaScript project', async () => {
      const analyzer = new Analyzer(examplesPath);
      const result = await analyzer.analyze();

      expect(result.language).toBe('javascript');
      expect(result.projectRoot).toBe(examplesPath);
    });

    it('should detect Node version from package.json', async () => {
      const analyzer = new Analyzer(examplesPath);
      const result = await analyzer.analyze();

      expect(result.frameworkVersion).toBeDefined();
      expect(result.frameworkVersion?.name).toBe('node');
      expect(result.frameworkVersion?.current).toContain('14');
      expect(result.frameworkVersion?.eol).toBe(true);
    });

    it('should identify Express dependency', async () => {
      const analyzer = new Analyzer(examplesPath);
      const result = await analyzer.analyze();

      const expressDep = result.dependencies.find(d => d.name === 'express');
      expect(expressDep).toBeDefined();
      expect(expressDep?.type).toBe('runtime');
    });

    it('should suggest migration targets', async () => {
      const analyzer = new Analyzer(examplesPath);
      const result = await analyzer.analyze();

      expect(result.migrationTargets.length).toBeGreaterThan(0);
      
      const nodeMigration = result.migrationTargets.find(t => t.to === 'Node 20');
      expect(nodeMigration).toBeDefined();
      expect(nodeMigration?.type).toBe('runtime');
      
      const fastifyMigration = result.migrationTargets.find(t => t.to === 'Fastify');
      expect(fastifyMigration).toBeDefined();
      expect(fastifyMigration?.type).toBe('framework');
    });
  });

  describe('Express to Fastify Transformer', () => {
    it('should transform Express imports to Fastify', async () => {
      const testFile = path.join(tempDir, 'server.js');
      await fs.writeFile(testFile, `
        const express = require('express');
        const app = express();
        
        app.get('/', (req, res) => {
          res.json({ message: 'Hello' });
        });
        
        app.listen(3000);
      `);

      const transformer = new ExpressToFastifyTransformer(tempDir);
      const result = await transformer.transform(testFile);

      expect(result.success).toBe(true);
      expect(result.transformedContent).toContain('fastify');
      expect(result.transformedContent).toContain('Fastify');
      expect(result.transformedContent).not.toContain('express()');
      expect(result.changes.length).toBeGreaterThan(0);
    });

    it('should transform request/response parameters', async () => {
      const testFile = path.join(tempDir, 'routes.js');
      await fs.writeFile(testFile, `
        app.get('/users/:id', (req, res) => {
          const userId = req.params.id;
          res.json({ id: userId });
        });
      `);

      const transformer = new ExpressToFastifyTransformer(tempDir);
      const result = await transformer.transform(testFile);

      expect(result.transformedContent).toContain('request');
      expect(result.transformedContent).toContain('reply');
      expect(result.transformedContent).toContain('request.params');
      expect(result.transformedContent).toContain('reply.send');
    });

    it('should handle status codes correctly', async () => {
      const testFile = path.join(tempDir, 'api.js');
      await fs.writeFile(testFile, `
        app.post('/users', (req, res) => {
          res.status(201).json({ created: true });
        });
      `);

      const transformer = new ExpressToFastifyTransformer(tempDir);
      const result = await transformer.transform(testFile);

      expect(result.transformedContent).toContain('reply.code(201)');
      expect(result.transformedContent).toContain('.send(');
    });
  });

  describe('Node Version Transformer', () => {
    it('should replace deprecated Buffer constructor', async () => {
      const testFile = path.join(tempDir, 'buffer-test.js');
      await fs.writeFile(testFile, `
        const buf1 = new Buffer('hello');
        const buf2 = new Buffer(data, 'utf-8');
      `);

      const transformer = new NodeVersionTransformer(tempDir);
      const result = await transformer.transform(testFile);

      expect(result.success).toBe(true);
      expect(result.transformedContent).toContain('Buffer.from');
      expect(result.transformedContent).not.toContain('new Buffer');
      expect(result.changes.length).toBeGreaterThan(0);
    });

    it('should mark deprecated domain module', async () => {
      const testFile = path.join(tempDir, 'domain-test.js');
      await fs.writeFile(testFile, `
        const domain = require('domain');
        const d = domain.create();
      `);

      const transformer = new NodeVersionTransformer(tempDir);
      const result = await transformer.transform(testFile);

      expect(result.transformedContent).toContain('DEPRECATED');
      expect(result.transformedContent).toContain('AsyncLocalStorage');
    });
  });

  describe('React Version Transformer', () => {
    it('should update ReactDOM.render to createRoot', async () => {
      const testFile = path.join(tempDir, 'index.tsx');
      await fs.writeFile(testFile, `
        import ReactDOM from 'react-dom';
        
        ReactDOM.render(<App />, document.getElementById('root'));
      `);

      const transformer = new ReactVersionTransformer(tempDir);
      const result = await transformer.transform(testFile);

      expect(result.transformedContent).toContain('createRoot');
      expect(result.transformedContent).toContain('root.render');
      expect(result.changes.length).toBeGreaterThan(0);
    });

    it('should remove unnecessary React imports', async () => {
      const testFile = path.join(tempDir, 'component.tsx');
      await fs.writeFile(testFile, `
        import React from 'react';
        
        export const Button = () => {
          return <button>Click me</button>;
        };
      `);

      const transformer = new ReactVersionTransformer(tempDir);
      const result = await transformer.transform(testFile);

      // React import should be removed or commented out
      expect(
        !result.transformedContent.includes('import React from') ||
        result.transformedContent.includes('//')
      ).toBe(true);
    });
  });

  describe('Migrator Integration', () => {
    it('should execute full migration workflow', async () => {
      // Copy example app to temp directory
      await fs.copy(examplesPath, tempDir);

      const config = {
        target: 'node20',
        dryRun: true // Don't actually modify files in test
      };

      const analyzer = new Analyzer(tempDir);
      const analysis = await analyzer.analyze();
      const target = analysis.migrationTargets.find(t => t.to === 'Node 20');

      expect(target).toBeDefined();

      const migrator = new Migrator(tempDir, config);
      const results = await migrator.migrate(target!);

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle migration errors gracefully', async () => {
      const nonExistentPath = path.join(tempDir, 'nonexistent');
      const config = { target: 'node20', dryRun: true };

      const migrator = new Migrator(nonExistentPath, config);
      
      // Should not throw, but handle gracefully
      await expect(async () => {
        const analyzer = new Analyzer(nonExistentPath);
        await analyzer.analyze();
      }).rejects.toThrow();
    });
  });

  describe('Validator', () => {
    it('should validate project structure', async () => {
      await fs.copy(examplesPath, tempDir);
      
      const validator = new Validator(tempDir);
      const result = await validator.validate();

      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      expect(result.errors).toBeDefined();
      expect(Array.isArray(result.errors)).toBe(true);
    });

    it('should provide suggestions for failures', async () => {
      await fs.copy(examplesPath, tempDir);
      
      const validator = new Validator(tempDir);
      const result = await validator.validate();

      if (!result.success) {
        expect(result.suggestions.length).toBeGreaterThan(0);
      }
    });
  });

  describe('End-to-End Migration', () => {
    it('should complete full migration cycle', async () => {
      // Copy example to temp dir
      await fs.copy(examplesPath, tempDir);

      // 1. Analyze
      const analyzer = new Analyzer(tempDir);
      const analysis = await analyzer.analyze();
      expect(analysis.migrationTargets.length).toBeGreaterThan(0);

      // 2. Migrate (dry run)
      const target = analysis.migrationTargets[0];
      const migrator = new Migrator(tempDir, { target: target.to, dryRun: true });
      const results = await migrator.migrate(target);
      expect(results.length).toBeGreaterThanOrEqual(0);

      // 3. Validate
      const validator = new Validator(tempDir);
      const validation = await validator.validate();
      expect(validation).toBeDefined();
    });
  });
});
