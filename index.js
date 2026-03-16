// Discord AFK Bot - Automatically moves inactive users to AFK channel
const { Client, GatewayIntentBits } = require("discord.js");
const express = require("express");

// Initialize Express app for health checks and uptime
const app = express();

// Discord client configuration with necessary intents
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

// Configuration constants
const AFK_CHANNEL_ID = process.env.AFK_CHANNEL_ID || "900773352585699328"; // AFK channel ID from environment or default
const TIMEOUT_MS = parseInt(process.env.TIMEOUT_MINUTES || "10") * 60 * 1000; // Timeout in minutes converted to milliseconds
const PORT = process.env.PORT || 5000; // Server port

// Timer management system to track user AFK status
let timers = new Map();

// Health check endpoint for monitoring and keeping bot alive
app.get("/", (req, res) => {
  const botStatus = client.isReady() ? "Online ✅" : "Offline ❌";
  const activeTimers = timers.size;
  
  res.json({
    status: "Bot Active",
    bot: botStatus,
    activeTimers: activeTimers,
    timestamp: new Date().toISOString()
  });
});

// Additional health endpoint for detailed status
app.get("/health", (req, res) => {
  res.json({
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    botReady: client.isReady(),
    guilds: client.guilds.cache.size,
    activeTimers: timers.size
  });
});

// Start web server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🌐 Web server running on port ${PORT}`);
});

// Bot ready event - fired when bot successfully connects
client.once("ready", () => {
  console.log(`🤖 Discord bot connected as ${client.user.tag}`);
  console.log(`📋 Monitoring ${client.guilds.cache.size} server(s)`);
  console.log(`⏱️ AFK timeout set to ${TIMEOUT_MS / 1000 / 60} minutes`);
  console.log(`📍 AFK Channel ID: ${AFK_CHANNEL_ID}`);
});

// Voice state update handler - monitors user voice activity
client.on("voiceStateUpdate", (oldState, newState) => {
  const member = newState.member;
  
  // User left voice channel completely
  if (!newState.channelId) {
    clearUserTimer(member.id);
    return;
  }
  
  // User joined a new channel or switched channels
  if (!oldState.channelId || oldState.channelId !== newState.channelId) {
    console.log(`👤 ${member.user.tag} joined/switched to channel: ${newState.channel?.name || 'Unknown'}`);
    
    // Don't start timer if user is in AFK channel
    if (newState.channelId === AFK_CHANNEL_ID) {
      clearUserTimer(member.id);
      return;
    }
    
    // Check if user is already muted/deafened when joining
    if (newState.selfMute || newState.selfDeaf) {
      startAfkTimer(member);
    } else {
      clearUserTimer(member.id);
    }
    return;
  }
  
  // User changed mute/deaf status in same channel
  if (oldState.selfMute !== newState.selfMute || oldState.selfDeaf !== newState.selfDeaf) {
    // User unmuted and undeafened - clear timer
    if (!newState.selfMute && !newState.selfDeaf) {
      console.log(`🔊 ${member.user.tag} is now active (unmuted/undeafened)`);
      clearUserTimer(member.id);
    } 
    // User muted or deafened - start/restart timer
    else {
      const status = [];
      if (newState.selfMute) status.push("muted");
      if (newState.selfDeaf) status.push("deafened");
      console.log(`🔇 ${member.user.tag} is now ${status.join(" and ")}`);
      
      // Don't start timer if user is already in AFK channel
      if (newState.channelId !== AFK_CHANNEL_ID) {
        startAfkTimer(member);
      }
    }
  }
});

/**
 * Starts or restarts the AFK timer for a member
 * @param {GuildMember} member - The Discord guild member
 */
function startAfkTimer(member) {
  // Clear existing timer if present
  clearUserTimer(member.id);
  
  console.log(`⏰ Starting AFK timer for ${member.user.tag} (${TIMEOUT_MS / 1000 / 60} minutes)`);
  
  // Create new timer
  const timer = setTimeout(async () => {
    await handleAfkTimeout(member);
  }, TIMEOUT_MS);
  
  // Store timer reference
  timers.set(member.id, timer);
}

/**
 * Clears the AFK timer for a user
 * @param {string} userId - The Discord user ID
 */
function clearUserTimer(userId) {
  if (timers.has(userId)) {
    clearTimeout(timers.get(userId));
    timers.delete(userId);
    console.log(`⏹️ Cleared AFK timer for user ID: ${userId}`);
  }
}

/**
 * Handles AFK timeout - moves user to AFK channel
 * @param {GuildMember} member - The Discord guild member
 */
async function handleAfkTimeout(member) {
  try {
    // Get current voice state
    const voiceState = member.voice;
    
    // Verify user is still in voice and not already in AFK channel
    if (!voiceState.channelId) {
      console.log(`❌ ${member.user.tag} is no longer in voice - timer expired but user left`);
      timers.delete(member.id);
      return;
    }
    
    if (voiceState.channelId === AFK_CHANNEL_ID) {
      console.log(`❌ ${member.user.tag} is already in AFK channel`);
      timers.delete(member.id);
      return;
    }
    
    // Check if user is still muted/deafened
    if (!voiceState.selfMute && !voiceState.selfDeaf) {
      console.log(`❌ ${member.user.tag} became active before timeout - not moving`);
      timers.delete(member.id);
      return;
    }
    
    // Move user to AFK channel
    const currentChannel = voiceState.channel?.name || 'Unknown';
    await member.voice.setChannel(AFK_CHANNEL_ID);
    
    console.log(`✅ ${member.user.tag} moved to AFK channel after ${TIMEOUT_MS / 1000 / 60} minutes of inactivity (from: ${currentChannel})`);
    
    // Clean up timer
    timers.delete(member.id);
    
  } catch (error) {
    console.error(`❌ Error moving ${member.user.tag} to AFK channel:`, error.message);
    
    // Common error handling
    if (error.code === 50013) {
      console.error(`🚫 Missing permissions to move ${member.user.tag}`);
    } else if (error.code === 10003) {
      console.error(`🚫 AFK channel not found (ID: ${AFK_CHANNEL_ID})`);
    }
    
    // Clean up timer even on error
    timers.delete(member.id);
  }
}

// Error handling for uncaught exceptions
process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('🚨 Uncaught Exception:', error);
  process.exit(1);
});

// Graceful shutdown handling
process.on('SIGINT', () => {
  console.log('🛑 Received SIGINT, shutting down gracefully...');
  
  // Clear all active timers
  for (const [userId, timer] of timers) {
    clearTimeout(timer);
  }
  timers.clear();
  
  // Destroy Discord client
  client.destroy();
  
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('🛑 Received SIGTERM, shutting down gracefully...');
  
  // Clear all active timers
  for (const [userId, timer] of timers) {
    clearTimeout(timer);
  }
  timers.clear();
  
  // Destroy Discord client
  client.destroy();
  
  process.exit(0);
});

// Login to Discord using bot token from environment variables
const BOT_TOKEN = "MTQwNjcwNTQzNjY3MjkyMTYxMA.G5pwiQ.-8idc9sYZZtOi9lC0uFELEPF_FtrU_3tVyZRBw";

if (!BOT_TOKEN) {
  console.error('❌ No bot token provided! Please set TOKEN or DISCORD_TOKEN environment variable.');
  process.exit(1);
}

client.login(BOT_TOKEN).catch((error) => {
  console.error('❌ Failed to login to Discord:', error.message);
  process.exit(1);
});
