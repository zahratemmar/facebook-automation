const fetch = require('node-fetch');
require('dotenv').config();

async function debugToken() {
    const token = process.env.FB_PAGE_ACCESS_TOKEN;
    
    console.log("Token (first 20 chars):", token?.substring(0, 20));
    console.log("Page ID in .env:", process.env.FB_PAGE_ID);
    
    // Check what pages this token can access
    const response = await fetch(`https://graph.facebook.com/v20.0/me/accounts?access_token=${token}`);
    const data = await response.json();
    
    console.log("\n🔍 Token debug result:");
    console.log(JSON.stringify(data, null, 2));
    
    if (data.data && data.data.length > 0) {
        console.log("\n✅ Your token has access to these pages:");
        data.data.forEach(page => {
            console.log(`   - Name: ${page.name}, ID: ${page.id}`);
        });
    } else {
        console.log("\n❌ Your token has NO page access!");
    }
}

debugToken().catch(console.error);