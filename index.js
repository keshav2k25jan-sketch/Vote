const { Telegraf } = require('telegraf');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const AnonymizeUAPlugin = require('puppeteer-extra-plugin-anonymize-ua');
const { ProxyAgent } = require('proxy-agent');

// Add stealth plugin to avoid detection
puppeteer.use(StealthPlugin());
puppeteer.use(AnonymizeUAPlugin());

// Bot token - will be set via environment variable
const bot = new Telegraf(process.env.BOT_TOKEN);

// Store user sessions
const userSessions = new Map();

// Default voting URL (can be changed by user)
let VOTING_URL = 'https://limakid.com/modelkid/1518432';

// Function to validate URL
function isValidURL(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

// Function to fetch fresh proxy list from external URL
async function fetchProxyList() {
    try {
        const https = require('https');
        const http = require('http');
        
        return new Promise((resolve, reject) => {
            const url = 'https://proxies.typegpt.net/ips.txt';
            const client = url.startsWith('https') ? https : http;
            
            client.get(url, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    const proxies = data.trim().split('\n')
                        .filter(line => line.trim() && line.startsWith('http'))
                        .map(proxy => proxy.trim());
                    
                    if (proxies.length > 0) {
                        console.log(`Loaded ${proxies.length} fresh proxies from external source`);
                        resolve(proxies);
                    } else {
                        console.log('No valid proxies found in response, using fallback');
                        resolve(getFallbackProxies());
                    }
                });
            }).on('error', (err) => {
                console.log('Failed to fetch fresh proxies, using fallback:', err.message);
                resolve(getFallbackProxies());
            });
        });
    } catch (error) {
        console.log('Error fetching proxies, using fallback:', error.message);
        return getFallbackProxies();
    }
}

// Complete proxy list - ALL proxies from proxies.typegpt.net/ips.txt
function getFallbackProxies() {
    return [
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iOru776TGmkSWdxm69k0IJrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iOru776TGmkSWdxm69k0IJrD7Y8UFexv8kpTyK0LwkDQ==@190.103.177.163:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0imD3LuzqRweXulFfHcObRLrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0imD3LuzqRweXulFfHcObRLrD7Y8UFexv8kpTyK0LwkDQ==@38.165.230.131:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gXCLch8NXG5Jyo-wyvCbjn3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gXCLch8NXG5Jyo-wyvCbjn3rU5wx6YiECMrnpKgu1o4A==@103.50.33.188:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gr5Sd2WTwjMEXPXrRMZhK43rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gr5Sd2WTwjMEXPXrRMZhK43rU5wx6YiECMrnpKgu1o4A==@103.50.33.28:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g8IUqItZ-pAQ4C8eG76mXD3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g8IUqItZ-pAQ4C8eG76mXD3rU5wx6YiECMrnpKgu1o4A==@103.50.33.141:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gBRfAD0Nex2g4_wUEL6wm33rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gBRfAD0Nex2g4_wUEL6wm33rU5wx6YiECMrnpKgu1o4A==@94.198.41.246:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gNN3TyY7wv-n4zDDnAcYwP3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gNN3TyY7wv-n4zDDnAcYwP3rU5wx6YiECMrnpKgu1o4A==@94.198.41.219:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hViYfw9gNDmkemFQRoFP2DrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hViYfw9gNDmkemFQRoFP2DrD7Y8UFexv8kpTyK0LwkDQ==@144.48.38.140:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iS6zDbZBpblQ5z2ffvs4F9rD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iS6zDbZBpblQ5z2ffvs4F9rD7Y8UFexv8kpTyK0LwkDQ==@144.48.38.147:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jD0KvR6cJpONN-XcfFuKXZ3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jD0KvR6cJpONN-XcfFuKXZ3rU5wx6YiECMrnpKgu1o4A==@139.99.160.89:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hUyBuMXiAczsB7U2RkpCr33rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hUyBuMXiAczsB7U2RkpCr33rU5wx6YiECMrnpKgu1o4A==@139.99.184.212:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gfNU0mgeNXaPr8N_WE5i7z3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gfNU0mgeNXaPr8N_WE5i7z3rU5wx6YiECMrnpKgu1o4A==@139.99.161.14:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h_qszwQiVI5Go460edQX6Q3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h_qszwQiVI5Go460edQX6Q3rU5wx6YiECMrnpKgu1o4A==@146.70.176.108:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gh0iobiO8w7A1ktgOu_-aq3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gh0iobiO8w7A1ktgOu_-aq3rU5wx6YiECMrnpKgu1o4A==@37.120.236.30:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hb3j42CKnh-tDckv42R7wC3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hb3j42CKnh-tDckv42R7wC3rU5wx6YiECMrnpKgu1o4A==@82.102.23.220:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jxB5wk2bVRsxrBfsJGAKcb3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jxB5wk2bVRsxrBfsJGAKcb3rU5wx6YiECMrnpKgu1o4A==@185.216.32.27:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hu3U9eRCqS1I6BBBKDyqfp3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hu3U9eRCqS1I6BBBKDyqfp3rU5wx6YiECMrnpKgu1o4A==@177.54.157.253:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h78eHqlahT-KKz18JPQaXJ3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h78eHqlahT-KKz18JPQaXJ3rU5wx6YiECMrnpKgu1o4A==@108.181.136.250:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jLlNr6Mv2TS0I5dyfSPbV63rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jLlNr6Mv2TS0I5dyfSPbV63rU5wx6YiECMrnpKgu1o4A==@108.181.137.22:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jDWWUKsODiLdEqbYO2nuP73rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jDWWUKsODiLdEqbYO2nuP73rU5wx6YiECMrnpKgu1o4A==@108.181.136.234:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gFdikeQti7sPr8exyICN7J3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gFdikeQti7sPr8exyICN7J3rU5wx6YiECMrnpKgu1o4A==@178.172.217.20:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jNlh-QaSCK8fNBshzOS85NrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jNlh-QaSCK8fNBshzOS85NrD7Y8UFexv8kpTyK0LwkDQ==@173.209.46.137:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jSNdIKXjpVA_MY9rgQiwWt3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jSNdIKXjpVA_MY9rgQiwWt3rU5wx6YiECMrnpKgu1o4A==@173.209.51.251:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gjqUxdy2yk_w73sjRbyY1a3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gjqUxdy2yk_w73sjRbyY1a3rU5wx6YiECMrnpKgu1o4A==@173.209.43.205:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gk7m76woiFQMbwXVzIMsVy3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gk7m76woiFQMbwXVzIMsVy3rU5wx6YiECMrnpKgu1o4A==@179.43.172.179:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jghIjPJ-hD9gdgP2iuGQAV3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jghIjPJ-hD9gdgP2iuGQAV3rU5wx6YiECMrnpKgu1o4A==@146.70.135.34:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g3QwVjN2RScmGcrMwv3MPw3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g3QwVjN2RScmGcrMwv3MPw3rU5wx6YiECMrnpKgu1o4A==@66.203.113.115:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h1SdGtpMHu2DYX-Q6s7Zrd3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h1SdGtpMHu2DYX-Q6s7Zrd3rU5wx6YiECMrnpKgu1o4A==@200.63.100.40:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g0gPHJh8pYVYZutY-2k6jD3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g0gPHJh8pYVYZutY-2k6jD3rU5wx6YiECMrnpKgu1o4A==@43.252.167.95:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0i_wsD7I6l5AB7qVLpZK7ao3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0i_wsD7I6l5AB7qVLpZK7ao3rU5wx6YiECMrnpKgu1o4A==@43.252.167.142:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jUemKjH2lweacEm7Pffwps3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jUemKjH2lweacEm7Pffwps3rU5wx6YiECMrnpKgu1o4A==@200.7.111.178:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hOn37KArzpgfjCdRMzm4wI3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hOn37KArzpgfjCdRMzm4wI3rU5wx6YiECMrnpKgu1o4A==@138.59.135.233:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hdQX4YoJJkevOLE0nx5D7S3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hdQX4YoJJkevOLE0nx5D7S3rU5wx6YiECMrnpKgu1o4A==@200.122.181.56:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jxlKswxbmqCAdssPgQ54FM3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jxlKswxbmqCAdssPgQ54FM3rU5wx6YiECMrnpKgu1o4A==@217.138.220.51:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gf1KNhr98kInkcMBkXhsGh3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gf1KNhr98kInkcMBkXhsGh3rU5wx6YiECMrnpKgu1o4A==@217.138.220.229:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hc7DARqFdbqHun7IRRjWWyrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hc7DARqFdbqHun7IRRjWWyrD7Y8UFexv8kpTyK0LwkDQ==@89.163.214.201:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0j1p5VYXsi8q4ZsQ5DwI7myrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0j1p5VYXsi8q4ZsQ5DwI7myrD7Y8UFexv8kpTyK0LwkDQ==@51.38.120.223:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iMMeBzx6gf6gwBEdFDZIY6rD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iMMeBzx6gf6gwBEdFDZIY6rD7Y8UFexv8kpTyK0LwkDQ==@51.38.121.192:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hCcFniSP25mvcI399DcksTrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hCcFniSP25mvcI399DcksTrD7Y8UFexv8kpTyK0LwkDQ==@85.114.138.45:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hqMgvIC33IYMoIVx8so2j23rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hqMgvIC33IYMoIVx8so2j23rU5wx6YiECMrnpKgu1o4A==@5.104.107.92:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jDgeznLhhdaJCuX0_33huI3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jDgeznLhhdaJCuX0_33huI3rU5wx6YiECMrnpKgu1o4A==@185.206.224.106:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jLpFUZ1pYFJ0fKSAmhXkj93rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jLpFUZ1pYFJ0fKSAmhXkj93rU5wx6YiECMrnpKgu1o4A==@88.218.3.166:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h1XMV8DBG_GcQAZ0ZvFqqm3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h1XMV8DBG_GcQAZ0ZvFqqm3rU5wx6YiECMrnpKgu1o4A==@197.140.142.111:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gO0qL-sQDfcbtCAKJTK4fN3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gO0qL-sQDfcbtCAKJTK4fN3rU5wx6YiECMrnpKgu1o4A==@197.140.142.108:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hsG7y_oPEMkDKatvKe6tOC3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hsG7y_oPEMkDKatvKe6tOC3rU5wx6YiECMrnpKgu1o4A==@46.22.223.180:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gbKPOc40b4ZsFICPG1pFcz3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gbKPOc40b4ZsFICPG1pFcz3rU5wx6YiECMrnpKgu1o4A==@95.153.32.35:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hyepU0IVIzvN5jwYWB6m4p3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hyepU0IVIzvN5jwYWB6m4p3rU5wx6YiECMrnpKgu1o4A==@108.181.121.106:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iIFGxJgMrcA8bTDV4F0iDi3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iIFGxJgMrcA8bTDV4F0iDi3rU5wx6YiECMrnpKgu1o4A==@45.128.39.173:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gUhF85okL-SxLWPRduQHko3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gUhF85okL-SxLWPRduQHko3rU5wx6YiECMrnpKgu1o4A==@108.181.121.250:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hHrlftfURa6QBjr9-9Ue0W3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hHrlftfURa6QBjr9-9Ue0W3rU5wx6YiECMrnpKgu1o4A==@83.143.242.75:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0i5iCnrqdNT2q7BhJbvoot63rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0i5iCnrqdNT2q7BhJbvoot63rU5wx6YiECMrnpKgu1o4A==@194.34.134.242:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hyLdB4qkmtLh-b9jm-5ZmprD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hyLdB4qkmtLh-b9jm-5ZmprD7Y8UFexv8kpTyK0LwkDQ==@51.159.77.153:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hr1kBvjLTzO-OC0m3a9LMcrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hr1kBvjLTzO-OC0m3a9LMcrD7Y8UFexv8kpTyK0LwkDQ==@195.154.48.123:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hKwBgceEKdlyTmugyS1-CHrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hKwBgceEKdlyTmugyS1-CHrD7Y8UFexv8kpTyK0LwkDQ==@195.154.52.228:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g-g4RA7uKbdy-zC5gLhtnY3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g-g4RA7uKbdy-zC5gLhtnY3rU5wx6YiECMrnpKgu1o4A==@163.172.227.227:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hbF8D02NfZRLt6nDk-Jy-R3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hbF8D02NfZRLt6nDk-Jy-R3rU5wx6YiECMrnpKgu1o4A==@62.210.140.38:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0ioJeZP3hbRcv2q4udM41Rx3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0ioJeZP3hbRcv2q4udM41Rx3rU5wx6YiECMrnpKgu1o4A==@185.245.80.120:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g9cLhoch5G-vBkDjdCfQ4jrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0g9cLhoch5G-vBkDjdCfQ4jrD7Y8UFexv8kpTyK0LwkDQ==@213.255.226.200:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0i38W8sxsXMYCjsyak53mnTrD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0i38W8sxsXMYCjsyak53mnTrD7Y8UFexv8kpTyK0LwkDQ==@54.38.210.37:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gGrDGEVJsDvo4UZ5CDR9tirD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gGrDGEVJsDvo4UZ5CDR9tirD7Y8UFexv8kpTyK0LwkDQ==@54.37.241.249:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hubO-Yimq1cGIInJlKCQ_arD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hubO-Yimq1cGIInJlKCQ_arD7Y8UFexv8kpTyK0LwkDQ==@38.114.120.162:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0ibZwicv2nS96oWAvKTn8V7rD7Y8UFexv8kpTyK0LwkDQ==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0ibZwicv2nS96oWAvKTn8V7rD7Y8UFexv8kpTyK0LwkDQ==@78.129.229.37:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jyJoNM6x7au3iAenj6kaIH3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jyJoNM6x7au3iAenj6kaIH3rU5wx6YiECMrnpKgu1o4A==@185.245.80.80:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gLz9iIl70tTOI6xVm62bnu3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0gLz9iIl70tTOI6xVm62bnu3rU5wx6YiECMrnpKgu1o4A==@178.238.10.8:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hrBHR0O6q9hoCI1VhpF2kP3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hrBHR0O6q9hoCI1VhpF2kP3rU5wx6YiECMrnpKgu1o4A==@139.28.176.107:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hemiYvjL0-ClfNaqJAd1SD3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0hemiYvjL0-ClfNaqJAd1SD3rU5wx6YiECMrnpKgu1o4A==@172.99.190.174:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h_KnLR_-JH-U1n5XWe_wpX3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0h_KnLR_-JH-U1n5XWe_wpX3rU5wx6YiECMrnpKgu1o4A==@145.239.200.23:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0j4gY4yEZhPMqg56aaiTvIz3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0j4gY4yEZhPMqg56aaiTvIz3rU5wx6YiECMrnpKgu1o4A==@212.84.160.56:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iNiy8b7fdcAkLB2mdoycMT3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0iNiy8b7fdcAkLB2mdoycMT3rU5wx6YiECMrnpKgu1o4A==@172.99.190.12:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jTj9_47hIJ0wHq5cdJzVVw3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jTj9_47hIJ0wHq5cdJzVVw3rU5wx6YiECMrnpKgu1o4A==@88.150.230.128:80',
        'http://fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jfWl1dAMtVQiGqZ4TrMDPr3rU5wx6YiECMrnpKgu1o4A==:fnXlN8NP6StpxZkxmNLyOhMx8ybPQZjpPM7dFrJ4t0jfWl1dAMtVQiGqZ4TrMDPr3rU5wx6YiECMrnpKgu1o4A==@185.216.32.28:80'
    ];
}

// Load proxies at startup
let proxies = [];
(async () => {
    proxies = await fetchProxyList();
})();

// Function to get a random proxy
function getRandomProxy() {
    return proxies[Math.floor(Math.random() * proxies.length)];
}

// Function to perform voting
async function performVote(voteCount, chatId) {
    for (let i = 0; i < voteCount; i++) {
        try {
            // Get random proxy for this vote
            const proxy = getRandomProxy();
            
            console.log(`Starting vote ${i + 1}/${voteCount} with proxy: ${proxy}`);
            
            // Launch browser with proxy and stealth settings
            const browser = await puppeteer.launch({
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--disable-gpu',
                    '--disable-web-security',
                    '--disable-features=VizDisplayCompositor',
                    '--disable-background-timer-throttling',
                    '--disable-backgrounding-occluded-windows',
                    '--disable-renderer-backgrounding',
                    '--single-process',
                    `--proxy-server=${proxy}`
                ],
                executablePath: '/nix/store/qa9cnw4v5xkxyip6mb9kxqfq1z4x2dx1-chromium-138.0.7204.100/bin/chromium'
            });

            const page = await browser.newPage();
            
            // Clear cache and cookies
            await page.evaluateOnNewDocument(() => {
                localStorage.clear();
                sessionStorage.clear();
            });
            
            // Set user agent to appear more human-like
            await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
            
            // Navigate to the voting page
            try {
                await page.goto(VOTING_URL + '/?mlang=en', {
                    waitUntil: 'domcontentloaded',
                    timeout: 60000
                });
            } catch (navError) {
                console.log('Initial navigation failed, trying without proxy...');
                await browser.close();
                
                // Try without proxy as fallback
                const fallbackBrowser = await puppeteer.launch({
                    headless: true,
                    args: [
                        '--no-sandbox',
                        '--disable-setuid-sandbox',
                        '--disable-dev-shm-usage',
                        '--disable-gpu',
                        '--single-process'
                    ],
                    executablePath: '/nix/store/qa9cnw4v5xkxyip6mb9kxqfq1z4x2dx1-chromium-138.0.7204.100/bin/chromium'
                });
                
                const fallbackPage = await fallbackBrowser.newPage();
                await fallbackPage.goto(VOTING_URL + '/?mlang=en', {
                    waitUntil: 'domcontentloaded',
                    timeout: 30000
                });
                
                // Update references
                browser = fallbackBrowser;
                page = fallbackPage;
            }
            
            // Wait for the page to load completely
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Try multiple selectors for the vote button
            const voteButtonClicked = await page.evaluate(() => {
                // Look for elements with "VOTE HERE" text (case insensitive)
                const elements = Array.from(document.querySelectorAll('*'));
                const voteButton = elements.find(el => {
                    const text = el.textContent || el.innerText || '';
                    return text.toUpperCase().includes('VOTE HERE') && 
                           (el.tagName === 'BUTTON' || el.tagName === 'A' || el.onclick || el.href);
                });
                
                if (voteButton) {
                    voteButton.click();
                    return true;
                }
                
                // Fallback: look for blue button or link with vote-related href
                const blueButton = document.querySelector('button[style*="blue"], .btn-blue, a[href*="vote"]');
                if (blueButton) {
                    blueButton.click();
                    return true;
                }
                
                // Last resort: click any element containing "vote" text
                const voteElement = elements.find(el => {
                    const text = (el.textContent || el.innerText || '').toUpperCase();
                    return text.includes('VOTE') && text.includes('HERE');
                });
                
                if (voteElement) {
                    voteElement.click();
                    return true;
                }
                
                return false;
            });
            
            if (!voteButtonClicked) {
                throw new Error('Vote button not found');
            }
            
            // Wait for navigation to confirmation page with Yes/Vote button
            try {
                await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 });
                console.log('Successfully navigated to confirmation page');
            } catch (navError) {
                console.log('Navigation detection failed, but continuing...');
            }
            
            // Wait for confirmation page to load completely
            await new Promise(resolve => setTimeout(resolve, 5000));
            
            // Check if redirected to authentication required pages with retry on detached frame
            let currentUrl;
            try {
                currentUrl = page.url();
            } catch (urlError) {
                if (urlError.message.includes('detached Frame') || urlError.message.includes('Execution context')) {
                    console.log('Detached frame when checking URL, waiting and retrying...');
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    currentUrl = page.url();
                } else {
                    throw urlError;
                }
            }
            
            if (currentUrl.includes('/cvote') || currentUrl.includes('/prevote')) {
                await browser.close();
                throw new Error('🔐 Authentication required - Page redirected to authentication page');
            }
            
            let confirmButtonClicked = false;
            let clickRetries = 2;
            
            while (clickRetries > 0 && !confirmButtonClicked) {
                try {
                    confirmButtonClicked = await page.evaluate(() => {
                        // Look for "Yes, Vote" button on confirmation page with multiple strategies
                        const elements = Array.from(document.querySelectorAll('*'));
                        
                        // Strategy 1: Look for exact text matches
                        let confirmButton = elements.find(el => {
                            const text = (el.textContent || el.innerText || '').trim();
                            return text === 'Yes, Vote' || text === 'YES, VOTE' || 
                                   text === 'Yes Vote' || text === 'CONFIRM' ||
                                   text === 'Confirm your vote';
                        });
                        
                        if (confirmButton && (confirmButton.tagName === 'BUTTON' || confirmButton.tagName === 'A' || confirmButton.onclick || confirmButton.href)) {
                            confirmButton.click();
                            return true;
                        }
                        
                        // Strategy 2: Look for buttons with pink/magenta styling (from screenshot)
                        const coloredButtons = document.querySelectorAll('button, a, div[onclick]');
                        for (let btn of coloredButtons) {
                            const style = window.getComputedStyle(btn);
                            const bgColor = style.backgroundColor;
                            const color = style.color;
                            
                            // Check for pink/magenta colors typical in voting buttons
                            if (bgColor.includes('236') || bgColor.includes('rgb(255') || 
                                bgColor.includes('magenta') || bgColor.includes('pink') ||
                                btn.style.backgroundColor.includes('rgb(236')) {
                                btn.click();
                                return true;
                            }
                        }
                        
                        // Strategy 3: Look for any clickable element containing "vote" 
                        confirmButton = elements.find(el => {
                            const text = (el.textContent || el.innerText || '').toLowerCase();
                            return text.includes('vote') && text.includes('yes') &&
                                   (el.tagName === 'BUTTON' || el.tagName === 'A' || el.onclick || el.href);
                        });
                        
                        if (confirmButton) {
                            confirmButton.click();
                            return true;
                        }
                        
                        // Strategy 4: Find the largest clickable button on the page (likely the main action)
                        const buttons = Array.from(document.querySelectorAll('button, a[href], div[onclick]'));
                        if (buttons.length > 0) {
                            // Sort by size and visibility
                            const visibleButtons = buttons.filter(btn => {
                                const rect = btn.getBoundingClientRect();
                                return rect.width > 50 && rect.height > 20 && 
                                       window.getComputedStyle(btn).visibility !== 'hidden';
                            });
                            
                            if (visibleButtons.length > 0) {
                                // Click the largest button
                                const largestButton = visibleButtons.reduce((prev, current) => {
                                    const prevSize = prev.getBoundingClientRect().width * prev.getBoundingClientRect().height;
                                    const currentSize = current.getBoundingClientRect().width * current.getBoundingClientRect().height;
                                    return currentSize > prevSize ? current : prev;
                                });
                                
                                largestButton.click();
                                return true;
                            }
                        }
                        
                        return false;
                    });
                    break; // Success, exit retry loop
                } catch (clickError) {
                    clickRetries--;
                    if (clickError.message.includes('detached Frame') || clickError.message.includes('Execution context')) {
                        console.log(`Detached frame during button click, retrying... (${clickRetries} attempts left)`);
                        if (clickRetries > 0) {
                            await new Promise(resolve => setTimeout(resolve, 2000));
                        } else {
                            throw new Error('Page became unresponsive during confirmation (detached frame)');
                        }
                    } else {
                        throw clickError;
                    }
                }
            }
            
            if (!confirmButtonClicked) {
                throw new Error('Confirmation button not found');
            }
            
            // Wait for navigation to success page after clicking Yes, Vote
            try {
                await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 });
                console.log('Successfully navigated after confirmation');
            } catch (navError) {
                console.log('Navigation detection failed after confirmation');
                // Don't throw yet, try to check the page anyway
            }
            
            // Wait for page to load completely
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Check if redirected to /votar page and get site response with retry on detached frame
            let siteResponse;
            let retries = 3;
            
            while (retries > 0) {
                try {
                    siteResponse = await page.evaluate(() => {
                        const url = window.location.href;
                        const pageText = document.body.textContent || document.body.innerText || '';
                        
                        return {
                            url: url,
                            redirectedToVotar: url.includes('/votar'),
                            requiresAuth: url.includes('/cvote') || url.includes('/prevote'),
                            pagePreview: pageText.substring(0, 200).trim()
                        };
                    });
                    break; // Success, exit retry loop
                } catch (evalError) {
                    retries--;
                    if (evalError.message.includes('detached Frame') || evalError.message.includes('Execution context')) {
                        console.log(`Detached frame error, retrying... (${retries} attempts left)`);
                        if (retries > 0) {
                            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait before retry
                        } else {
                            throw new Error('Page became unresponsive (detached frame) - vote may have succeeded but could not verify');
                        }
                    } else {
                        throw evalError;
                    }
                }
            }
            
            console.log(`Page URL after confirmation: ${siteResponse.url}`);
            console.log(`Redirected to /votar: ${siteResponse.redirectedToVotar}`);
            
            // Check if authentication is required
            if (siteResponse.requiresAuth) {
                await browser.close();
                throw new Error('🔐 Authentication required - Page redirected to authentication page (/cvote or /prevote)');
            }
            
            if (!siteResponse.redirectedToVotar) {
                await browser.close();
                throw new Error(`Vote failed - did not redirect to /votar page. Current URL: ${siteResponse.url}`);
            }
            
            console.log(`Vote ${i + 1} completed successfully - redirected to /votar`);
            
            await browser.close();
            
            // Send progress update to user with site response
            try {
                await bot.telegram.sendMessage(chatId, 
                    `✅ Vote ${i + 1}/${voteCount} completed successfully!\n\n` +
                    `🔗 Site Response:\n` +
                    `URL: ${siteResponse.url}\n` +
                    `Preview: ${siteResponse.pagePreview}...`
                );
            } catch (msgError) {
                console.error('Failed to send success message:', msgError.message);
            }
            
            // Wait between votes with random interval up to 5 minutes
            if (i < voteCount - 1) {
                const waitTime = Math.floor(Math.random() * 300000); // Random time up to 5 minutes (300000ms)
                const waitMinutes = (waitTime / 60000).toFixed(2);
                console.log(`Waiting ${waitMinutes} minutes before next vote...`);
                
                try {
                    await bot.telegram.sendMessage(chatId, `⏱️ Waiting ${waitMinutes} minutes before next vote...`);
                } catch (msgError) {
                    console.error('Failed to send waiting message:', msgError.message);
                }
                
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
            
        } catch (error) {
            console.error(`Error in vote ${i + 1}:`, error.message);
            try {
                await bot.telegram.sendMessage(chatId, `❌ Vote ${i + 1} failed: ${error.message}`);
            } catch (msgError) {
                console.error('Failed to send error message:', msgError.message);
            }
        }
    }
}

// Bot commands
bot.start((ctx) => {
    ctx.reply(
        'Welcome to the Voting Bot! 🗳️\n\n' +
        'Send me a number to specify how many votes you want to cast.\n' +
        'Example: Send "5" to cast 5 votes (Max: 500)\n\n' +
        '🔗 Custom URL:\n' +
        '• Send "/seturl <your-url>" to change voting URL\n' +
        '• Send "/url" to see current URL\n\n' +
        '🌐 Dynamic Proxy System:\n' +
        `• ${proxies.length}+ fresh proxies loaded automatically\n` +
        '• Auto-updates from external source\n' +
        '• Use "/refreshproxies" to get latest proxies\n\n' +
        '⏱️ Random Timing:\n' +
        '• Each vote waits a random time (up to 5 minutes) before the next\n' +
        '• This helps avoid detection and rate limiting\n\n' +
        'Each vote uses a different IP address and cleared cache.'
    );
});

bot.help((ctx) => {
    ctx.reply(
        'How to use this bot:\n\n' +
        '1. Send a number (e.g., "3") to specify vote count (Max: 500)\n' +
        '2. The bot will automatically vote that many times\n' +
        '3. Each vote uses a different proxy and clears cache\n' +
        '4. Random wait time (up to 5 min) between votes for stealth\n\n' +
        'Commands:\n' +
        '/start - Start the bot\n' +
        '/help - Show this help message\n' +
        '/status - Check bot status\n' +
        '/url - Show current voting URL\n' +
        '/seturl <url> - Set custom voting URL\n' +
        '/proxies - Show proxy information\n' +
        '/refreshproxies - Refresh proxy list'
    );
});

bot.command('status', (ctx) => {
    ctx.reply(`Bot is running and ready to vote! 🚀\n\n📊 Status:\n• Proxies loaded: ${proxies.length}\n• Current URL: ${VOTING_URL}\n• Max votes per request: 500\n• Wait time between votes: Random (0-5 minutes)`);
});

// Proxy commands
bot.command('proxies', (ctx) => {
    ctx.reply(`🔄 Current proxy status:\n• Total proxies: ${proxies.length}\n• Source: proxies.typegpt.net/ips.txt\n• Auto-refreshes on restart`);
});

bot.command('refreshproxies', async (ctx) => {
    ctx.reply('🔄 Refreshing proxy list...');
    try {
        const newProxies = await fetchProxyList();
        proxies = newProxies;
        ctx.reply(`✅ Proxy list refreshed! Now loaded: ${proxies.length} proxies`);
    } catch (error) {
        ctx.reply(`❌ Failed to refresh proxies: ${error.message}`);
    }
});

// URL commands
bot.command('url', (ctx) => {
    ctx.reply(`🔗 Current voting URL: ${VOTING_URL}`);
});

bot.command('seturl', (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) {
        ctx.reply('❌ Please provide a URL. Example: /seturl https://example.com/vote');
        return;
    }
    
    const newUrl = args.join(' ');
    
    if (!isValidURL(newUrl)) {
        ctx.reply('❌ Please provide a valid HTTP or HTTPS URL.');
        return;
    }
    
    // Additional security validation
    const url = new URL(newUrl);
    if (url.hostname === 'localhost' || url.hostname.startsWith('127.') || url.hostname.startsWith('192.168.') || url.hostname.startsWith('10.')) {
        ctx.reply('❌ Local/private network URLs are not allowed for security reasons.');
        return;
    }
    
    VOTING_URL = newUrl.replace(/\/$/, ''); // Remove trailing slash
    ctx.reply(`✅ Voting URL updated to: ${VOTING_URL}`);
});

// Handle number input for vote count
bot.on('text', async (ctx) => {
    const message = ctx.message.text.trim();
    
    // Skip if it's a command
    if (message.startsWith('/')) {
        return;
    }
    
    const voteCount = parseInt(message);
    
    if (isNaN(voteCount) || voteCount <= 0) {
        ctx.reply('Please send a valid number greater than 0. Example: "5"');
        return;
    }
    
    if (voteCount > 500) {
        ctx.reply('Maximum 500 votes allowed per request. Please enter a smaller number.');
        return;
    }
    
    const chatId = ctx.chat.id;
    
    // Check if user already has an active session
    if (userSessions.has(chatId)) {
        ctx.reply('You already have an active voting session. Please wait for it to complete.');
        return;
    }
    
    // Start voting session
    userSessions.set(chatId, true);
    
    ctx.reply(`🚀 Starting to cast ${voteCount} vote(s)...\nThis may take a few minutes. I'll update you on the progress!`);
    
    try {
        await performVote(voteCount, chatId);
        ctx.reply(`🎉 All ${voteCount} votes have been completed successfully!`);
    } catch (error) {
        console.error('Error in voting process:', error);
        ctx.reply(`❌ Voting process encountered an error: ${error.message}`);
    } finally {
        // Clear user session
        userSessions.delete(chatId);
    }
});

// Error handling
bot.catch((err, ctx) => {
    console.error('Bot error:', err);
    ctx.reply('An error occurred. Please try again later.');
});

// Start the bot
if (!process.env.BOT_TOKEN) {
    console.error('BOT_TOKEN environment variable is required');
    process.exit(1);
}

bot.launch().then(() => {
    console.log('Bot started successfully!');
}).catch((error) => {
    console.error('Failed to start bot:', error);
});

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));