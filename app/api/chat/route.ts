import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText } from 'ai';
import { supabase } from '@/lib/supabaseClient';
import { products } from '@/lib/data';

const google = createGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY || '',
});

export const maxDuration = 30;

export async function POST(req: Request) {
    try {
        const { messages, userId } = await req.json();

        // Flatten messages array in case ai-sdk uses 'parts' instead of 'content'
        const coreMessages = messages.map((m: any) => ({
            role: m.role === 'ai' ? 'assistant' : m.role,
            content: m.content || (m.parts ? m.parts.map((p: any) => p.text).join('') : ''),
        }));

        const lastMessage = coreMessages[coreMessages.length - 1];

        if (userId) {
            const { error } = await supabase.from('messages').insert({
                user_id: userId,
                sender_type: 'user',
                content: lastMessage.content,
            });
            if (error) console.error('Supabase user msg err:', error);
        }

        const productsList = products.map(p => `- ${p.name} - Giá: ${p.price.toLocaleString('vi-VN')}đ`).join('\n');

        const systemPrompt = `Bạn là trợ lý ảo hỗ trợ khách hàng của cửa hàng bán iPad (ShopeeFood - giả lập). 
Bạn luôn trả lời lịch sự, ngắn gọn, thân thiện và hữu ích.
Các sản phẩm đang bán:
${productsList}

Trả lời nhanh, trọng tâm. Chỉ sử dụng thông tin tên và giá sản phẩm ở trên để tư vấn. Nếu khách hỏi thông tin không liên quan, hãy khéo léo mời họ mua iPad.`;

        const result = await streamText({
            model: google('gemini-2.5-flash'),
            messages: coreMessages,
            system: systemPrompt,
            async onFinish({ text }) {
                if (userId) {
                    const { error } = await supabase.from('messages').insert({
                        user_id: userId,
                        sender_type: 'ai',
                        content: text,
                    });
                    if (error) console.error('Supabase assistant msg err:', error);
                }
            },
        });

        return result.toTextStreamResponse();
    } catch (error) {
        console.error('Chat API Error:', error);
        return new Response(JSON.stringify({ error: 'Failed to process chat' }), { status: 500 });
    }
}
