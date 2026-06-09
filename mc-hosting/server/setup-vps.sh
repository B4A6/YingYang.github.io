#!/usr/bin/env bash
set -euo pipefail

REPO="${REPO:-b4a6/mc-hosting}"
BRANCH="${BRANCH:-main}"
SERVER_DIR="/opt/mchosting"
DATA_DIR="/data/minecraft"
JWT_SECRET="${JWT_SECRET:-$(openssl rand -hex 32)}"
CORS_ORIGIN="${CORS_ORIGIN:-*}"
PORT="${PORT:-3001}"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()  { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
err()  { echo -e "${RED}[✗]${NC} $1"; }

if [[ $EUID -eq 0 ]]; then
  err "Do not run as root. Run as a regular user with sudo access."
  exit 1
fi

if ! command -v sudo &>/dev/null; then
  err "sudo is required."
  exit 1
fi

log "Updating system packages..."
sudo apt-get update -qq

if ! command -v docker &>/dev/null; then
  log "Installing Docker..."
  curl -fsSL https://get.docker.com | sudo bash
  sudo usermod -aG docker "$USER"
  log "Docker installed. You may need to re-login for group changes."
else
  log "Docker already installed"
fi

if ! command -v node &>/dev/null; then
  log "Installing Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
  sudo apt-get install -y nodejs -qq
  log "Node.js $(node --version) installed"
else
  log "Node.js $(node --version) already installed"
fi

if ! command -v git &>/dev/null; then
  log "Installing git..."
  sudo apt-get install -y git -qq
fi

log "Creating directories..."
sudo mkdir -p "$SERVER_DIR" "$DATA_DIR"
sudo chown -R "$USER:$USER" "$SERVER_DIR" "$DATA_DIR"

if [[ -d "$SERVER_DIR/server" ]]; then
  warn "Server directory already exists. Pulling latest..."
  cd "$SERVER_DIR/server"
  git pull origin "$BRANCH"
else
  log "Cloning repo ($REPO)..."
  git clone --depth 1 -b "$BRANCH" "https://github.com/$REPO.git" "$SERVER_DIR"
fi

cd "$SERVER_DIR/server"

log "Installing npm dependencies..."
npm install --production

log "Creating .env..."
cat > .env <<EOF
PORT=$PORT
JWT_SECRET=$JWT_SECRET
CORS_ORIGIN=$CORS_ORIGIN
DOCKER_NETWORK=mc-network
DATA_DIR=$DATA_DIR
EOF

log "Running database setup..."
npm run setup

log "Setting up systemd service..."
sudo tee /etc/systemd/system/mchosting.service > /dev/null <<EOF
[Unit]
Description=MC Hosting API
After=network.target docker.service
Requires=docker.service

[Service]
Type=simple
User=$USER
WorkingDirectory=$SERVER_DIR/server
ExecStart=$(which node) src/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable mchosting
sudo systemctl restart mchosting

log "Opening firewall ports..."
sudo ufw allow "$PORT"/tcp 2>/dev/null || warn "ufw not available — open port $PORT manually"
sudo ufw allow 25565:65000/tcp 2>/dev/null || warn "ufw not available — open Minecraft port range manually"

log "Checking service status..."
sudo systemctl status mchosting --no-pager

echo ""
log "========================================"
log "  MC Hosting API is running!"
log "  URL:   http://$(curl -4 -s ifconfig.me):$PORT"
log "  Port:  $PORT"
log "  CORS:  $CORS_ORIGIN"
log "========================================"
log ""
log "Set this in your frontend src/lib/config.js:"
log "  export const API_URL = 'http://$(curl -4 -s ifconfig.me):$PORT'"
log ""
log "Admin login: admin@mchost.com / admin123"
warn "Change the admin password after first login!"
