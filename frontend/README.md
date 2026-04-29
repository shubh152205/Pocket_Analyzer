# Nexus DPI Engine - Frontend Interface

This directory contains a modern, full-stack web application built with **Next.js**, designed to act as a beautiful and interactive graphical user interface (GUI) for the C++ Deep Packet Inspection (DPI) engine.

---

## ✨ Features

- **Drag-and-Drop PCAP Upload**: Easily supply network traffic dumps for analysis.
- **Dynamic Rules Engine**: Configure blocking rules via the UI. Target specific IP addresses, Domains, or general Applications (e.g., YOUTUBE, FACEBOOK).
- **Interactive Dashboard**: View real-time parsing of the C++ engine's output, presented with beautiful stat cards and application breakdown bars.
- **Secure PCAP Download**: Retrieve the newly filtered `.pcap` file where blocked packets have been dropped.
- **Premium UI**: Built with Tailwind CSS, Framer Motion, and Lucide icons for a stunning dark-mode "glassmorphism" aesthetic.

---

## ⚙️ How It Works (Architecture)

Since the core packet analysis is written in high-performance C++, this Next.js app acts as an orchestrator. 

1. **User Interaction**: The user uploads a `.pcap` file and defines blocking rules in the browser (`page.tsx`).
2. **API Route Orchestration**: The frontend sends the file and rules to the Next.js API route (`/api/analyze/route.ts`).
3. **File System Ops**: The API temporarily saves the uploaded `.pcap` file to the `frontend/tmp/` directory.
4. **Subprocess Execution**: The Node.js backend uses `child_process.execFile` to spawn the compiled C++ `dpi_engine` binary. It passes the temp input file, output file, and the user's CLI rules.
5. **Output Parsing**: Once the C++ engine finishes, the Node.js API reads the standard output (stdout), intelligently parses the console report via Regex, and converts it into a structured JSON object.
6. **Visualization**: The React frontend receives the JSON and visually renders the statistics and breakdown.

---

## 💻 Running Locally

### Prerequisites
1. Ensure the C++ `dpi_engine` binary is successfully compiled and exists in the root directory (one level above this `frontend` folder).
2. Node.js (v18+) and npm must be installed.

### Steps
```bash
# Navigate to the frontend directory
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌍 How to Host for Production

### Important Hosting Constraints
Because this application relies on executing a **native compiled C++ binary** (`dpi_engine`) and writing potentially large `.pcap` files to the disk, **you cannot easily host this on Serverless platforms like Vercel or Netlify.** Serverless functions have strict execution time limits (usually 10s) and restricted file systems.

### Recommended Hosting: VPS (Virtual Private Server)
The best way to host this is on a standard Linux VPS (e.g., DigitalOcean Droplet, AWS EC2, Linode, or Hetzner).

#### Step-by-Step VPS Deployment:

1. **Provision a Linux Server**: Set up an Ubuntu 22.04/24.04 server.
2. **Install Dependencies**: Install `g++`, `make`, `cmake`, `libpcap-dev`, and `Node.js`.
   ```bash
   sudo apt update
   sudo apt install -y build-essential cmake libpcap-dev nodejs npm
   ```
3. **Clone & Build the C++ Engine**:
   ```bash
   git clone <your-repo-url>
   cd Packet_analyzer
   chmod +x build.sh
   ./build.sh
   ```
4. **Build the Next.js App**:
   ```bash
   cd frontend
   npm install
   npm run build
   ```
5. **Keep it Running with PM2**:
   Install PM2 to run the Next.js app in the background so it doesn't close when you disconnect from SSH.
   ```bash
   sudo npm install -g pm2
   pm2 start npm --name "dpi-frontend" -- run start
   ```
6. **Reverse Proxy (Optional but Recommended)**:
   Use Nginx or Caddy to expose the app running on port `3000` to port `80` (HTTP) or `443` (HTTPS with a free Let's Encrypt SSL certificate).

### Alternative: Docker Deployment
You can also package the entire application (both the C++ binary and the Node.js server) into a single Docker image. 
Your `Dockerfile` would need a multi-stage build:
1. Stage 1: Build the C++ binary using a `gcc` base image.
2. Stage 2: Build the Next.js app.
3. Stage 3: A final Node.js environment image that copies the compiled C++ binary, the built Next.js `.next` folder, installs `libpcap-dev`, and runs `npm start`.
