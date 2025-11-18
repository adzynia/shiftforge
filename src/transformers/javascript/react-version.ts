import fs from 'fs-extra';
import { TransformResult, CodeChange } from '../../types';

export class ReactVersionTransformer {
  constructor(private projectRoot: string) {}

  async transform(filePath: string): Promise<TransformResult> {
    const originalContent = await fs.readFile(filePath, 'utf-8');
    let transformedContent = originalContent;
    const changes: CodeChange[] = [];

    try {
      // Replace legacy React imports
      if (transformedContent.includes('import React')) {
        // For JSX files without explicit React usage, the import is no longer needed in React 17+
        // But keep it if React is used explicitly
        const hasReactUsage = /React\.(useState|useEffect|Component|createElement)/g.test(transformedContent);
        
        if (!hasReactUsage && transformedContent.includes('import React from')) {
          transformedContent = transformedContent.replace(
            /import React from ['"]react['"];?\n/g,
            ''
          );
          changes.push({
            line: this.findLineNumber(originalContent, 'import React from'),
            type: 'deletion',
            description: 'Remove unnecessary React import (new JSX transform)',
            before: 'import React from "react"'
          });
        }
      }

      // Replace ReactDOM.render with createRoot (React 18+)
      if (transformedContent.includes('ReactDOM.render')) {
        transformedContent = transformedContent.replace(
          /ReactDOM\.render\(\s*<([^>]+)>\s*,\s*([^)]+)\)/g,
          'const root = ReactDOM.createRoot($2);\nroot.render(<$1>)'
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'ReactDOM.render'),
          type: 'modification',
          description: 'Replace ReactDOM.render with createRoot API',
          before: 'ReactDOM.render(<App />, container)',
          after: 'const root = ReactDOM.createRoot(container);\nroot.render(<App />)'
        });
      }

      // Update ReactDOM import for createRoot
      if (transformedContent.includes('import ReactDOM from')) {
        if (transformedContent.includes('createRoot')) {
          transformedContent = transformedContent.replace(
            /import ReactDOM from ['"]react-dom['"];?/g,
            'import { createRoot } from "react-dom/client";'
          );
          changes.push({
            line: this.findLineNumber(originalContent, 'import ReactDOM from'),
            type: 'modification',
            description: 'Update ReactDOM import for createRoot',
            before: 'import ReactDOM from "react-dom"',
            after: 'import { createRoot } from "react-dom/client"'
          });
        }
      }

      // Replace deprecated findDOMNode
      if (transformedContent.includes('findDOMNode')) {
        transformedContent = transformedContent.replace(
          /ReactDOM\.findDOMNode\(/g,
          '/* DEPRECATED: Use refs instead */ ReactDOM.findDOMNode('
        );
        changes.push({
          line: this.findLineNumber(originalContent, 'findDOMNode'),
          type: 'modification',
          description: 'Mark findDOMNode as deprecated',
          before: 'ReactDOM.findDOMNode(component)',
          after: '// Use useRef() hook instead'
        });
      }

      // Replace deprecated componentWillMount, componentWillReceiveProps, componentWillUpdate
      const deprecatedLifecycles = [
        'componentWillMount',
        'componentWillReceiveProps',
        'componentWillUpdate'
      ];

      deprecatedLifecycles.forEach(method => {
        if (transformedContent.includes(method)) {
          const replacement = method === 'componentWillMount' ? 'componentDidMount' :
                            method === 'componentWillReceiveProps' ? 'componentDidUpdate' :
                            'getSnapshotBeforeUpdate';
          
          transformedContent = transformedContent.replace(
            new RegExp(`${method}\\s*\\(`, 'g'),
            `/* DEPRECATED: Use ${replacement} instead */ ${method}(`
          );
          
          changes.push({
            line: this.findLineNumber(originalContent, method),
            type: 'modification',
            description: `Mark ${method} as deprecated`,
            before: method,
            after: `// Use ${replacement} instead`
          });
        }
      });

      // Replace string refs with callback refs
      const stringRefRegex = /ref=['"](\w+)['"]/g;
      let match;
      while ((match = stringRefRegex.exec(originalContent)) !== null) {
        transformedContent = transformedContent.replace(
          match[0],
          `ref={(el) => this.${match[1]} = el}`
        );
        changes.push({
          line: this.findLineNumber(originalContent, match[0]),
          type: 'modification',
          description: 'Replace string ref with callback ref',
          before: match[0],
          after: `ref={(el) => this.${match[1]} = el}`
        });
      }

      // Replace PropTypes with TypeScript or remove (if TypeScript file)
      if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
        if (transformedContent.includes('PropTypes')) {
          transformedContent = transformedContent.replace(
            /import PropTypes from ['"]prop-types['"];?\n/g,
            '// PropTypes removed - use TypeScript types instead\n'
          );
          transformedContent = transformedContent.replace(
            /\.propTypes = \{[^}]+\};?\n/g,
            ''
          );
          changes.push({
            line: this.findLineNumber(originalContent, 'PropTypes'),
            type: 'deletion',
            description: 'Remove PropTypes in favor of TypeScript',
            before: 'import PropTypes from "prop-types"'
          });
        }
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
