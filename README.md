# 🔨 ShiftForge

**Autonomous Code Migration Assistant** - Analyze, transform, and migrate codebases automatically with AI-powered agents.

ShiftForge is a CLI tool and local service that automatically generates migration pull requests for framework upgrades, runtime updates, and library migrations.

## ✨ Features

- 🔍 **Static Code Analysis** - Detect framework versions, dependencies, and migration opportunities
- 🤖 **Multi-Agent Pipeline** - Analyzer, Migrator, Validator, and PR Generator agents work together
- 🎯 **AST-Based Transformations** - Precise code modifications using Abstract Syntax Trees
- ✅ **Automated Validation** - Run tests, lints, and type checks with iterative repair
- 📦 **PR Generation** - Create migration branches with detailed pull request descriptions
- 🌐 **MCP Server** - Optional REST API for editor integrations

## 🚀 Supported Migrations

- **Node.js** - Node 14/16/18 → Node 20
- **React** - React 17/18 → React 19
- **Express → Fastify** - Framework migration with API transformations
- *More coming soon!*

## 📋 Prerequisites

- Node.js >= 18.0.0
- npm, yarn, or pnpm
- Git repository

## 🛠️ Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/shiftforge.git
cd shiftforge

# Install dependencies
npm install

# Build the project
npm run build

# Link globally (optional)
npm link
```

## 📖 Usage

### CLI Commands

#### 1. **Scan** - Analyze your codebase

```bash
shiftforge scan

# Scan specific directory
shiftforge scan --path ./my-project

# Save analysis to file
shiftforge scan --output analysis.json
```

#### 2. **Run** - Execute a migration

```bash
# Run migration
shiftforge run --target node20

# Dry run (preview changes)
shiftforge run --target react19 --dry-run

# Auto-fix validation issues
shiftforge run --target fastify --auto-fix
```

#### 3. **Validate** - Check for issues

```bash
# Run all checks
shiftforge validate

# Attempt auto-fix
shiftforge validate --fix
```

#### 4. **PR** - Generate pull request

```bash
# Create PR branch
shiftforge pr --title "Migrate to Node 20"

# Push to remote
shiftforge pr --title "Upgrade React to 19" --push
```

### MCP Server

Start the REST API server:

```bash
npm run server
```

Server runs on `http://localhost:3000`

#### API Endpoints

**POST /analyze** - Analyze a project
```bash
curl -X POST http://localhost:3000/analyze \
  -H "Content-Type: application/json" \
  -d '{"projectPath": "/path/to/project"}'
```

**POST /suggest** - Get migration suggestions
```bash
curl -X POST http://localhost:3000/suggest \
  -H "Content-Type: application/json" \
  -d '{"projectPath": "/path/to/project"}'
```

**POST /migrate** - Run migration
```bash
curl -X POST http://localhost:3000/migrate \
  -H "Content-Type: application/json" \
  -d '{
    "projectPath": "/path/to/project",
    "target": "node20",
    "dryRun": true
  }'
```

**POST /validate** - Validate project
```bash
curl -X POST http://localhost:3000/validate \
  -H "Content-Type: application/json" \
  -d '{"projectPath": "/path/to/project"}'
```

## 📚 Examples

### Example 1: Migrate Express to Fastify

```bash
# 1. Analyze the project
shiftforge scan

# 2. Preview the migration
shiftforge run --target fastify --dry-run

# 3. Execute the migration
shiftforge run --target fastify

# 4. Validate the changes
shiftforge validate

# 5. Create a PR
shiftforge pr --title "Migrate from Express to Fastify" --push
```

**Before:**
```javascript
const express = require('express');
const app = express();

app.get('/hello', (req, res) => {
  res.json({ message: 'Hello World' });
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

**After:**
```javascript
const fastify = require('fastify');
const app = Fastify({ logger: true });

app.get('/hello', (request, reply) => {
  reply.send({ message: 'Hello World' });
});

app.listen({ port: 3000 }, (err, address) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
  console.log('Server running on port 3000');
});
```

### Example 2: Upgrade to Node 20

```bash
shiftforge run --target node20
```

**Transformations:**
- ✅ Updates `package.json` engines field
- ✅ Replaces `new Buffer()` with `Buffer.from()`
- ✅ Flags deprecated APIs for manual review
- ✅ Updates documentation

### Example 3: Migrate React to v19

```bash
shiftforge run --target react19 --auto-fix
```

**Transformations:**
- ✅ Updates React and ReactDOM imports
- ✅ Replaces `ReactDOM.render()` with `createRoot()`
- ✅ Removes unnecessary React imports (new JSX transform)
- ✅ Updates deprecated lifecycle methods
- ✅ Replaces string refs with callback refs

## 🏗️ Architecture

```
shiftforge/
├── src/
│   ├── cli/              # CLI commands (scan, run, validate, pr)
│   ├── core/
│   │   ├── analyzer/     # Static analysis engine
│   │   ├── migrator/     # Code transformation engine
│   │   ├── validator/    # Test/lint/type validation
│   │   └── pr-generator/ # Git & PR creation
│   ├── agents/           # LLM agent orchestration (future)
│   ├── transformers/     # Language-specific transforms
│   │   ├── javascript/   # Express→Fastify, Node, React
│   │   ├── typescript/   # TypeScript-specific
│   │   └── java/         # Java migrations (future)
│   ├── server/           # MCP REST API server
│   └── types/            # TypeScript type definitions
├── migrations/           # Migration configurations
└── examples/             # Example projects
```

## 🔧 Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test

# Lint code
npm run lint

# Type check
npm run typecheck

# Build
npm run build
```

## 🎯 Roadmap

- [ ] **LLM Integration** - Claude/GPT-4 for intelligent transformations
- [ ] **More Migrations**
  - [ ] Python 2 → Python 3
  - [ ] Java 8 → Java 17
  - [ ] Vue 2 → Vue 3
  - [ ] Webpack → Vite
- [ ] **GitHub Actions Integration** - Automated PR creation
- [ ] **VS Code Extension** - Editor integration
- [ ] **Multi-file Refactoring** - Complex cross-file changes
- [ ] **Custom Migration Rules** - User-defined transformations
- [ ] **Rollback Support** - Automated rollback on failures

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details

## 🙏 Acknowledgments

- Built with TypeScript, Commander.js, and ts-morph
- Inspired by codemods and automated refactoring tools
- Powered by AST transformations for precise code changes

## 📞 Support

- 🐛 [Report Issues](https://github.com/yourusername/shiftforge/issues)
- 💬 [Discussions](https://github.com/yourusername/shiftforge/discussions)
- 📧 Email: support@shiftforge.dev

---

**Made with ❤️ by the ShiftForge team**
