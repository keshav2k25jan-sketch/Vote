# Telegram Voting Bot

This bot automates voting on limakid.com by clicking the vote button and confirming the vote.

## Setup Instructions

1. **Get a Telegram Bot Token**:
   - Message @BotFather on Telegram
   - Send `/newbot` and follow the instructions
   - Copy the bot token you receive

2. **Set Environment Variables**:
   - Set `BOT_TOKEN` with your Telegram bot token
   - Optionally configure proxy servers in the code

3. **Run the Bot**:
   ```bash
   npm start
   ```

## How to Use

1. Start a chat with your bot on Telegram
2. Send `/start` to begin
3. Send a number (e.g., "5") to cast that many votes
4. The bot will automatically:
   - Navigate to the voting page
   - Click "VOTE HERE"
   - Click "Yes, Vote" to confirm
   - Use different proxies and clear cache for each vote
   - Send you progress updates

## Features

- ✅ Automated voting process
- ✅ Proxy rotation for different IP addresses
- ✅ Cache clearing between votes
- ✅ Stealth mode to avoid detection
- ✅ Progress updates via Telegram
- ✅ Error handling and retry logic
- ✅ Rate limiting to avoid blocking

## Commands

- `/start` - Start the bot and see instructions
- `/help` - Show help message
- `/status` - Check if bot is running

## Limits

- Maximum 50 votes per request
- 3-5 second delay between votes
- One active session per user at a time