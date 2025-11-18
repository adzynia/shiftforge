import fs from 'fs-extra';
import { TransformResult, CodeChange } from '../../types';

export class NodeVersionTransformer {
  constructor(private projectRoot: string) {}

  async transform(filePath: string): Promise<TransformResult> {
    const originalContent = await fs.readFile(filePath, 'utf-8');
    let transformedContent = originalContent;
    const changes: CodeChange[] = [];

    try {
      // Replace deprecated Buffer constructor
      if (transformedContent.includes('new Buffer(')) {
        transformedContent = transformedContent.replace(
          /new Buffer\(([^,)]+)\)/g,
          'Buffer.from($1)'
        );
        transformedContent = transformedContent.replace(
          /new Buffer\(([^,)]+),\s*['"]utf-?8['"]\)/g,
          'Buffer.from($1, "utf-8")'
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'new Buffer('),
          type: 'modification',
          description: 'Replace deprecated Buffer constructor with Buffer.from()',
          before: 'new Buffer(data)',
          after: 'Buffer.from(data)'
        });
      }

      // Replace deprecated url.parse() with new URL()
      if (transformedContent.includes('url.parse(')) {
        transformedContent = transformedContent.replace(
          /const url = require\(['"]url['"]\);?/g,
          "const { URL } = require('url');"
        );
        // Note: url.parse() to URL() conversion requires context, so we add a comment
        transformedContent = transformedContent.replace(
          /url\.parse\(/g,
          '/* TODO: Replace with new URL() */ url.parse('
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'url.parse('),
          type: 'modification',
          description: 'Mark url.parse() for replacement with new URL()',
          before: 'url.parse(urlString)',
          after: 'new URL(urlString)'
        });
      }

      // Replace deprecated crypto.createCipher with crypto.createCipheriv
      if (transformedContent.includes('crypto.createCipher(')) {
        transformedContent = transformedContent.replace(
          /crypto\.createCipher\(/g,
          '/* TODO: Replace with crypto.createCipheriv() */ crypto.createCipher('
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'crypto.createCipher('),
          type: 'modification',
          description: 'Mark crypto.createCipher() for replacement with crypto.createCipheriv()',
          before: 'crypto.createCipher(algorithm, password)',
          after: 'crypto.createCipheriv(algorithm, key, iv)'
        });
      }

      // Update domain usage (deprecated)
      if (transformedContent.includes('require(\'domain\')')) {
        transformedContent = transformedContent.replace(
          /const domain = require\(['"]domain['"]\);?/g,
          '/* DEPRECATED: domain module is deprecated, consider using AsyncLocalStorage */'
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'require(\'domain\')'),
          type: 'modification',
          description: 'Mark domain module as deprecated',
          before: 'const domain = require(\'domain\')',
          after: '// Use AsyncLocalStorage instead'
        });
      }

      // Replace process.binding() (internal API)
      if (transformedContent.includes('process.binding(')) {
        transformedContent = transformedContent.replace(
          /process\.binding\(/g,
          '/* WARNING: process.binding() is internal API */ process.binding('
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'process.binding('),
          type: 'modification',
          description: 'Mark process.binding() as internal API',
          before: 'process.binding()',
          after: '// Use public APIs instead'
        });
      }

      return {
        filePath,
        originalContent,
        transformedContent,
        changes,
        success: true
      };
    } catch (error: any) {
      return {
        filePath,
        originalContent,
        transformedContent: originalContent,
        changes: [],
        success: false,
        errors: [error.message]
      };
    }
  }

  private findLineNumber(content: string, search: string): number {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(search)) {
        return i + 1;
      }
    }
    return 0;
  }
}
