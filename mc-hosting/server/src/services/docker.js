import Docker from 'dockerode';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';

const docker = new Docker();
const NETWORK = process.env.DOCKER_NETWORK || 'mc-network';
const DATA_DIR = process.env.DATA_DIR || '/data/minecraft';

async function ensureNetwork() {
  try {
    const networks = await docker.listNetworks();
    const exists = networks.find(n => n.Name === NETWORK);
    if (!exists) {
      await docker.createNetwork({ Name: NETWORK, Driver: 'bridge' });
      console.log(`Created docker network: ${NETWORK}`);
    }
  } catch (err) {
    console.error('Docker network setup failed:', err.message);
  }
}

export async function createServerContainer(server) {
  await ensureNetwork();

  const port = 25565 + Math.floor(Math.random() * 64000);
  const containerName = `mc-${server.id.slice(0, 8)}`;

  const container = await docker.createContainer({
    name: containerName,
    Image: 'itzg/minecraft-server',
    Env: [
      `EULA=TRUE`,
      `TYPE=PAPER`,
      `VERSION=${server.version || 'LATEST'}`,
      `MEMORY=${server.ram}G`,
      `MOTD=${server.motd || 'A Minecraft Server'}`,
      `DIFFICULTY=${server.difficulty || 'easy'}`,
      `ENABLE_WHITELIST=${server.whitelist ? 'TRUE' : 'FALSE'}`,
      `MAX_PLAYERS=${server.max_players || 20}`,
      `SERVER_NAME=${server.name}`,
      `OVERRIDE_SERVER_PROPERTIES=TRUE`,
    ],
    HostConfig: {
      PortBindings: { '25565/tcp': [{ HostPort: String(port) }] },
      Binds: [`${DATA_DIR}/${server.id}:/data`],
      Memory: server.ram * 1024 * 1024 * 1024,
      NanoCPUs: server.cpu * 1e9,
    },
    NetworkingConfig: { EndpointsConfig: { [NETWORK]: {} } },
  });

  await container.start();

  db.prepare('UPDATE servers SET docker_id = ?, port = ?, status = ? WHERE id = ?')
    .run(container.id, port, 'running', server.id);

  return { containerId: container.id, port };
}

export async function startServer(serverId) {
  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId);
  if (!server) throw new Error('Server not found');
  if (server.docker_id) {
    const container = docker.getContainer(server.docker_id);
    await container.start();
    db.prepare('UPDATE servers SET status = ? WHERE id = ?').run('running', serverId);
  } else {
    return createServerContainer(server);
  }
}

export async function stopServer(serverId) {
  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId);
  if (!server || !server.docker_id) throw new Error('Server not found or not provisioned');
  const container = docker.getContainer(server.docker_id);
  await container.stop();
  db.prepare('UPDATE servers SET status = ? WHERE id = ?').run('stopped', serverId);
}

export async function restartServer(serverId) {
  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId);
  if (!server || !server.docker_id) throw new Error('Server not found or not provisioned');
  const container = docker.getContainer(server.docker_id);
  await container.restart();
  db.prepare('UPDATE servers SET status = ? WHERE id = ?').run('running', serverId);
}

export async function getServerLogs(serverId, tail = 100) {
  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId);
  if (!server || !server.docker_id) throw new Error('Server not found');
  const container = docker.getContainer(server.docker_id);
  const logs = await container.logs({ stdout: true, stderr: true, tail, follow: false });
  return logs.toString('utf8');
}

export async function deleteServerContainer(serverId) {
  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId);
  if (!server || !server.docker_id) return;
  try {
    const container = docker.getContainer(server.docker_id);
    await container.stop();
    await container.remove();
  } catch {}
  db.prepare('UPDATE servers SET docker_id = NULL, port = NULL, status = ? WHERE id = ?').run('stopped', serverId);
}

export async function executeCommand(serverId, command) {
  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId);
  if (!server || !server.docker_id) throw new Error('Server not found');
  const container = docker.getContainer(server.docker_id);
  const exec = await container.exec({
    Cmd: ['mc-send-to-console', command],
    AttachStdout: true,
    AttachStderr: true,
  });
  const stream = await exec.start({ Detach: false, Tty: false });
  return new Promise((resolve, reject) => {
    let output = '';
    stream.on('data', (chunk) => { output += chunk.toString(); });
    stream.on('end', () => resolve(output));
    stream.on('error', reject);
  });
}

export async function getServerStats(serverId) {
  const server = db.prepare('SELECT * FROM servers WHERE id = ?').get(serverId);
  if (!server || !server.docker_id) return null;
  const container = docker.getContainer(server.docker_id);
  const stats = await container.stats({ stream: false });
  const memUsage = stats.memory_stats.usage || 0;
  const memLimit = stats.memory_stats.limit || 1;
  const cpuDelta = stats.cpu_stats.cpu_usage.total_usage - stats.precpu_stats.cpu_usage.total_usage;
  const sysDelta = stats.cpu_stats.system_cpu_usage - stats.precpu_stats.system_cpu_usage;
  const cpuPercent = sysDelta > 0 ? (cpuDelta / sysDelta) * stats.cpu_stats.online_cpus * 100 : 0;
  return {
    memory: { used: memUsage, limit: memLimit, percent: (memUsage / memLimit) * 100 },
    cpu: percent => percent.toFixed(1),
  };
}
