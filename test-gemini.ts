import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';
import fs from 'fs';

const envContent = fs.readFileSync('.env.local', 'utf-8');
const apiKeyMatch = envContent.match(/GEMINI_API_KEY=(.*)/);
const apiKey = apiKeyMatch ? apiKeyMatch[1].trim() : '';

console.log("Got API KEY:", apiKey ? "yes" : "no");

const google = createGoogleGenerativeAI({
    apiKey: apiKey,
});

async function main() {
    try {
        console.log("Generating text...");
        const { text } = await generateText({
            model: google('gemini-2.5-flash'),
            prompt: 'Reply with "hello"',
        });
        console.log("Result:", text);
    } catch (e: any) {
        console.error("ERROR GENERATING TEXT:");
        console.error(e.message);
    }
}

main();
