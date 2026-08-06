# ResqNet - Emergency Response System 🚑

A full-stack emergency dispatch and response system comprising four interconnected applications.

## 📂 Project Structure

- **`/server`**: Node.js/Express Backend & Socket.IO (Port 5000)
- **`/client-pwa`**: User App for reporting emergencies (Port 5173 - Red/White Theme)
- **`/client-admin`**: Dispatch Dashboard for monitoring and assigning units (Port 5174)
- **`/client-driver`**: Ambulance/Driver App for navigation and status (Port 5175 - Red/White Theme)

---

## 🛠️ Prerequisites

Before you start, ensure you have the following installed:

1.  **Node.js**: [Download Here](https://nodejs.org/) (Version 18+ recommended)
2.  **MongoDB**: [Download Community Server](https://www.mongodb.com/try/download/community)

---

## 🚀 Setup Instructions (First Time)

### 1. Database Setup (Crucial Step)
MongoDB must be running locally for the app to save data.

1.  Create a folder for data storage (e.g., `C:\data\db`).
2.  Open a **Administrator Terminal** (Command Prompt or PowerShell).
3.  Run the following command to start the database:
    ```powershell
    "C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath="C:\data\db"
    ```
    *(Note: Adjust the version number `7.0` if yours is different. Keep this terminal **OPEN** in the background).*

### 2. Install Dependencies
You need to install libraries for all 4 folders. Open a new terminal in the project root (`Basket_course`) and run:

```powershell
cd server
npm install
cd ..

cd client-pwa
npm install
cd ..

cd client-admin
npm install
cd ..

cd client-driver
npm install
cd ..
```

---

## ▶️ Running the System

You can start everything with a single script or manually.

### Option A: One-Click Start (Recommended)
We have created a PowerShell script to launch all 4 parts automatically.

1.  Open PowerShell in the project root.
2.  Run:
    ```powershell
    .\start-all.ps1
    ```
3.  This will open 4 new windows (Server + 3 Clients).

### Option B: Manual Start (If script fails)
Open 4 separate terminals:

1.  **Server:**
    ```bash
    cd server
    npm run dev
    ```
2.  **User App:**
    ```bash
    cd client-pwa
    npm run dev
    ```
3.  **Admin Dashboard:**
    ```bash
    cd client-admin
    npm run dev
    ```
4.  **Driver App:**
    ```bash
    cd client-driver
    npm run dev
    ```
1.  **Server:**
2.  **User App:**
3.  **Admin Dashboard:**
4.  **Driver App:**
---

## 🔑 Login Credentials

### Admin Dashboard (Dispatch)
*   **URL:** `http://localhost:5174`
*   **Email:** `admin@admin.com`
*   **Password:** `admin`

### Driver App (Ambulance Unit)
*   **URL:** `http://localhost:5175`
*   **Email:** `ambulance@resqnet.com`
*   **Password:** `driver123`

### Other Units
*   **Police:** `police@resqnet.com` / `driver123`
*   **Fire:** `fire@resqnet.com` / `driver123`

---

## 📱 How to Demo

1.  **Open User App** (`localhost:5173`) and click **"Medical Help"**.
2.  **Open Admin Dashboard** (`localhost:5174`). You will see the new "Medical Incident".
3.  Click **"Assign"** -> Select **"Ambulance Unit 1"**.
4.  **Open Driver App** (`localhost:5175`). 
    *   The Driver will instantly receive the job.
    *   The map will show a short route to the user.
    *   Click **"Start Navigation"** to update status.
5.  **Resolve:** Click **"Mark Resolved"** on the Driver App or Admin Dashboard to finish.

---

## ⚠️ Troubleshooting

*   **"Connection Error":** Ensure the **Server** terminal is running and says "Connected to MongoDB".
*   **"Map Wiggles":** We fixed this! If it happens, reload the Driver page.
*   **"Login Failed":** Restart the server (`Ctrl+C` then `npm run dev`) to reset the valid users.
