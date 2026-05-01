# FlowDesk - Team Task Management

A premium, full-stack team task management web application built with the MERN stack (MongoDB, Express, React, Node.js). It functions as a streamlined, beautiful alternative to tools like Trello or Asana.

## 🚀 Quick Start

1. Install all dependencies (installs both backend and frontend):
   ```bash
   npm install
   ```

2. Start the application (runs both servers concurrently):
   ```bash
   npm run dev:all
   ```

3. Open [http://localhost:5173](http://localhost:5173) in your browser.

## 🔐 Test Credentials

Use these credentials to quickly access the app, or create a new account:
- **Email:** `anuj@gmail.com`
- **Password:** `Welcome@123`

## 🛠️ Tech Stack
- **Frontend:** React, Vite, React Router, Recharts, Lucide Icons, Vanilla CSS (Premium Custom Design System)
- **Backend:** Node.js, Express, MongoDB (Atlas), Mongoose
- **Auth & Security:** JWT (JSON Web Tokens), bcryptjs, Helmet, Express-Validator

## 📝 Features
- **Role-Based Access Control (RBAC):** Admins can manage users & tasks; Members can only update their assigned tasks.
- **Project Workspaces:** Create projects, add/remove team members dynamically.
- **Kanban Board & List Views:** Interactive task management tracking 'To Do', 'In Progress', and 'Done'.
- **Analytics Dashboard:** Real-time task metrics, visual charts, and team workload progress tracking.

## 🚀 Deployment Guide

To deploy this project to production, we recommend deploying the **Frontend** on Vercel/Netlify and the **Backend** on Render/Railway.

### Step 1: Deploy Backend (e.g., Render.com)
1. Push your code to a GitHub repository.
2. Go to [Render](https://render.com) and create a new **Web Service**.
3. Connect your GitHub repository.
4. Set the following settings:
   - **Root Directory:** (leave blank or `/`)
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Add your **Environment Variables** in Render:
   - `MONGO_URI` (Your MongoDB Atlas connection string)
   - `JWT_SECRET` (A long random string)
   - `NODE_ENV` = `production`
6. Deploy! Once finished, copy the provided Render URL (e.g., `https://flowdesk-api.onrender.com`).

### Step 2: Deploy Frontend (e.g., Vercel)
1. In your project, open `client/src/lib/api.js` and update the `baseURL` to point to your new deployed backend URL.
   ```javascript
   // Change from '/api' to your production URL:
   baseURL: 'https://flowdesk-api.onrender.com/api', 
   ```
2. Open `server.js` and add your Vercel URL to the `cors` origin array so your backend accepts requests from it.
3. Commit and push these changes to GitHub.
4. Go to [Vercel](https://vercel.com) and click **Add New Project**.
5. Import your GitHub repository.
6. Set the **Framework Preset** to `Vite`.
7. Set the **Root Directory** to `client`.
8. Click **Deploy**.

Once both are deployed, your live full-stack app is ready to use!
