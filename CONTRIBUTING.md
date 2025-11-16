# Contributing to SynthoraAI Crawler

Thank you for your interest in contributing to SynthoraAI Crawler! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct. Please be respectful and constructive in all interactions.

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in [Issues](https://github.com/SynthoraAI-AI-News-Content-Curator/Crawler/issues)
2. If not, create a new issue with:
   - Clear description of the bug
   - Steps to reproduce
   - Expected vs actual behavior
   - Environment details (OS, Node.js version, etc.)
   - Relevant logs or screenshots

### Suggesting Features

1. Check existing feature requests
2. Create a new issue with:
   - Clear description of the feature
   - Use cases and benefits
   - Possible implementation approach

### Pull Requests

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make your changes
4. Write or update tests
5. Run tests: `npm test`
6. Run linting: `npm run lint`
7. Format code: `npm run format`
8. Commit with descriptive messages
9. Push to your fork
10. Create a Pull Request

## Development Setup

```bash
# Fork and clone the repo
git clone https://github.com/YOUR_USERNAME/Crawler.git
cd Crawler

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your credentials

# Run in development
npm run dev
```

## Coding Standards

### TypeScript/JavaScript

- Use TypeScript for new code
- Follow existing code style
- Use meaningful variable names
- Add comments for complex logic
- Write tests for new features

### Python

- Follow PEP 8 style guide
- Use type hints
- Write docstrings
- Add tests for new functionality

### Git Commits

Follow conventional commits:

```
feat: add new feature
fix: fix bug
docs: update documentation
style: format code
refactor: refactor code
test: add tests
chore: update dependencies
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run specific test
npm test -- path/to/test

# Run with coverage
npm run test:coverage
```

### Writing Tests

- Write unit tests for utilities
- Write integration tests for API endpoints
- Aim for >70% code coverage
- Mock external dependencies

## Documentation

- Update README.md for user-facing changes
- Add inline comments for complex code
- Update API documentation
- Include examples in docstrings

## Review Process

1. All PRs require review
2. Address feedback promptly
3. Keep PRs focused and small
4. Ensure CI passes
5. Maintain code quality

## Questions?

- Open an issue for questions
- Email: hoangson091104@gmail.com
- Check existing documentation

Thank you for contributing! 🚀
