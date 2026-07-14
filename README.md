# Meeting Intelligence Platform 🧠

An advanced, production-grade AI Chief of Staff designed to not just summarize meetings, but to actively reason across them. Built as an alternative to simple transcription utilities, this platform focuses on premium UX, highly structured outputs, and cross-meeting contextual awareness.

## 🚀 Flagship Features

- **Context Engine**: Never start a meeting from scratch. The AI automatically scans your past meetings and injects a "Meeting Memory" at the top of your MoM, highlighting **What's New**, **What Changed**, **Still Dragging On**, and **Resolved**.
- **Official Minutes of Meeting (MoM)**: The AI automatically collates key decisions, risks, action items, and executive summaries into a highly readable, beautifully structured HTML document using custom templates.
- **Enterprise-Grade Security**: Fully secured endpoints with JWT-based Bearer Token authentication. Dedicated Admin Panel to oversee all users and workspaces. Role-based access ensures complete data privacy and security.
- **AI Confidence & Clarification**: Instead of blindly guessing tasks, the AI assigns a Confidence Score (0-100%) to every extracted Action Item. If an item drops below 70% confidence, the platform automatically interrupts with an **AI Clarification Widget** asking you to resolve the ambiguity.
- **Rich AI Polish**: Treat AI output like a collaborative document. Highlight any paragraph in the Notion-style editor and use the AI Context Menu to instantly rewrite it to be *Shorter*, *More Professional*, *Client Friendly*, or transform it into *Bullet Points*.
- **Smart Version Control**: A beautiful, space-saving drawer tracks every AI and human change made to the summary. Never lose historical context or previous AI generations.
- **Lightning Fast AI**: Fully integrated with Google's `gemini-2.5-flash` model for zero-cost, ultra-fast transcription and reasoning without file size limits.

## 🛠️ Tech Stack

### Frontend
- **Next.js 16 (App Router)**
- **Tailwind CSS v4 & Base UI / shadcn**
- **TipTap** (Rich Text Editing)
- **Zustand** (State Management)
- **Framer Motion** (Micro-animations)

### Backend
- **FastAPI** (High-performance Python API)
- **SQLModel & SQLite** (Async Database operations with Foreign Key mapping)
- **JWT Authentication** (Secure API routing & user sessions)
- **Google GenAI SDK** (Transcription & LLM Pipelines)
- **python-docx** (DOCX Exporting)

## 📦 Getting Started

### Prerequisites
- Node.js (v18+)
- Python (3.10+)
- Google Gemini API Key

### Backend Setup
1. Navigate to the `backend` directory.
2. Create a `.env` file and add your API key:
   ```env
   GEMINI_API_KEY=your_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   MAX_UPLOAD_SIZE_MB=100
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI server:
   ```bash
   uvicorn app.main:app --reload
   ```

### Frontend Setup
1. Navigate to the `frontend` directory.
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🤝 Architecture

This is a decoupled monolith architecture. The Next.js frontend runs completely independently of the FastAPI backend, communicating via RESTful JSON APIs. The AI processing pipeline runs asynchronously in the background so the UI never blocks while parsing long meetings. All data is scoped to user workspaces, enforcing strict security and privacy standards.
