#!/usr/bin/env node

console.log('Starting Telegram Voting Bot...');

// Check if BOT_TOKEN exists
if (!process.env.BOT_TOKEN) {
    console.error('❌ BOT_TOKEN environment variable is missing!');
    console.log('Please make sure your bot token is set in Replit Secrets.');
    process.exit(1);
}

console.log('✅ BOT_TOKEN found');
console.log('🔄 Launching bot...');

// Function to start the bot with error handling
function startBot() {
    const { spawn } = require('child_process');
    
    const botProcess = spawn('node', ['index.js'], {
        stdio: 'inherit',
        env: process.env
    });
    
    botProcess.on('exit', (code, signal) => {
        console.log(`\n⚠️ Bot process exited with code ${code} and signal ${signal}`);
        if (code !== 0) {
            console.log('🔄 Restarting bot in 5 seconds...');
            setTimeout(startBot, 5000);
        }
    });
    
    botProcess.on('error', (err) => {
        console.error('❌ Failed to start bot:', err.message);
        console.log('🔄 Retrying in 5 seconds...');
        setTimeout(startBot, 5000);
    });
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
        console.log('\n🛑 Stopping bot...');
        botProcess.kill('SIGTERM');
        process.exit(0);
    });
    
    process.on('SIGTERM', () => {
        console.log('\n🛑 Stopping bot...');
        botProcess.kill('SIGTERM');
        process.exit(0);
    });
}

// Start the bot
startBot();