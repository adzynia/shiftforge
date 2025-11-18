# 🚀 ShiftForge Quick Start Guide

Get started with ShiftForge in 5 minutes!

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Build the Project

```bash
npm run build
```

## Step 3: Try It Out!

### Option A: Test on Example Project

```bash
# Analyze the example Express app
npm run dev -- scan --path ./examples/express-app

# Preview Express → Fastify migration
npm run dev -- run --path ./examples/express-app --target fastify --dry-run
```

### Option B: Test on Your Own Project

```bash
# Navigate to your project directory
cd /path/to/your/project

# Run ShiftForge from the shiftforge directory
node /path/to/shiftforge/dist/cli/index.js scan

# Or link globally
cd /path/to/shiftforge
npm link

# Then use from anywhere
cd /path/to/your/project
shiftforge scan
```

## Step 4: Run Your First Migration

```bash
# Dry run (no changes made)
shiftforge run --target node20 --dry-run

# Real migration
shiftforge run --target node20

# With validation
shiftforge run --target react19 --auto-fix
```

## Step 5: Create a Pull Request

```bash
shiftforge pr --title "Upgrade to Node 20" --push
```

## 🌐 Start the MCP Server

```bash
npm run server

# Test the API
curl -X POST http://localhost:3000/analyze \
  -H "Content-Type: application/json" \
  -d '{"projectPath": "./examples/express-app"}'
```

## 📝 Common Commands

```bash
# Analyze project
shiftforge scan

# List available migrations
shiftforge scan --output analysis.json

# Migrate with dry run
shiftforge run --target <target> --dry-run

# Migrate and validate
shiftforge run --target <target> --auto-fix

# Validate current state
shiftforge validate

# Create PR
shiftforge pr --title "Migration" --push
```

## 🎯 Supported Targets

- `node20` - Migrate to Node.js 20
- `react19` - Upgrade to React 19
- `fastify` - Migrate from Express to Fastify

## ❓ Troubleshooting

### "Command not found: shiftforge"

Run `npm link` in the shiftforge directory first.

### Build errors

Make sure you're using Node.js >= 18:
```bash
node --version
```

### Migration not found

Run `shiftforge scan` first to see available migration targets for your project.

## 📚 Next Steps

- Read the full [README.md](./README.md)
- Check the [examples/](./examples/) directory
- Explore the [src/transformers/](./src/transformers/) for transformation logic
- Add your own custom migrations!

## 🤝 Need Help?

- Open an issue on GitHub
- Check the documentation
- Join our discussions

Happy migrating! 🎉
