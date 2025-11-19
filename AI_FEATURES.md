# 🤖 AI-Powered Features with Claude

ShiftForge now includes intelligent code analysis powered by **Claude Sonnet 4.5** (the latest and most advanced model)!

## ✨ What AI Can Do

**Powered by Claude Sonnet 4.5** - Released September 2025, this is Anthropic's most advanced model with:
- 🧠 Improved code reasoning and understanding
- 🎯 More accurate migration suggestions  
- 🔍 Better security vulnerability detection
- ⚡ Faster response times than previous versions
- 📊 Same pricing, better intelligence

### 1. **Deep Code Analysis** 🔍
- Identify technical debt and deprecated patterns
- Detect security vulnerabilities
- Find performance bottlenecks
- Suggest modern alternatives
- Explain *why* migrations are needed

### 2. **Intelligent Transformations** 🔄
- Context-aware code rewriting
- Maintains functionality while modernizing
- Adds explanatory comments
- Handles edge cases automatically

### 3. **Smart Error Fixing** 🛠️
- Analyzes test/lint/type errors
- Suggests specific fixes with confidence ratings
- Explains root causes
- Provides step-by-step solutions

### 4. **Natural Language PRs** 📝
- Generates comprehensive PR descriptions
- Explains benefits and risks
- Creates reviewer checklists
- Professional markdown formatting

---

## 🚀 Setup (5 minutes)

### Step 1: Get API Key

1. Go to https://console.anthropic.com
2. Sign up or log in
3. Navigate to **API Keys**
4. Click **Create Key**
5. Copy your API key

### Step 2: Set Environment Variable

**Option A: For current session**
```bash
export ANTHROPIC_API_KEY=sk-ant-api03-...your-key...
```

**Option B: Permanent (recommended)**
```bash
# Add to your shell profile (~/.zshrc or ~/.bash_profile)
echo 'export ANTHROPIC_API_KEY=sk-ant-api03-...your-key...' >> ~/.zshrc
source ~/.zshrc
```

**Option C: Using .env file**
```bash
cd /Users/andrii/code/shiftforge
echo "ANTHROPIC_API_KEY=sk-ant-api03-...your-key..." > .env
```

### Step 3: Verify Setup

```bash
echo $ANTHROPIC_API_KEY
# Should print your API key
```

---

## 📖 Usage

### AI-Powered Code Analysis

Get deep insights about your codebase:

```bash
# Analyze a project with AI
node dist/cli/index.js ai-scan --path ./examples/express-app

# Save full report to file
node dist/cli/index.js ai-scan --path /path/to/project --output ai-report.json
```

**What you'll see:**
- 📊 Project overview (language, dependencies, framework)
- 🔍 AI-detected issues (deprecated code, security, performance)
- 🎯 AI-suggested migrations (with reasons and benefits)
- 💡 Smart recommendations
- ⚠️  Potential risks
- 📋 Actionable next steps

**Sample Output:**
```
🤖 AI-Powered Analysis with Claude

✔ AI Analysis complete! 🎉

📊 Project Overview

Language: javascript
Dependencies: 1
Files analyzed: 1
Framework: node 14.

🔍 AI-Detected Issues:

1. HIGH - deprecated
   Using deprecated Buffer constructor which will be removed
   Location: server.js:15

2. MEDIUM - security
   Express version has known vulnerabilities
   Location: package.json

🎯 AI-Suggested Migrations:

1. Node 14 → Node 20
   Reason: Node 14 is end-of-life, security updates stopped
   Effort: medium
   Benefits:
     • Latest security patches
     • Better performance with V8 updates
     • Access to modern JavaScript features

2. Express → Fastify
   Reason: 3x better performance, modern TypeScript support
   Effort: high
   Benefits:
     • Faster response times
     • Built-in schema validation
     • Better async/await support

💡 AI Recommendations:

1. Update to Node 20 LTS immediately for security
2. Consider migration to Fastify for performance
3. Add TypeScript for better type safety

⚠️  Potential Risks:

1. Breaking changes in Node 20 may affect dependencies
2. Express middleware won't work with Fastify

📋 Next Steps:

1. Update to Node 20 LTS immediately for security
2. Run tests after upgrade
3. Review deprecation warnings

✨ Analysis complete!

Powered by Claude Sonnet 4.5
```

---

## 🔥 Real-World Examples

### Example 1: Analyze Open Source Project

```bash
# Clone a project
git clone https://github.com/expressjs/express /tmp/express-test
cd /tmp/express-test

# Run AI analysis
shiftforge ai-scan --path . --output analysis.json

# Review the AI insights
cat analysis.json | jq '.aiAnalysis'
```

### Example 2: Get Migration Advice

```bash
# Your outdated project
shiftforge ai-scan --path ~/projects/my-old-app

# AI will tell you:
# - What's outdated
# - What to upgrade to
# - Why it matters
# - How much effort
# - Specific benefits
```

### Example 3: Debug Migration Errors

```typescript
// In your code
import { AgentOrchestrator } from './agents';

const orchestrator = new AgentOrchestrator();

// After migration, got errors?
const errors = [
  "TypeError: app.listen is not a function",
  "ReferenceError: express is not defined"
];

const codeContext = `
const fastify = require('fastify');
const app = fastify();
app.listen(3000);
`;

const fixes = await orchestrator.validateWithAI(errors, codeContext);

console.log(fixes.data.fixes);
// AI suggests specific fixes with explanations!
```

---

## 💰 Cost & Rate Limits

**Claude Sonnet 4.5 Pricing:**
- Input: $3 per million tokens (~750K words)
- Output: $15 per million tokens
- Same pricing as previous Sonnet versions but with better intelligence!

**Typical Usage:**
- One `ai-scan`: ~2000 tokens = $0.006 (less than 1 cent)
- 100 scans: ~$0.60
- 1000 scans: ~$6

**Rate Limits:**
- Free tier: 5 requests/min
- Paid tier: 50 requests/min (Tier 1)
- Enterprise: Custom limits

**You get plenty of free credits to start!**

---

## 🎯 When to Use AI Features

### ✅ Use AI When:
- Analyzing unfamiliar codebases
- Planning complex migrations
- Need to understand "why" something should change
- Want personalized recommendations
- Debugging migration errors
- Writing PR descriptions

### ❌ Don't Need AI For:
- Basic version detection (regular `scan` is faster)
- Simple one-file changes
- Well-documented migrations
- When you know exactly what to do

---

## 🔒 Privacy & Security

**What AI sees:**
- First ~5 files of your project (max 4KB)
- Error messages you provide
- Basic project metadata

**What AI doesn't see:**
- Your full codebase
- Secrets or credentials (filtered out)
- Other projects
- Historical data

**Data retention:**
- Anthropic: 30 days for abuse monitoring
- Then permanently deleted
- Not used for model training

---

## 🐛 Troubleshooting

### "API key not provided"
```bash
# Check if set
echo $ANTHROPIC_API_KEY

# If empty, set it
export ANTHROPIC_API_KEY=your_key_here
```

### "Rate limit exceeded"
Wait 60 seconds or upgrade your Anthropic tier.

### "Analysis failed"
- Check internet connection
- Verify API key is valid
- Try with smaller project first

### AI suggestions seem off
AI analyzes limited code samples. For better results:
- Ensure key files are in first 5 files alphabetically
- Use regular `scan` + manual review for simple cases

---

## 📚 API Reference

### AgentOrchestrator Class

```typescript
import { AgentOrchestrator } from './agents';

const orchestrator = new AgentOrchestrator(apiKey?);
```

#### `analyzeWithAI(codeContext, existingAnalysis)`
Deep code analysis with migration suggestions.

**Returns:**
```typescript
{
  agent: 'analyzer',
  status: 'success' | 'failure',
  data: {
    issues: Array<{type, description, location, severity}>,
    migrations: Array<{from, to, reason, effort, benefits}>,
    recommendations: string[],
    risks: string[]
  },
  message: string,
  nextSteps: string[]
}
```

#### `migrateWithAI(code, migrationTarget)`
Intelligent code transformation.

#### `validateWithAI(errors, codeContext)`
Error analysis and fix suggestions.

#### `generatePRWithAI(changes, migrationTarget)`
PR description generation.

---

## 🎓 Best Practices

1. **Start with ai-scan** - Get AI insights before migrating
2. **Review AI suggestions** - AI is smart but not perfect
3. **Test AI fixes** - Always run tests after applying AI suggestions
4. **Use for learning** - AI explanations help you understand *why*
5. **Combine with regular tools** - Use AI for insights, regular tools for execution

---

## 🚀 Next Steps

1. **Try it now:**
   ```bash
   shiftforge ai-scan --path ./examples/express-app
   ```

2. **Analyze your project:**
   ```bash
   shiftforge ai-scan --path ~/my-project --output report.json
   ```

3. **Read the recommendations** and decide what to migrate

4. **Run the migration:**
   ```bash
   shiftforge run --target node20
   ```

---

## 💡 Tips & Tricks

**Get better AI insights:**
- Make sure package.json is present
- Include representative code files
- Provide specific context for errors

**Save money:**
- Use regular `scan` for quick checks
- Use `ai-scan` for deep analysis
- Cache reports locally

**Integrate into workflow:**
```bash
# Weekly AI audit
shiftforge ai-scan --output weekly-audit.json
git add weekly-audit.json
git commit -m "Weekly AI code audit"
```

---

## 📞 Support

**Issues with AI features?**
- Check AI_FEATURES.md (this file)
- Review .env.example
- Open GitHub issue with "[AI]" prefix

**Want more AI features?**
Let us know what would help!

---

**Powered by Claude Sonnet 4.5** 🤖✨
*The latest and smartest AI for code understanding*

### Model Configuration

Want to use a different model?

```bash
# Use latest Sonnet 4.5 (default)
export CLAUDE_MODEL=claude-sonnet-4-5-20250929

# Use previous Sonnet 3.5 (more stable)
export CLAUDE_MODEL=claude-3-5-sonnet-20241022

# Use Haiku (faster, cheaper)
export CLAUDE_MODEL=claude-3-5-haiku-20241022
```
