# 🚀 IntelliHire

**AI-Powered Interview & Hiring Platform**
Streamline hiring with real-time AI interviews, automated evaluation, and smart candidate insights.

---

## 🧠 Overview

**IntelliHire** is an intelligent recruitment platform that enables organizations to conduct **AI-driven interviews**, analyze candidate performance, and manage hiring workflows efficiently.

It combines **real-time video communication**, **AI agents**, and **automated evaluation systems** to reduce manual effort and improve hiring decisions.

---

## ✨ Key Features

* 🤖 **AI Interview Agents**
  Conduct automated interviews with intelligent AI-driven questioning.

* 🎥 **Real-Time Video Interviews**
  Seamless video & chat experience powered by Stream SDK.

* 📝 **AI-Generated Feedback & Summaries**
  Automatic transcripts, summaries, and performance analysis.

* 📊 **Candidate Evaluation System**
  Score candidates based on responses, communication, and behavior.

* 🔍 **Smart Transcript Search**
  Quickly search through interview conversations.

* 🧑‍💼 **Agent & Meeting Management**
  Create and manage interview agents and sessions.

* 💳 **Subscription Management**
  Integrated billing system for scalable usage.

* 🔐 **Secure Authentication**
  User authentication and session handling.

* 📱 **Responsive UI**
  Optimized for desktop and mobile devices.

* ⚙️ **Background Processing**
  Async workflows for analysis and reporting.

---

## 🏗️ Tech Stack

### Frontend

* Next.js 15 (App Router)
* React 19
* Tailwind CSS v4
* Shadcn UI

### Backend

* tRPC (type-safe APIs)
* Drizzle ORM
* Neon PostgreSQL

### AI & Communication

* OpenAI API
* Stream Video & Chat SDK

### Auth & Infra

* Better Auth
* Inngest (background jobs)
* Polar (billing)

---

## ⚙️ Development Setup

### 1️⃣ Clone the repository

```bash
git clone https://github.com/Manishtechbee/IntelliHire_D
cd intellihire
```

---

### 2️⃣ Install dependencies

> ⚠️ Required for React 19 compatibility

```bash
npm install --legacy-peer-deps
```

---

### 3️⃣ Run development servers

```bash
npm run dev
```

---

### Optional Services

#### 🔹 Webhook Server (ngrok required)

```bash
npm run dev:webhook
```

Update your `package.json`:

```json
"dev:webhook": "ngrok http --url=[YOUR_DOMAIN] 3000"
```

---

#### 🔹 Inngest (Background Jobs)

```bash
npx inngest-cli@latest dev
```

---

## 🗄️ Database Commands

```bash
npm run db:push      # Push schema changes
npm run db:studio    # Open DB studio
```

---

## 🚀 Production

```bash
npm run build
npm start
```

---

## ⚠️ Common Issues & Fixes

### 1. `clientModules` Error

* Ensure client components have:

```tsx
"use client";
```

---

### 2. `Cannot read properties of undefined (reading 'map')`

* Use safe mapping:

```tsx
data?.map(...)
```

---

### 3. `next not recognized`

```bash
npm install
```

---

### 4. Clear cache

```bash
rm -rf .next
npm run dev
```

---

## 📁 Project Structure

```bash
src/
 ├── app/                # Next.js App Router
 │   ├── (auth)/         # Authentication routes
 │   ├── (dashboard)/    # Main dashboard
 │   └── api/            # API routes
 ├── components/         # Reusable UI components
 ├── hooks/              # Custom React hooks
 ├── trpc/               # API client & server logic
 └── lib/                # Utilities & configs
```

---

## 🎯 Use Cases

* AI-based interview automation
* Campus recruitment systems
* HR tech platforms
* Skill assessment tools

---

## 👨‍💻 Author

**Manish Kumar**
Frontend & Full Stack Developer
🔗 [LinkedIn](https://www.linkedin.com/in/manishkumar541/)

---

## ⭐ Future Improvements

* AI-based resume screening
* Behavioral analysis using voice/video
* Multi-language interview support
* Advanced analytics dashboard

---

## 📜 License

This project is licensed under the MIT License.

