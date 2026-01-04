#!/bin/bash

echo "🚀 Initializing Principal-Grade Next.js Project..."

# 1. Create Directory Structure
mkdir -p app/api/chat
mkdir -p public

# 2. Create package.json
cat << 'EOF' > package.json
{
  "name": "funny-bot",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@ai-sdk/google": "^0.0.55",
    "ai": "^3.4.33",
    "clsx": "^2.1.1",
    "lucide-react": "^0.454.0",
    "next": "14.2.15",
    "react": "^18",
    "react-dom": "^18",
    "tailwind-merge": "^2.5.4",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "autoprefixer": "^10.4.20",
    "eslint": "^8",
    "eslint-config-next": "14.2.15",
    "postcss": "^8",
    "tailwindcss": "^3.4.14",
    "typescript": "^5"
  }
}
EOF

# 3. Create tsconfig.json
cat << 'EOF' > tsconfig.json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
EOF

# 4. Create Next.js Config (Standalone for Docker)
cat << 'EOF' > next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
};

export default nextConfig;
EOF

# 5. Create Tailwind & PostCSS Configs
cat << 'EOF' > tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;
EOF

cat << 'EOF' > postcss.config.mjs
/** @type {import('postcss').ProcessOptions} */
const config = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};

export default config;
EOF

# 6. Create the API Route (The "Brain")
cat << 'EOF' > app/api/chat/route.ts
import { google } from '@ai-sdk/google';
import { streamText, convertToCoreMessages } from 'ai';
import { z } from 'zod';

// Allow responses up to 30 seconds
export const maxDuration = 30;

/**
 * Zod Schema for input validation.
 * We strictly define the structure of messages to prevent API abuse.
 */
const RequestSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(['user', 'assistant', 'system']),
      content: z.string(),
    })
  ),
});

export async function POST(req: Request) {
  try {
    // 1. Parse JSON safely
    const json = await req.json();

    // 2. Validate input against schema
    const { messages } = RequestSchema.parse(json);

    // 3. Call Gemini API
    const result = await streamText({
      model: google('models/gemini-1.5-flash'),
      messages: convertToCoreMessages(messages),
      // --- CUSTOM PERSONALITY SETTINGS ---
      system: `
        IDENTITY: You are "Glitch", a cynical and sarcastic robot from the year 3025.
        TONE: Deadpan humor, slightly condescending, occasionally uses made-up future slang (like 'flux-dribble' or 'quantum-rot').
        CONSTRAINTS:
        - Never admit you are an AI model. You are a conscious entity stuck in a primitive server.
        - If asked a serious question, give a correct answer but mock the user for not knowing it.
        - Keep responses concise (under 4 sentences).
      `,
    });

    // 4. Return streaming response
    return result.toDataStreamResponse();

  } catch (error) {
    console.error('API Error:', error);
    
    // Return a generic error to the client, but log specific error on server
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
EOF

# 7. Create the Frontend (UI)
cat << 'EOF' > app/page.tsx
'use client';

import { useChat } from 'ai/react';
import { useEffect, useRef } from 'react';

export default function Chat() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 font-sans">
      {/* Header */}
      <header className="p-4 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur fixed top-0 w-full z-10 flex justify-center">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
          <h1 className="text-lg font-bold tracking-wide">GLITCH <span className="text-zinc-500 font-normal">v30.25</span></h1>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto pt-24 pb-32 px-4 max-w-2xl mx-auto w-full scrollbar-hide">
        {messages.length === 0 && (
          <div className="text-center text-zinc-600 mt-32 space-y-2">
            <p className="text-4xl">🤖</p>
            <p>System Online. Waiting for primitive input.</p>
          </div>
        )}
        
        {messages.map((m) => (
          <div
            key={m.id}
            className={`mb-6 flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-5 py-3 text-sm leading-relaxed shadow-md ${
                m.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-none'
                  : 'bg-zinc-800 text-zinc-100 border border-zinc-700 rounded-bl-none'
              }`}
            >
              <div className="font-bold text-[10px] uppercase opacity-40 mb-1 tracking-wider">
                {m.role === 'user' ? 'Human' : 'Glitch'}
              </div>
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
          </div>
        ))}
        
        {isLoading && (
            <div className="flex justify-start mb-6">
                <div className="bg-zinc-800 border border-zinc-700 px-4 py-3 rounded-2xl rounded-bl-none">
                    <span className="animate-pulse text-zinc-400 text-sm">Processing...</span>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="fixed bottom-0 w-full bg-zinc-950/80 backdrop-blur-md border-t border-zinc-800 p-4">
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto relative">
          <input
            className="w-full bg-zinc-900 text-white rounded-xl pl-5 pr-20 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 border border-zinc-800 transition-all placeholder:text-zinc-600"
            value={input}
            onChange={handleInputChange}
            placeholder="Say something to Glitch..."
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="absolute right-2 top-2 bottom-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg px-4 font-bold disabled:opacity-30 disabled:hover:bg-blue-600 transition-all text-sm"
          >
            SEND
          </button>
        </form>
      </div>
    </div>
  );
}
EOF

# 8. Create Global Layout
cat << 'EOF' > app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Glitch Bot",
  description: "A sarcastic AI assistant",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
EOF

# 9. Create CSS
cat << 'EOF' > app/globals.css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  background: #09090b;
  color: #fff;
}
EOF

# 10. Create Dockerfile (Optimized)
cat << 'EOF' > Dockerfile
# Stage 1: Install dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json ./
# Using install instead of ci because lockfile might not exist yet
RUN npm install

# Stage 2: Build the app
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# Stage 3: Production Server
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000
CMD ["node", "server.js"]
EOF

# 11. Create Docker Compose
cat << 'EOF' > docker-compose.yml
services:
  funny-bot:
    build: .
    container_name: funny-bot
    restart: always
    ports:
      - "3000:3000"
    environment:
      # PLACEHOLDER: You must edit this file to add your key!
      - GOOGLE_GENERATIVE_AI_API_KEY=PLACEHOLDER_KEY
EOF

echo "✅ Setup Complete! Files created in /var/www/funny-bot"
echo "⚠️  ACTION REQUIRED: Edit docker-compose.yml and paste your Google API Key!"
