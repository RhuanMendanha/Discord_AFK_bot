# Discord AFK Bot

## Overview

This is a Discord bot that automatically manages inactive users in voice channels. The bot monitors users who are muted or deafened and moves them to a designated AFK channel after a configurable timeout period (default 10 minutes). It includes health monitoring capabilities through a built-in web server and supports multiple Discord servers simultaneously.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Core Application Structure
- **Single-file architecture**: Main application logic contained in `index.js`
- **Timer-based system**: Uses JavaScript's `Map` data structure to track individual user timers
- **Event-driven design**: Responds to Discord voice state changes in real-time

### Bot Framework Integration
- **Discord.js v14**: Modern Discord API wrapper with gateway intents for efficient resource usage
- **Minimal intent configuration**: Only requests `Guilds` and `GuildVoiceStates` permissions to reduce overhead
- **Voice state monitoring**: Tracks user mute/deaf status and channel movements

### Health Monitoring System
- **Express web server**: Lightweight HTTP server for uptime monitoring
- **Multiple health endpoints**: Root endpoint for basic status, dedicated `/health` endpoint for detailed metrics
- **Bot status reporting**: Provides real-time information about bot connectivity and active timers

### Memory Management
- **Timer lifecycle management**: Automatically clears timers when users disconnect or become active
- **Map-based storage**: Efficient key-value storage for user timers with automatic cleanup
- **Memory leak prevention**: Proper disposal of timers to prevent resource accumulation

### Configuration Management
- **Environment variable driven**: All key settings (token, channel ID, timeout) configurable via environment variables
- **Fallback defaults**: Provides sensible defaults when environment variables are not set
- **Runtime flexibility**: Timeout can be adjusted without code changes

## External Dependencies

### Primary Dependencies
- **discord.js (v14.21.0)**: Official Discord API library for bot functionality
- **express (v5.1.0)**: Web framework for health monitoring endpoints

### Platform Integration
- **Discord Developer Portal**: Requires bot token and proper permissions setup
- **Voice channel permissions**: Needs `View Channels`, `Move Members`, and `Connect` permissions
- **Multi-guild support**: Designed to work across multiple Discord servers

### Hosting Requirements
- **Web server capability**: Requires ability to bind to configurable port (default 8000)
- **Persistent process**: Needs continuous runtime to maintain timer state
- **Environment variable support**: Requires platform support for configuration variables