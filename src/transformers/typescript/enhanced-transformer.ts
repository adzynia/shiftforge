import { Project, SourceFile, SyntaxKind, Node } from 'ts-morph';
import { TransformResult, CodeChange } from '../../types';

/**
 * Enhanced TypeScript transformer using ts-morph for robust AST-based transformations
 * Much more reliable than regex-based transformations
 */
export class EnhancedTypeScriptTransformer {
  private project: Project;

  constructor(private projectRoot: string) {
    this.project = new Project({
      tsConfigFilePath: `${projectRoot}/tsconfig.json`,
      skipAddingFilesFromTsConfig: false
    });
  }

  async transform(filePath: string): Promise<TransformResult> {
    const changes: CodeChange[] = [];
    
    try {
      const sourceFile = this.project.addSourceFileAtPath(filePath);
      const originalContent = sourceFile.getFullText();

      // Apply all transformations
      this.updateDeprecatedApis(sourceFile, changes);
      this.modernizeImports(sourceFile, changes);
      this.updateTypeAnnotations(sourceFile, changes);
      this.refactorClassComponents(sourceFile, changes);

      // Save transformed content
      const transformedContent = sourceFile.getFullText();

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
        originalContent: '',
        transformedContent: '',
        changes: [],
        success: false,
        errors: [error.message]
      };
    }
  }

  /**
   * Update deprecated Node.js APIs
   */
  private updateDeprecatedApis(sourceFile: SourceFile, changes: CodeChange[]) {
    // Find all new Buffer() calls
    sourceFile.getDescendantsOfKind(SyntaxKind.NewExpression).forEach(node => {
      const expression = node.getExpression();
      if (Node.isIdentifier(expression) && expression.getText() === 'Buffer') {
        const args = node.getArguments();
        if (args.length > 0) {
          const line = node.getStartLineNumber();
          const oldText = node.getText();
          
          // Replace with Buffer.from()
          node.replaceWithText(`Buffer.from(${args.map(a => a.getText()).join(', ')})`);
          
          changes.push({
            line,
            type: 'modification',
            description: 'Replace deprecated Buffer constructor with Buffer.from()',
            before: oldText,
            after: `Buffer.from(${args.map(a => a.getText()).join(', ')})`
          });
        }
      }
    });

    // Find all require() calls and check for deprecated modules
    sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression).forEach(node => {
      const expression = node.getExpression();
      if (Node.isIdentifier(expression) && expression.getText() === 'require') {
        const args = node.getArguments();
        if (args.length > 0 && Node.isStringLiteral(args[0])) {
          const moduleName = args[0].getLiteralText();
          
          if (moduleName === 'domain') {
            const line = node.getStartLineNumber();
            node.replaceWithText(
              `/* DEPRECATED: domain module - use AsyncLocalStorage */ require('domain')`
            );
            
            changes.push({
              line,
              type: 'modification',
              description: 'Mark domain module as deprecated',
              before: node.getText(),
              after: '// Use AsyncLocalStorage instead'
            });
          }
        }
      }
    });
  }

  /**
   * Modernize import statements
   */
  private modernizeImports(sourceFile: SourceFile, changes: CodeChange[]) {
    const imports = sourceFile.getImportDeclarations();

    imports.forEach(importDecl => {
      const moduleSpecifier = importDecl.getModuleSpecifierValue();
      
      // Convert default React import to named imports if React is not used directly
      if (moduleSpecifier === 'react') {
        const defaultImport = importDecl.getDefaultImport();
        if (defaultImport) {
          const reactName = defaultImport.getText();
          const sourceFileText = sourceFile.getFullText();
          
          // Check if React is used as React.something
          const hasDirectReactUsage = new RegExp(`${reactName}\\.(useState|useEffect|Component|createElement)`).test(sourceFileText);
          
          if (!hasDirectReactUsage) {
            const namedImports = importDecl.getNamedImports();
            if (namedImports.length > 0) {
              const line = importDecl.getStartLineNumber();
              const oldText = importDecl.getText();
              
              // Remove default import, keep only named imports
              importDecl.removeDefaultImport();
              
              changes.push({
                line,
                type: 'modification',
                description: 'Remove unnecessary React default import (new JSX transform)',
                before: oldText,
                after: importDecl.getText()
              });
            } else {
              // Remove entire import if no named imports
              const line = importDecl.getStartLineNumber();
              importDecl.remove();
              
              changes.push({
                line,
                type: 'deletion',
                description: 'Remove unnecessary React import (new JSX transform)',
                before: importDecl.getText()
              });
            }
          }
        }
      }
    });
  }

  /**
   * Update type annotations for modern TypeScript
   */
  private updateTypeAnnotations(sourceFile: SourceFile, changes: CodeChange[]) {
    // Find all function parameters with 'any' type
    sourceFile.getDescendantsOfKind(SyntaxKind.Parameter).forEach(param => {
      const typeNode = param.getTypeNode();
      if (typeNode && typeNode.getText() === 'any') {
        const line = param.getStartLineNumber();
        
        changes.push({
          line,
          type: 'modification',
          description: 'Consider using unknown instead of any for better type safety',
          before: param.getText(),
          after: `${param.getName()}: unknown`
        });
      }
    });
  }

  /**
   * Refactor React class components to functional components
   */
  private refactorClassComponents(sourceFile: SourceFile, changes: CodeChange[]) {
    const classes = sourceFile.getClasses();

    classes.forEach(classDecl => {
      const heritage = classDecl.getHeritageClauses();
      const isReactComponent = heritage.some(clause =>
        clause.getText().includes('React.Component') || clause.getText().includes('Component')
      );

      if (isReactComponent) {
        const line = classDecl.getStartLineNumber();
        const className = classDecl.getName() || 'Component';
        
        changes.push({
          line,
          type: 'modification',
          description: `Consider refactoring ${className} to a functional component with hooks`,
          before: `class ${className}`,
          after: `// TODO: Refactor to functional component: const ${className} = () => {}`
        });
      }
    });
  }

  /**
   * Find and report unused imports
   */
  findUnusedImports(sourceFile: SourceFile): string[] {
    const unused: string[] = [];
    const imports = sourceFile.getImportDeclarations();

    imports.forEach(importDecl => {
      const namedImports = importDecl.getNamedImports();
      
      namedImports.forEach(namedImport => {
        const name = namedImport.getName();
        const references = sourceFile.getDescendantsOfKind(SyntaxKind.Identifier)
          .filter(id => id.getText() === name && id !== namedImport.getNameNode());
        
        if (references.length === 0) {
          unused.push(name);
        }
      });
    });

    return unused;
  }

  /**
   * Add missing return type annotations
   */
  addMissingReturnTypes(sourceFile: SourceFile, changes: CodeChange[]) {
    sourceFile.getFunctions().forEach(func => {
      if (!func.getReturnTypeNode()) {
        const line = func.getStartLineNumber();
        const inferredType = func.getReturnType().getText();
        
        changes.push({
          line,
          type: 'addition',
          description: `Add missing return type annotation: ${inferredType}`,
          after: `: ${inferredType}`
        });
        
        // Actually add the return type
        func.setReturnType(inferredType);
      }
    });
  }

  /**
   * Convert var to const/let
   */
  modernizeVariableDeclarations(sourceFile: SourceFile, changes: CodeChange[]) {
    sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclarationList).forEach(list => {
      if (list.getDeclarationKind() === 'var') {
        const line = list.getStartLineNumber();
        const declarations = list.getDeclarations();
        
        // Check if variable is reassigned
        const isReassigned = declarations.some(decl => {
          const references = decl.findReferencesAsNodes();
          return references.some(ref => {
            const parent = ref.getParent();
            return Node.isBinaryExpression(parent) && parent.getOperatorToken().getKind() === SyntaxKind.EqualsToken;
          });
        });

        const newKind = isReassigned ? 'let' : 'const';
        list.setDeclarationKind(newKind as any); // Type assertion needed for ts-morph API
        
        changes.push({
          line,
          type: 'modification',
          description: `Convert var to ${newKind}`,
          before: 'var',
          after: newKind
        });
      }
    });
  }
}
