import path from 'path';
import fs from 'fs-extra';
import { glob } from 'glob';
import { MigrationConfig, MigrationTarget, TransformResult } from '../../types';
import { ExpressToFastifyTransformer } from '../../transformers/javascript/express-to-fastify';
import { NodeVersionTransformer } from '../../transformers/javascript/node-version';
import { ReactVersionTransformer } from '../../transformers/javascript/react-version';

export class Migrator {
  constructor(
    private projectRoot: string,
    private config: MigrationConfig
  ) {}

  async migrate(target: MigrationTarget): Promise<TransformResult[]> {
    const results: TransformResult[] = [];
    
    // Step 1: Update dependencies
    await this.updateDependencies(target);
    
    // Step 2: Transform code files in parallel
    const transformer = this.getTransformer(target);
    if (transformer) {
      const files = await this.getFilesToTransform(target);
      
      // Process files in parallel (max 10 concurrent)
      const batchSize = 10;
      for (let i = 0; i < files.length; i += batchSize) {
        const batch = files.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (file) => {
            const result = await transformer.transform(file);
            
            // Apply changes if not dry run
            if (!this.config.dryRun && result.success) {
              await fs.writeFile(result.filePath, result.transformedContent, 'utf-8');
            }
            
            return result;
          })
        );
        results.push(...batchResults);
      }
    }
    
    return results;
  }

  private async updateDependencies(target: MigrationTarget): Promise<void> {
    const packageJsonPath = path.join(this.projectRoot, 'package.json');
    
    if (!await fs.pathExists(packageJsonPath)) {
      return;
    }

    const packageJson = await fs.readJson(packageJsonPath);
    
    // Update based on migration type
    if (target.from === 'Express' && target.to === 'Fastify') {
      // Remove Express, add Fastify
      if (packageJson.dependencies?.express) {
        delete packageJson.dependencies.express;
        packageJson.dependencies.fastify = '^4.26.0';
      }
    } else if (target.to === 'Node 20') {
      // Update Node engine version
      if (!packageJson.engines) {
        packageJson.engines = {};
      }
      packageJson.engines.node = '>=20.0.0';
    } else if (target.to === 'React 19') {
      // Update React versions
      if (packageJson.dependencies?.react) {
        packageJson.dependencies.react = '^19.0.0';
        packageJson.dependencies['react-dom'] = '^19.0.0';
      }
      if (packageJson.devDependencies?.['@types/react']) {
        packageJson.devDependencies['@types/react'] = '^19.0.0';
        packageJson.devDependencies['@types/react-dom'] = '^19.0.0';
      }
    }
    
    // Write back if not dry run
    if (!this.config.dryRun) {
      await fs.writeJson(packageJsonPath, packageJson, { spaces: 2 });
    }
  }

  private getTransformer(target: MigrationTarget): any {
    if (target.from === 'Express' && target.to === 'Fastify') {
      return new ExpressToFastifyTransformer(this.projectRoot);
    } else if (target.to === 'Node 20') {
      return new NodeVersionTransformer(this.projectRoot);
    } else if (target.to === 'React 19') {
      return new ReactVersionTransformer(this.projectRoot);
    }
    return null;
  }

  private async getFilesToTransform(target: MigrationTarget): Promise<string[]> {
    const patterns = ['**/*.js', '**/*.ts', '**/*.jsx', '**/*.tsx'];
    const ignorePatterns = ['**/node_modules/**', '**/dist/**', '**/build/**', '**/*.test.*', '**/*.spec.*'];
    
    // Apply custom patterns if provided
    const finalPatterns = this.config.includePatterns || patterns;
    const finalIgnore = [...ignorePatterns, ...(this.config.excludePatterns || [])];
    
    const files = await glob(finalPatterns, {
      cwd: this.projectRoot,
      ignore: finalIgnore,
      absolute: true
    });

    return files;
  }
}
