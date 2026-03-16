# Discord AFK Bot

A Discord bot that automatically moves inactive users to a designated AFK channel after a specified period of inactivity.

## Features

- **Automatic AFK Detection**: Monitors users who are muted or deafened in voice channels
- **Configurable Timeout**: Default 10 minutes, customizable via environment variables
- **Smart Timer Management**: Resets timers when users become active or change channels
- **Memory Efficient**: Proper cleanup of timers to prevent memory leaks
- **Error Handling**: Comprehensive error handling for permission issues and edge cases
- **Health Monitoring**: Built-in web server for uptime monitoring and health checks
- **Multi-Guild Support**: Works across multiple Discord servers simultaneously

## Setup Instructions

 - node index.js to start the bot

### 1. Discord Bot Setup

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application and bot
3. Copy the bot token
4. Invite the bot to your server with the following permissions:
   - `View Channels`
   - `Move Members`
   - `Connect` (to voice channels)

### 2. Environment Variables

Set the following environment variables:

```bash
TOKEN=your_discord_bot_token_here
AFK_CHANNEL_ID=your_afk_channel_id_here
TIMEOUT_MINUTES=10
