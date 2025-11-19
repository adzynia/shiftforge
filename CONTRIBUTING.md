# Contributing to ShiftForge

Thank you for your interest in contributing to ShiftForge! This document provides guidelines and instructions for contributing.

## 📋 Code of Conduct

This project adheres to a [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm, yarn, or pnpm
- Git
- TypeScript knowledge
- Familiarity with AST transformations (helpful but not required)

### Development Setup

1. **Fork the repository**
   ```bash
   # Click "Fork" on GitHub, then:
   git clone https://github.com/YOUR_USERNAME/shiftforge.git
   cd shiftforge
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the project**
   ```bash
   npm run build
   ```

4. **Run tests**
   ```bash
   npm test
   ```

5. **Try the CLI locally**
   ```bash
   node dist/cli/index.js scan --path ./examples/express-app
   ```

## 🎯 How to Contribute

### Reporting Bugs

- Check if the bug is already reported in [Issues](https://github.com/andrii/shiftforge/issues)
- Use the bug report template
- Include:
  - Clear description
  - Steps to reproduce
  - Expected vs actual behavior
  - Environment (OS, Node version, etc.)
  - Code samples (if applicable)

### Suggesting Features

- Check existing [Feature Requests](https://github.com/andrii/shiftforge/issues?q=is%3Aissue+label%3Aenhancement)
- Use the feature request template
- Explain:
  - The problem you're trying to solve
  - Your proposed solution
  - Alternative solutions considered
  - Relevant examples from other tools

### Pull Requests

1. **Create a branch**
   ```bash
   git checkout -b feature/my-new-feature
   # or
   git checkout -b fix/bug-description
   ```

2. **Make your changes**
   - Follow the existing code style
   - Add tests for new functionality
   - Update documentation as needed
   - Run linter: `npm run lint`
   - Run type checker: `npm run typecheck`

3. **Commit your changes**
   ```bash
   git commit -m "feat: Add support for Vue 3 migration"
   # or
   git commit -m "fix: Handle edge case in AST parser"
   ```

   We follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` - New features
   - `fix:` - Bug fixes
   - `docs:` - Documentation changes
   - `style:` - Code style changes (formatting, etc.)
   - `refactor:` - Code refactoring
   - `test:` - Adding or updating tests
   - `chore:` - Maintenance tasks

4. **Push and create PR**
   ```bash
   git push origin feature/my-new-feature
   ```
   Then open a PR on GitHub.

## 🏗️ Project Structure

```
shiftforge/
├── src/
│   ├── cli/              # CLI commands and entry point
│   ├── core/
│   │   ├── analyzer/     # Code analysis engine
│   │   ├── migrator/     # Migration orchestration
│   │   ├── validator/    # Validation and testing
│   │   └── pr-generator/ # Git and PR creation
│   ├── agents/           # AI agent orchestration
│   ├── transformers/     # AST transformers
│   │   ├── javascript/   # JS transformers
│   │   └── typescript/   # TS transformers
│   ├── server/           # MCP REST API
│   └── types/            # TypeScript type definitions
├── examples/             # Example projects for testing
├── migrations/           # Migration configurations
└── __tests__/            # Integration tests
```

## 💡 Development Guidelines

### Code Style

- **TypeScript**: Use strict mode, avoid `any` when possible
- **Naming**: Use camelCase for variables/functions, PascalCase for classes
- **Comments**: Add JSDoc comments for public APIs
- **Formatting**: Code will be formatted automatically (2 spaces, single quotes)

### Adding a New Transformer

1. Create a new file in `src/transformers/<language>/`
2. Implement the `Transformer` interface:
   ```typescript
   export interface Transformer {
     name: string;
     description: string;
     targetVersion: string;
     transform(filePath: string, options?: any): Promise<TransformResult>;
   }
   ```
3. Add tests in `src/__tests__/`
4. Register in the appropriate transformer registry
5. Update documentation

### Writing Tests

- Place tests in `src/__tests__/`
- Use descriptive test names
- Test both success and failure cases
- Include edge cases

Example:
```typescript
describe('NodeVersionTransformer', () => {
  it('should replace deprecated Buffer constructor', async () => {
    const input = 'const buf = new Buffer(10);';
    const result = await transformer.transform(input);
    expect(result.code).toContain('Buffer.alloc(10)');
  });
});
```

### Adding AI Features

If adding AI-powered features:
- Use the `AgentOrchestrator` class
- Handle API errors gracefully
- Add cost estimates in documentation
- Make AI features optional (not required)

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific test file
npm test -- analyzer.test.ts

# Run tests in watch mode
npm test -- --watch

# Run with coverage
npm test -- --coverage
```

## 📚 Documentation

When adding features, update:
- `README.md` - If adding user-facing features
- `AI_FEATURES.md` - If adding AI capabilities
- `ARCHITECTURE.md` - If changing core architecture
- JSDoc comments - For all public APIs

## ✅ PR Checklist

Before submitting, ensure:
- [ ] Code follows project style guidelines
- [ ] Tests pass (`npm test`)
- [ ] Linting passes (`npm run lint`)
- [ ] Type checking passes (`npm run typecheck`)
- [ ] New tests added for new functionality
- [ ] Documentation updated
- [ ] Commit messages follow conventional commits
- [ ] PR description explains the changes

## 🎓 Learning Resources

**AST Transformation:**
- [AST Explorer](https://astexplorer.net/) - Visualize AST
- [ts-morph Documentation](https://ts-morph.com/)
- [jscodeshift Tutorial](https://github.com/facebook/jscodeshift)

**TypeScript:**
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [TypeScript Deep Dive](https://basarat.gitbook.io/typescript/)

**Testing:**
- [Jest Documentation](https://jestjs.io/docs/getting-started)

## 💬 Questions?

- Open a [Discussion](https://github.com/andrii/shiftforge/discussions)
- Join our community (links in README)
- Check existing [Issues](https://github.com/andrii/shiftforge/issues)

## 🙏 Thank You!

Every contribution, no matter how small, helps make ShiftForge better. Thank you for taking the time to contribute!
