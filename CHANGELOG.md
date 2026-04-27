# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-04-27

### Added
- Initial release
- REST API wrapper for @whiskeysockets/baileys
- Standalone CLI server mode (`npx baileys-rest`)
- Embedded mode for Node.js applications
- Optional baileys-antiban integration
- Auth endpoints: QR code, pairing code, status, logout
- Message endpoints: text, image, document
- Group endpoints: list, metadata, send messages
- Webhook management (basic in-memory storage)
- Health check endpoint
- API key authentication
- CORS support
- Graceful shutdown handling
- TypeScript strict mode
- Comprehensive test suite
