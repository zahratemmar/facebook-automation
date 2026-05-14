const fetch = require('node-fetch');
const fs = require('fs');
require('dotenv').config();
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const IMGBB_API_KEY = process.env.IMGBB_API_KEY;
const FB_ACCESS_TOKEN = process.env.FB_PAGE_ACCESS_TOKEN;
const FB_PAGE_ID = process.env.FB_PAGE_ID;


const imageGen = 'As an expert in AI image generation, I need an AI model to create highly realistic, professional, and mouthwatering images of food plates based on given recipes. The images should be visually appealing, with a white background, minimal furniture, and simple details to highlight the dish effectively. Please ensure the prompts emphasize realism, appeal, and clarity for optimal results . '
const textGen = 'Write a short, engaging Facebook post for a recipe. The post should be warm and friendly, between 100 and 200 words. Start with an attention grabbing first sentence that makes people hungry or curious. Then add 2 to 3 sentences describing the dish including its best feature like crunchy texture, creamy sauce, or rich flavor. Next include a list of 4 to 6 key ingredients using bullet points. Add one practical tip for making the recipe successfully. End with a question to encourage comments and the hashtag #easydinner or #easybaking or #easyrecipe depending on the dish type. Do not use emojis. Do not include the full recipe instructions. Keep the tone conversational and natural like a friend sharing a favorite meal. '





async function callGemini(prompt) {

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        }
    );

    const data = await response.json();
    //console.log("Gemini response:", JSON.stringify(data, null, 2));
    return data.candidates[0].content.parts[0].text;
}



async function generateImage(prompt) {
    console.log("🎨 Generating image with OpenRouter...");
    const openrouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: 'black-forest-labs/flux.2-klein-4b',
            messages: [{ role: 'user', content: prompt }],
            modalities: ['image']
        })
    });
    const openrouterData = await openrouterResponse.json();
    console.log("OpenRouter response:", JSON.stringify(openrouterData, null, 2));
    const base64Url = openrouterData.choices[0].message.images[0].image_url.url;
    const base64String = base64Url.split(',')[1];
    console.log("Uploading to ImgBB...");
    const imgbbResponse = await fetch('https://api.imgbb.com/1/upload', {
        method: 'POST',
        body: new URLSearchParams({
            key: IMGBB_API_KEY,
            image: base64String
        })
    });
    const imgbbData = await imgbbResponse.json();
    if (!imgbbData.success) {
        throw new Error('ImgBB upload failed: ' + (imgbbData.error?.message || 'Unknown error'));
    }
    const imageUrl = imgbbData.data.url;
    console.log("✅ Image URL:", imageUrl);
    return imageUrl;
}




async function postToFacebook(message, imageUrl) {
    const response = await fetch(`https://graph.facebook.com/v20.0/${FB_PAGE_ID}/photos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            url: imageUrl, // Pass the link directly here
            message: message,
            access_token: FB_ACCESS_TOKEN,
        })
    });
    const data = await response.json();
    if (!response.ok) {
        console.error(" Error:", data);
    } else {
        console.log(" Success! Photo ID:", data.id);
    }
}




async function generate(recipeName) {

    const imgPrompt = await callGemini(imageGen + ` RECIPE NAME = ${recipeName}`);
    const [text, imgURL] = await Promise.all([
        callGemini(textGen + ` RECIPE NAME = ${recipeName}`),
        generateImage(imgPrompt)
    ]);
    const result = await postToFacebook(text, imgURL);
    console.log(' Posted to Facebook!');
}




async function main() {
    const filePath ='recipes.txt';
    
    if (!fs.existsSync(filePath)) {
        console.error(`File not found`);
        process.exit(1);
    }
    
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const recipes = fileContent.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
    
    console.log(`Processing recipes ...\n`);
    
    const promises = recipes.map((recipe, index) => generate(recipe));
    const results = await Promise.all(promises);
    
    console.log(`Completed!!!!!!!!!`);
    
}

main().catch(console.error);


//postToFacebook("last test", "https://www.allrecipes.com/thmb/A6lU6UYy1bftlUPnfgz-AJsqMs8=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/19894-moms-ice-cream-dessert-VAT-002-4x3-02-ac1bf7fc25b04808abece4885f56d08e.jpg").catch(console.error);



















