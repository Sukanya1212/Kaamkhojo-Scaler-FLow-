# KaamKhojo - Fullstack Deployment & MongoDB Atlas Setup

This project contains two fully decoupled yet integrated modules:
1. **Frontend**: React (Vite) + Tailwind CSS + Web Speech API
2. **Backend**: Node.js + Express.js + Mongoose (MongoDB Atlas Ready)

---

## 1. MongoDB Atlas Configuration

1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/).
2. Create a free cluster (`M0` free tier).
3. Under **Database Access**, create a user with a password.
4. Under **Network Access**, add IP `0.0.0.0/0` (Allow Access from Anywhere) for cloud deployment.
5. Click **Connect** -> **Connect your application** -> Copy the connection string.

Open `server/.env` and paste your string:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/kaamkhojo?retryWrites=true&w=majority
NODE_ENV=production
```

### Initial Data Seeding (Optional)
To populate verified jobs directly into your MongoDB Atlas collection:
```bash
cd server
npm run seed
```

---

## 2. Running Locally

### Start Backend Server:
```bash
cd server
npm start
```
Runs at: `http://localhost:5000`  
Health check: `http://localhost:5000/api/health`

### Start Frontend Application:
```bash
npm run dev
```
Runs at: `http://localhost:3000`

---

## 3. Deploying to Production (Render / Vercel / Railway)

### Option A: Deploying Backend to Render / Railway
1. Push repository to GitHub.
2. Create a new **Web Service** pointing to `/server`.
3. Build Command: `npm install`
4. Start Command: `node server.js`
5. Add Environment Variable:
   - `MONGODB_URI` = `mongodb+srv://...`
6. Copy the live backend URL (e.g., `https://kaamkhojo-api.onrender.com`).

### Option B: Deploying Frontend to Vercel
1. Set Root Directory to `./`.
2. Framework Preset: **Vite**.
3. Add Environment Variable:
   - `VITE_API_URL` = `https://kaamkhojo-api.onrender.com/api`
4. Click Deploy.
