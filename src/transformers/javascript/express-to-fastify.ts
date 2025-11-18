import fs from 'fs-extra';
import { TransformResult, CodeChange } from '../../types';

export class ExpressToFastifyTransformer {
  constructor(private projectRoot: string) {}

  async transform(filePath: string): Promise<TransformResult> {
    const originalContent = await fs.readFile(filePath, 'utf-8');
    let transformedContent = originalContent;
    const changes: CodeChange[] = [];
    let lineNumber = 0;

    try {
      // Replace Express imports with Fastify
      if (transformedContent.includes('express')) {
        transformedContent = transformedContent.replace(
          /const express = require\(['"]express['"]\);?/g,
          "const fastify = require('fastify');"
        );
        transformedContent = transformedContent.replace(
          /import express from ['"]express['"];?/g,
          "import Fastify from 'fastify';"
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'express'),
          type: 'modification',
          description: 'Replace Express import with Fastify',
          before: "import express from 'express'",
          after: "import Fastify from 'fastify'"
        });
      }

      // Replace app initialization
      if (transformedContent.includes('express()')) {
        transformedContent = transformedContent.replace(
          /const app = express\(\);?/g,
          'const app = Fastify({ logger: true });'
        );
        transformedContent = transformedContent.replace(
          /const app = new express\(\);?/g,
          'const app = Fastify({ logger: true });'
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'express()'),
          type: 'modification',
          description: 'Replace Express app initialization with Fastify',
          before: 'const app = express()',
          after: 'const app = Fastify({ logger: true })'
        });
      }

      // Replace middleware: app.use() -> app.register()
      // Note: This is a simplified transformation
      const useRegex = /app\.use\((.*?)\);?/g;
      let match;
      while ((match = useRegex.exec(originalContent)) !== null) {
        // Skip express.json() and express.urlencoded() - handled separately
        if (!match[1].includes('express.json') && !match[1].includes('express.urlencoded')) {
          changes.push({
            line: this.findLineNumber(originalContent, match[0]),
            type: 'modification',
            description: 'Convert Express middleware to Fastify plugin',
            before: match[0],
            after: `// TODO: Convert middleware to Fastify plugin: ${match[1]}`
          });
        }
      }

      // Replace express.json() and express.urlencoded()
      transformedContent = transformedContent.replace(
        /app\.use\(express\.json\(\)\);?/g,
        "// Fastify includes JSON parsing by default"
      );
      transformedContent = transformedContent.replace(
        /app\.use\(express\.urlencoded\(\{[^}]*\}\)\);?/g,
        "// Fastify includes URL-encoded parsing by default"
      );

      // Replace route handlers: (req, res) -> (request, reply)
      transformedContent = transformedContent.replace(
        /\(req,\s*res\)/g,
        '(request, reply)'
      );

      // Replace res.json() -> reply.send()
      transformedContent = transformedContent.replace(
        /res\.json\(/g,
        'reply.send('
      );

      // Replace res.send() -> reply.send()
      transformedContent = transformedContent.replace(
        /res\.send\(/g,
        'reply.send('
      );

      // Replace res.status() -> reply.code()
      transformedContent = transformedContent.replace(
        /res\.status\((\d+)\)\.json\(/g,
        'reply.code($1).send('
      );
      transformedContent = transformedContent.replace(
        /res\.status\((\d+)\)\.send\(/g,
        'reply.code($1).send('
      );

      // Replace req.body -> request.body
      transformedContent = transformedContent.replace(
        /req\.body/g,
        'request.body'
      );

      // Replace req.params -> request.params
      transformedContent = transformedContent.replace(
        /req\.params/g,
        'request.params'
      );

      // Replace req.query -> request.query
      transformedContent = transformedContent.replace(
        /req\.query/g,
        'request.query'
      );

      // Replace app.listen()
      const listenRegex = /app\.listen\((\d+),\s*\(\)\s*=>\s*\{([^}]+)\}\);?/;
      transformedContent = transformedContent.replace(
        listenRegex,
        'app.listen({ port: $1 }, (err, address) => {\n  if (err) {\n    app.log.error(err);\n    process.exit(1);\n  }$2\n});'
      );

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
