# ShiftForge Architecture

This document describes the technical architecture, design decisions, and implementation details of ShiftForge.

## 🏗️ High-Level Architecture

ShiftForge follows a **multi-layer architecture** with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────┐
│                    CLI Layer (Entry Point)               │
│         scan | run | validate | pr | ai-scan | wizard   │
└─────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                   Orchestration Layer                    │
│           AgentOrchestrator | Migrator | Wizard          │
└─────────────────────────────────────────────────────────┘
                            ↓
┌───────────────┬────────────────┬──────────────┬─────────┐
│   Analyzer    │   Transformer  │  Validator   │ PR Gen  │
│  (Static +    │   (AST-based   │  (Test/Lint/ │  (Git + │
│   AI)         │   transforms)  │   Type)      │  AI)    │
└───────────────┴────────────────┴──────────────┴─────────┘
                            ↓
┌─────────────────────────────────────────────────────────┐
│                     External Services                    │
│     Anthropic Claude API | File System | Git | npm      │
└─────────────────────────────────────────────────────────┘
```

## 📦 Core Components

### 1. CLI Layer (`src/cli/`)

**Responsibility**: User interface and command handling

**Commands**:
- `scan` - Static code analysis
- `ai-scan` - AI-powered deep analysis
- `run` - Execute migrations
- `validate` - Run validation checks
- `pr` - Generate pull requests
- `wizard` - Interactive guided migration

**Technology**:
- `commander.js` - CLI framework
- `chalk` - Terminal colors
- `ora` - Loading spinners
- `prompts` - Interactive prompts

**Design Pattern**: Command pattern with each command as a separate handler.

### 2. Core Analysis (`src/core/analyzer/`)

**Responsibility**: Detect project structure, dependencies, and migration opportunities

**Key Features**:
- Language detection (JavaScript, TypeScript, Python, Java)
- Framework version detection (Node.js, React, Express, etc.)
- Dependency analysis from package.json, pom.xml, requirements.txt
- Migration target suggestions based on EOL status

**Algorithm**:
```typescript
1. Read package.json/config files
2. Parse dependencies and versions
3. Check against version database for EOL status
4. Identify applicable migration targets
5. Return analysis report
```

**Data Structure**:
```typescript
interface AnalysisResult {
  language: string;
  frameworkVersion?: {
    name: string;
    current: string;
    latest: string;
    eol: boolean;
  };
  dependencies: Dependency[];
  files: FileInfo[];
  migrationTargets: MigrationTarget[];
}
```

### 3. AI Agent Orchestration (`src/agents/`)

**Responsibility**: Coordinate AI-powered analysis and transformations

**Architecture**: Multi-agent system with specialized roles

**Agents**:

#### Analyzer Agent
- Deep code analysis
- Security vulnerability detection
- Technical debt identification
- Migration opportunity discovery

#### Migrator Agent
- Context-aware code transformations
- Edge case handling
- Comment preservation
- Functionality verification

#### Validator Agent
- Error analysis
- Fix suggestions with confidence ratings
- Root cause explanation

#### PR Generator Agent
- Natural language PR descriptions
- Benefits and risks documentation
- Reviewer checklist generation

**API Integration**:
- Uses Anthropic Claude API (Sonnet 4.5)
- Streaming responses for real-time feedback
- Error handling with fallback strategies
- Rate limiting and cost tracking

**Prompt Engineering**:
```typescript
// Example prompt structure
const prompt = `
You are an expert code migration assistant.

Context:
${codeContext}

Task: Analyze this code for migration to ${target}

Provide:
1. Issues (with severity and location)
2. Migration suggestions (with effort and benefits)
3. Recommendations prioritized by impact
4. Risks with mitigation strategies

Format: JSON
`;
```

### 4. Transformer Engine (`src/core/migrator/`)

**Responsibility**: Execute code transformations using AST manipulation

**Flow**:
```
Input Code → Parser → AST → Transformer → Modified AST → Code Generator → Output
```

**Technology**:
- `ts-morph` - TypeScript AST manipulation
- `jscodeshift` - JavaScript codemods
- `@babel/parser` - JavaScript parsing
- `@babel/traverse` - AST traversal

**Processing Strategy**:
- **Parallel processing**: Process files concurrently (batch size: 10)
- **Error isolation**: Failed transforms don't stop the entire migration
- **Rollback support**: Original files backed up before transformation

**Example Transformation**:
```typescript
// Express → Fastify
function transformRoute(ast: Node) {
  ast.find(j.CallExpression, {
    callee: {
      object: { name: 'app' },
      property: { name: 'get' }
    }
  }).forEach(path => {
    // Transform callback signature
    path.value.arguments[1].params = [
      j.identifier('request'),  // req → request
      j.identifier('reply')     // res → reply
    ];
    
    // Transform response method
    j(path).find(j.CallExpression, {
      callee: {
        object: { name: 'res' },
        property: { name: 'json' }
      }
    }).replaceWith(path => {
      return j.callExpression(
        j.memberExpression(
          j.identifier('reply'),
          j.identifier('send')
        ),
        path.value.arguments
      );
    });
  });
}
```

### 5. Validation Engine (`src/core/validator/`)

**Responsibility**: Verify migrations don't break functionality

**Validation Stages**:

1. **Test Execution**
   - Detect test framework (Jest, Mocha, pytest, JUnit)
   - Run test suite
   - Parse results for failures

2. **Linting**
   - Detect linter (ESLint, TSLint, pylint)
   - Run linter
   - Collect warnings and errors

3. **Type Checking**
   - Run TypeScript compiler (`tsc --noEmit`)
   - Collect type errors

**Auto-Fix Strategy**:
```
1. Run validation
2. If errors found:
   a. Send errors to AI agent
   b. Get fix suggestions
   c. Apply fixes
   d. Re-run validation
3. Repeat up to 3 times
4. If still failing, report to user
```

**Exit Codes**:
- 0: All validations passed
- 1: Tests failed
- 2: Linting failed
- 3: Type checking failed

### 6. PR Generator (`src/core/pr-generator/`)

**Responsibility**: Create Git branches and PR descriptions

**Workflow**:
```
1. Create new branch: migrate/{target}-{timestamp}
2. Stage changed files
3. Generate AI-powered commit message
4. Commit changes
5. Generate PR description with:
   - Summary of changes
   - Benefits and risks
   - Migration steps taken
   - Reviewer checklist
6. Optionally push to remote
```

**PR Template Structure**:
```markdown
# Migration to {target}

## Summary
{AI-generated summary}

## Changes Made
- {change 1}
- {change 2}

## Benefits
- {benefit 1}
- {benefit 2}

## Risks & Mitigation
- {risk 1}: {mitigation}

## Testing
- [x] Unit tests pass
- [x] Linting passes
- [x] Type checking passes

## Reviewer Checklist
- [ ] Review migration approach
- [ ] Check edge cases
- [ ] Verify test coverage
```

### 7. MCP Server (`src/server/`)

**Responsibility**: Expose ShiftForge as a REST API

**Endpoints**:

| Method | Path | Description |
|--------|------|-------------|
| POST | `/analyze` | Analyze project |
| POST | `/suggest` | Get migration suggestions |
| POST | `/migrate` | Execute migration |
| POST | `/validate` | Validate project |

**Technology**:
- Express.js server
- JSON request/response
- CORS enabled for local development

**Example Request**:
```bash
curl -X POST http://localhost:3000/migrate \
  -H "Content-Type: application/json" \
  -d '{
    "projectPath": "/path/to/project",
    "target": "node20",
    "dryRun": true,
    "autoFix": false
  }'
```

## 🧩 Design Patterns

### 1. Strategy Pattern
Transformers implement a common interface, allowing dynamic selection:
```typescript
interface Transformer {
  name: string;
  targetVersion: string;
  transform(code: string): Promise<string>;
}
```

### 2. Pipeline Pattern
Migrations flow through stages: Analyze → Transform → Validate → PR

### 3. Observer Pattern
CLI uses spinners and progress bars to observe long-running operations

### 4. Factory Pattern
Transformer registry creates appropriate transformer based on migration target

### 5. Command Pattern
Each CLI command is a separate command handler

## 🔐 Security Considerations

### API Key Management
- Never log API keys
- Load from environment variables or .env
- Warn if keys are committed to Git

### Code Execution
- Transformations are static AST manipulations
- No `eval()` or dynamic code execution
- User code is never executed during analysis

### File System Access
- Only read/write within specified project directory
- Backup files before overwriting
- Validate file paths to prevent directory traversal

## ⚡ Performance Optimizations

### 1. Parallel Processing
- Process files concurrently (batch size: 10)
- 70-80% faster than sequential processing

### 2. Incremental Analysis
- Cache analysis results
- Only re-analyze changed files

### 3. Lazy Loading
- Load transformers on-demand
- Don't parse AST for files that won't be transformed

### 4. Streaming
- Stream file reads for large files
- Don't load entire codebase into memory

## 📊 Data Flow

### AI-Scan Command Flow:
```
1. User runs: shiftforge ai-scan --path ./project
2. CLI validates path and API key
3. Analyzer scans project:
   - Read package.json
   - Detect framework versions
   - List source files
4. Analyzer selects representative files (first 5)
5. Read code samples (max 4KB total)
6. Send to Claude API with prompt
7. Parse AI response (JSON)
8. Format and display:
   - Issues with severity
   - Migration suggestions with effort
   - Recommendations prioritized
   - Risks with mitigation
9. Optionally save to JSON file
```

### Run Command Flow:
```
1. User runs: shiftforge run --target node20 --auto-fix
2. Scan project (get analysis)
3. Select appropriate transformer (NodeVersionTransformer)
4. For each file in parallel:
   a. Read file
   b. Parse to AST
   c. Apply transformations
   d. Generate code from AST
   e. Write back to disk
5. Run validator:
   a. Run tests
   b. Run linter
   c. Run type checker
6. If --auto-fix and errors:
   a. Send errors to AI
   b. Get fix suggestions
   c. Apply fixes
   d. Re-validate (max 3 attempts)
7. Report results
```

## 🧪 Testing Strategy

### Unit Tests
- Test individual transformers in isolation
- Mock file system and external APIs
- Test edge cases (empty files, syntax errors)

### Integration Tests
- Test complete migration workflows
- Use example projects in `examples/`
- Verify end-to-end functionality

### Example Test:
```typescript
describe('NodeVersionTransformer', () => {
  it('replaces deprecated Buffer constructor', async () => {
    const input = 'const buf = new Buffer(10);';
    const transformer = new NodeVersionTransformer();
    const result = await transformer.transform(input);
    expect(result).toContain('Buffer.alloc(10)');
  });
});
```

## 🔮 Future Architecture Enhancements

1. **Plugin System**: Allow custom transformers via config
2. **Incremental Migrations**: Migrate one module at a time
3. **Rollback Support**: Automated rollback on validation failure
4. **Caching Layer**: Redis for analysis results
5. **Distributed Processing**: Process large codebases across multiple machines
6. **WebSocket Support**: Real-time progress updates in MCP server
7. **Database Integration**: Store migration history and metrics

## 📚 Key Dependencies

| Dependency | Purpose | Version |
|------------|---------|---------|
| typescript | Language | 5.3.3 |
| ts-morph | TypeScript AST | 21.0.1 |
| jscodeshift | JavaScript AST | 0.15.1 |
| @babel/parser | Parsing | 7.23.9 |
| @anthropic-ai/sdk | AI integration | 0.20.0 |
| commander | CLI framework | 11.1.0 |
| simple-git | Git operations | 3.22.0 |
| express | HTTP server | 4.18.2 |
| jest | Testing | 29.7.0 |

## 🔗 References

- [AST Explorer](https://astexplorer.net/) - Visualize AST
- [ts-morph Documentation](https://ts-morph.com/)
- [jscodeshift Guide](https://github.com/facebook/jscodeshift)
- [Anthropic Claude API Docs](https://docs.anthropic.com/)
- [Conventional Commits](https://www.conventionalcommits.org/)

---

**Last Updated**: 2025-11-19  
**Maintainer**: Andrii
