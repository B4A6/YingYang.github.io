# MC Hosting Server — API Only (Ubuntu VPS)

This is the **API backend** only. It runs on your Ubuntu VPS and manages Docker Minecraft containers.  
The frontend is a separate static site (hosted on GitHub Pages) that talks to this API.

## Prerequisites

- Ubuntu 22.04+ VPS
- Docker & Docker Compose installed
- Node.js 20+ installed

## Quick Start on Ubuntu

```bash
# 1. Install Docker
curl -fsSL https://get.docker.com | bash
sudo usermod -aG docker $USER

# 2. Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y nodejs

# 3. Clone/copy this server folder to your VPS
# 4. Install dependencies
cd server
cp .env.example .env
# Edit .env with your JWT_SECRET
npm install

# 5. Create data directory
sudo mkdir -p /data/minecraft
sudo chown -R $USER:$USER /data

# 6. Setup database and seed plans
npm run setup

# 7. Start server
npm start
```

## Environment Variables (.env)

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3001 | API server port |
| JWT_SECRET | - | Secret for JWT tokens |
| CORS_ORIGIN | * | Frontend domain (e.g. https://user.github.io) |
| DOCKER_NETWORK | mc-network | Docker network name |
| DATA_DIR | /data/minecraft | Minecraft server data |

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user (auth required)

### Plans
- `GET /api/plans` - List hosting plans

### Servers (all auth required)
- `GET /api/servers` - List user's servers
- `POST /api/servers` - Create server
- `GET /api/servers/:id` - Get server details
- `POST /api/servers/:id/deploy` - Deploy to Docker
- `POST /api/servers/:id/start` - Start server
- `POST /api/servers/:id/stop` - Stop server
- `POST /api/servers/:id/restart` - Restart server
- `GET /api/servers/:id/logs` - Get console logs
- `POST /api/servers/:id/command` - Send command
- `GET /api/servers/:id/stats` - Get CPU/RAM stats
- `PATCH /api/servers/:id/settings` - Update settings
- `DELETE /api/servers/:id` - Delete server

## Deploy as Service (systemd)

```bash
sudo tee /etc/systemd/system/mchosting.service <<EOF
[Unit]
Description=MC Hosting API
After=network.target docker.service
Requires=docker.service

[Service]
Type=simple
User=$USER
WorkingDirectory=/path/to/server
ExecStart=/usr/bin/node src/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable mchosting
sudo systemctl start mchosting
```
