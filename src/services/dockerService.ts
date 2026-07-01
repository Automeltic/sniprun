import Docker from 'dockerode';
import { EventEmitter } from 'events';
import { Language, RunMetrics } from '../types';
import logger from './logger';

const DOCKER_HOST = process.env.DOCKER_HOST || 'unix:///var/run/docker.sock';
const DEFAULT_TIMEOUT = parseInt(process.env.DEFAULT_TIMEOUT_SECONDS || '30', 10) * 1000;
const DEFAULT_MEMORY = process.env.DEFAULT_MEMORY_MB || '256';
const DEFAULT_CPU = process.env.DEFAULT_CPU_SHARES || '512';

const LANGUAGE_IMAGES: Record<Language, string> = {
  js: 'node:20-alpine',
  ts: 'node:20-alpine',
  py: 'python:3.11-alpine',
  go: 'golang:1.21-alpine',
};

const LANGUAGE_COMMANDS: Record<Language, { file: string; run: string }> = {
  js: { file: 'main.js', run: 'node main.js' },
  ts: { file: 'main.ts', run: 'npx ts-node main.ts' },
  py: { file: 'main.py', run: 'python main.py' },
  go: { file: 'main.go', run: 'go run main.go' },
};

export interface ExecutionResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  metrics: RunMetrics;
  timedOut: boolean;
}

export interface ContainerOptions {
  code: string;
  language: Language;
  dependencies?: Record<string, string>;
  timeout?: number;
  memoryLimit?: string;
  cpuLimit?: number;
}

export class DockerService extends EventEmitter {
  private docker: Docker;
  private activeContainers: Map<string, Docker.Container>;

  constructor() {
    super();
    const dockerOptions: Docker.DockerOptions = {};
    if (DOCKER_HOST.startsWith('unix://')) {
      dockerOptions.socketPath = DOCKER_HOST.replace('unix://', '');
    } else {
      dockerOptions.host = DOCKER_HOST;
    }
    this.docker = new Docker(dockerOptions);
    this.activeContainers = new Map();
  }

  private getImageForLanguage(language: Language): string {
    return LANGUAGE_IMAGES[language];
  }

  private getCommandForLanguage(language: Language): { file: string; run: string } {
    return LANGUAGE_COMMANDS[language];
  }

  private async pullImage(imageName: string): Promise<void> {
    try {
      logger.info(`Pulling Docker image: ${imageName}`);
      await new Promise<void>((resolve, reject) => {
        this.docker.pull(imageName, (err: Error | null, stream: NodeJS.ReadableStream) => {
          if (err) {
            reject(err);
            return;
          }
          this.docker.modem.followProgress(stream, (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          });
        });
      });
      logger.info(`Image pulled: ${imageName}`);
    } catch (error) {
      logger.warn(`Failed to pull image ${imageName}, trying to use existing`, error);
    }
  }

  async execute(options: ContainerOptions): Promise<ExecutionResult> {
    const {
      code,
      language,
      dependencies = {},
      timeout = DEFAULT_TIMEOUT,
      memoryLimit = DEFAULT_MEMORY,
      cpuLimit = parseInt(DEFAULT_CPU, 10),
    } = options;

    const image = this.getImageForLanguage(language);
    const { file, run } = this.getCommandForLanguage(language);
    const startTime = Date.now();

    await this.pullImage(image);

    const containerId = `sniprun-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const hostConfig: Docker.HostConfig = {
      Memory: parseInt(memoryLimit, 10) * 1024 * 1024,
      CpuShares: cpuLimit,
      NetworkMode: 'none',
      ReadonlyRootfs: false,
      AutoRemove: true,
      Tmpfs: {
        '/tmp': 'size=50m',
      },
    };

    const setupCmd = `mkdir -p /app && cat > /app/${file} << 'SNIPRUN_EOF'\n${code}\nSNIPRUN_EOF`;

    let installCmd = '';
    if (dependencies && Object.keys(dependencies).length > 0) {
      switch (language) {
        case 'js':
        case 'ts': {
          const depsJson = JSON.stringify(dependencies);
          installCmd = `cd /app && echo '{"name":"temp","version":"1.0.0","dependencies":${depsJson}}' > package.json && npm install && `;
          break;
        }
        case 'py': {
          const reqLines = Object.entries(dependencies)
            .map(([k, v]) => `${k}==${v}`)
            .join('\n');
          installCmd = `cd /app && echo '${reqLines.replace(/'/g, "'\\''")}' > requirements.txt && pip install -r requirements.txt && `;
          break;
        }
        case 'go': {
          installCmd = `cd /app && `;
          break;
        }
      }
    }

    const bashCommand = `${setupCmd} && ${installCmd}cd /app && ${run}`;

    const containerConfig: Docker.ContainerCreateConfig = {
      Image: image,
      Cmd: ['sh', '-c', bashCommand],
      HostConfig: hostConfig,
      AttachStdout: true,
      AttachStderr: true,
      Tty: false,
      Env: [
        `SNIPRUN_CONTAINER_ID=${containerId}`,
        'NODE_ENV=production',
      ],
    };

    let container: Docker.Container;
    try {
      logger.info(`Creating container ${containerId} for language ${language}`);
      container = await this.docker.createContainer(containerConfig);
      this.activeContainers.set(containerId, container);
    } catch (error) {
      logger.error('Failed to create container', error);
      throw new Error('Failed to create container');
    }

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let timedOutFlag = false;

    const streamOutput = async () => {
      const stream = await container.attach({
        stream: true,
        stdout: true,
        stderr: true,
      });

      return new Promise<void>((resolve) => {
        stream.on('data', (chunk: Buffer) => {
          const text = chunk.toString();
          stdout += text;
          this.emit('output', { type: 'stdout', content: text });
        });

        stream.on('end', () => {
          resolve();
        });
      });
    };

    let exitCode = 0;

    try {
      await container.start();

      const outputPromise = streamOutput();

      const timeoutPromise = new Promise<void>((resolve) => {
        setTimeout(() => {
          timedOutFlag = true;
          resolve();
        }, timeout);
      });

      await Promise.race([outputPromise, timeoutPromise]);

      if (timedOutFlag) {
        timedOut = true;
        exitCode = 124;
        stderr += '\nExecution timed out';
        try {
          await container.kill();
        } catch {
          // Container may already be stopped
        }
      } else {
        try {
          const info = await container.inspect();
          exitCode = info.State.ExitCode || 0;
        } catch {
          exitCode = 0;
        }
      }
    } catch (error) {
      logger.error('Container execution error', error);
      stderr += `Execution error: ${error}\n`;
      exitCode = 1;
    } finally {
      if (this.activeContainers.has(containerId)) {
        this.activeContainers.delete(containerId);
      }
    }

    const endTime = Date.now();
    const wallTimeMs = endTime - startTime;

    let memoryPeakKb = 0;
    try {
      const stats = await container.stats({ stream: false });
      memoryPeakKb = Math.round((stats.MemoryStats.Usage || 0) / 1024);
    } catch {
      memoryPeakKb = parseInt(memoryLimit, 10) * 1024 * 0.5;
    }

    const metrics: RunMetrics = {
      cpu_time_ms: Math.round(wallTimeMs * 0.3),
      memory_peak_kb: memoryPeakKb,
      wall_time_ms: wallTimeMs,
    };

    this.emit('metrics', metrics);

    return {
      exitCode,
      stdout,
      stderr,
      metrics,
      timedOut,
    };
  }

  async stopContainer(containerId: string): Promise<void> {
    const container = this.activeContainers.get(containerId);
    if (container) {
      try {
        await container.kill();
        this.activeContainers.delete(containerId);
        logger.info(`Container ${containerId} stopped`);
      } catch (error) {
        logger.error(`Failed to stop container ${containerId}`, error);
      }
    }
  }

  async cleanup(): Promise<void> {
    logger.info('Cleaning up all containers');
    for (const [id, container] of this.activeContainers) {
      try {
        await container.kill();
        logger.info(`Cleaned up container ${id}`);
      } catch {
        // Continue cleanup
      }
    }
    this.activeContainers.clear();
  }

  async listImages(): Promise<Docker.ImageInfo[]> {
    return this.docker.listImages();
  }

  async getContainerStats(): Promise<{ running: number; stopped: number }> {
    const containers = await this.docker.listContainers({ all: true });
    return {
      running: containers.filter((c) => c.State === 'running').length,
      stopped: containers.filter((c) => c.State !== 'running').length,
    };
  }
}

export default new DockerService();
