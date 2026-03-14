/**
 * Vercel API Client for Project Creation and Deployment
 * 
 * Features:
 * - Project creation with team/scope support
 * - Deployment triggering with file uploads
 * - Status polling with configurable intervals
 * - Rate limit handling with exponential backoff
 * - Comprehensive error handling with typed errors
 */

// ============================================================================
// Types & Interfaces
// ============================================================================

/**
 * Vercel API configuration
 */
export interface VercelConfig {
  apiToken: string;
  teamId?: string;
  baseUrl?: string;
}

/**
 * Project creation options
 */
export interface CreateProjectOptions {
  name: string;
  framework?: string;
  environmentVariables?: Record<string, string>;
  gitRepository?: {
    type: 'github' | 'gitlab' | 'bitbucket';
    repo: string;
  };
  rootDirectory?: string;
  buildCommand?: string;
  outputDirectory?: string;
  installCommand?: string;
  devCommand?: string;
}

/**
 * Vercel project response
 */
export interface VercelProject {
  id: string;
  name: string;
  slug: string;
  framework: string | null;
  targets: {
    production?: {
      id: string;
    };
  };
  createdAt: number;
  link?: {
    type: string;
    repo: string;
  };
}

/**
 * Deployment file structure
 */
export interface DeploymentFile {
  file: string;
  data: string; // Base64 encoded content
}

/**
 * Deployment creation options
 */
export interface CreateDeploymentOptions {
  projectId: string;
  files: DeploymentFile[];
  projectSettings?: {
    framework?: string;
    rootDirectory?: string;
    buildCommand?: string;
    outputDirectory?: string;
    installCommand?: string;
  };
  target?: 'production' | 'preview';
  meta?: Record<string, string>;
}

/**
 * Deployment status
 */
export type DeploymentStatus = 
  | 'queued'
  | 'building'
  | 'ready'
  | 'error'
  | 'canceled'
  | 'deleted';

/**
 * Vercel deployment response
 */
export interface VercelDeployment {
  id: string;
  url: string;
  name: string;
  projectId: string;
  state: DeploymentStatus;
  createdAt: number;
  readyAt?: number;
  buildingAt?: number;
  target: 'production' | 'preview';
  meta?: Record<string, string>;
  buildLogs?: string;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Deployment event for polling
 */
export interface DeploymentEvent {
  type: 'deployment-state' | 'build-log' | 'deployment-ready' | 'deployment-error';
  payload: {
    deploymentId: string;
    state?: DeploymentStatus;
    url?: string;
    error?: {
      code: string;
      message: string;
    };
  };
  createdAt: number;
}

/**
 * Polling options for deployment status
 */
export interface PollOptions {
  intervalMs?: number;
  timeoutMs?: number;
  onProgress?: (deployment: VercelDeployment) => void;
}

/**
 * Error types for Vercel operations
 */
export type VercelErrorType = 
  | 'rate_limit'
  | 'authentication_error'
  | 'project_not_found'
  | 'deployment_failed'
  | 'invalid_request'
  | 'timeout'
  | 'network_error'
  | 'unknown';

/**
 * Custom error class for Vercel operations
 */
export class VercelClientError extends Error {
  public readonly type: VercelErrorType;
  public readonly retryable: boolean;
  public readonly originalError?: Error;
  public readonly statusCode?: number;
  public readonly deploymentId?: string;

  constructor(
    message: string,
    type: VercelErrorType,
    retryable: boolean = false,
    options?: {
      originalError?: Error;
      statusCode?: number;
      deploymentId?: string;
    }
  ) {
    super(message);
    this.name = 'VercelClientError';
    this.type = type;
    this.retryable = retryable;
    this.originalError = options?.originalError;
    this.statusCode = options?.statusCode;
    this.deploymentId = options?.deploymentId;
  }
}

// ============================================================================
// Constants
// ============================================================================

const VERCEL_API_BASE = 'https://api.vercel.com';
const DEFAULT_POLL_INTERVAL_MS = 2000;
const DEFAULT_POLL_TIMEOUT_MS = 300000; // 5 minutes
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 30000;

/**
 * Rate limit configuration per Vercel plan
 */
export const VERCEL_RATE_LIMITS = {
  hobby: {
    deploymentsPerDay: 100,
    concurrentBuilds: 1,
    functionTimeout: 120,
  },
  pro: {
    deploymentsPerDay: 6000,
    concurrentBuilds: 12,
    functionTimeout: 900,
  },
} as const;

// ============================================================================
// Vercel Client Class
// ============================================================================

/**
 * Vercel API client for project and deployment management
 */
export class VercelClient {
  private readonly apiToken: string;
  private readonly teamId?: string;
  private readonly baseUrl: string;

  constructor(config?: Partial<VercelConfig>) {
    this.apiToken = config?.apiToken || process.env.VERCEL_TOKEN || '';
    this.teamId = config?.teamId || process.env.VERCEL_TEAM_ID;
    this.baseUrl = config?.baseUrl || VERCEL_API_BASE;

    if (!this.apiToken) {
      throw new VercelClientError(
        'VERCEL_TOKEN is required. Set it in environment variables or pass to constructor.',
        'authentication_error',
        false
      );
    }
  }

  // ==========================================================================
  // Project Operations
  // ==========================================================================

  /**
   * Create a new Vercel project
   */
  async createProject(
    name: string,
    options?: Omit<CreateProjectOptions, 'name'>
  ): Promise<VercelProject> {
    const body: Record<string, unknown> = {
      name,
      framework: options?.framework,
      rootDirectory: options?.rootDirectory,
      buildCommand: options?.buildCommand,
      outputDirectory: options?.outputDirectory,
      installCommand: options?.installCommand,
      devCommand: options?.devCommand,
    };

    if (options?.environmentVariables) {
      body.environmentVariables = Object.entries(options.environmentVariables).map(
        ([key, value]) => ({
          key,
          value,
          type: 'encrypted',
          target: ['production', 'preview'],
        })
      );
    }

    if (options?.gitRepository) {
      body.gitRepository = options.gitRepository;
    }

    const response = await this.request<{ project: VercelProject }>(
      'POST',
      '/v13/projects',
      body
    );

    return response.project;
  }

  /**
   * Get a project by ID or name
   */
  async getProject(projectIdOrName: string): Promise<VercelProject> {
    const response = await this.request<{ project: VercelProject }>(
      'GET',
      `/v13/projects/${projectIdOrName}`
    );

    return response.project;
  }

  /**
   * Delete a project
   */
  async deleteProject(projectId: string): Promise<void> {
    await this.request('DELETE', `/v13/projects/${projectId}`);
  }

  /**
   * List all projects
   */
  async listProjects(options?: { limit?: number; from?: string }): Promise<VercelProject[]> {
    const params = new URLSearchParams();
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.from) params.set('from', options.from);

    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.request<{ projects: VercelProject[] }>(
      'GET',
      `/v13/projects${query}`
    );

    return response.projects;
  }

  // ==========================================================================
  // Deployment Operations
  // ==========================================================================

  /**
   * Create a new deployment
   */
  async deployProject(
    projectId: string,
    files: DeploymentFile[],
    options?: Omit<CreateDeploymentOptions, 'projectId' | 'files'>
  ): Promise<VercelDeployment> {
    const body: Record<string, unknown> = {
      projectId,
      files,
      target: options?.target || 'production',
      projectSettings: options?.projectSettings,
      meta: options?.meta,
    };

    const response = await this.request<{ deployment: VercelDeployment }>(
      'POST',
      '/v13/deployments',
      body
    );

    return response.deployment;
  }

  /**
   * Get deployment status
   */
  async getDeploymentStatus(deploymentId: string): Promise<VercelDeployment> {
    const response = await this.request<{ deployment: VercelDeployment }>(
      'GET',
      `/v13/deployments/${deploymentId}`
    );

    return response.deployment;
  }

  /**
   * Get deployment URL
   */
  async getDeploymentUrl(deploymentId: string): Promise<string> {
    const deployment = await this.getDeploymentStatus(deploymentId);
    
    if (deployment.state !== 'ready') {
      throw new VercelClientError(
        `Deployment is not ready. Current state: ${deployment.state}`,
        'deployment_failed',
        false,
        { deploymentId }
      );
    }

    return `https://${deployment.url}`;
  }

  /**
   * Poll deployment status until ready or error
   */
  async pollDeploymentStatus(
    deploymentId: string,
    options?: PollOptions
  ): Promise<VercelDeployment> {
    const intervalMs = options?.intervalMs || DEFAULT_POLL_INTERVAL_MS;
    const timeoutMs = options?.timeoutMs || DEFAULT_POLL_TIMEOUT_MS;
    const onProgress = options?.onProgress;

    const startTime = Date.now();
    let lastState: DeploymentStatus | undefined;

    while (Date.now() - startTime < timeoutMs) {
      const deployment = await this.getDeploymentStatus(deploymentId);

      // Call progress callback if state changed
      if (onProgress && deployment.state !== lastState) {
        onProgress(deployment);
        lastState = deployment.state;
      }

      // Check terminal states
      if (deployment.state === 'ready') {
        return deployment;
      }

      if (deployment.state === 'error') {
        throw new VercelClientError(
          deployment.errorMessage || 'Deployment failed',
          'deployment_failed',
          false,
          {
            deploymentId,
            statusCode: deployment.errorCode ? parseInt(deployment.errorCode) : undefined,
          }
        );
      }

      if (deployment.state === 'canceled') {
        throw new VercelClientError(
          'Deployment was canceled',
          'deployment_failed',
          false,
          { deploymentId }
        );
      }

      // Wait before next poll
      await this.sleep(intervalMs);
    }

    throw new VercelClientError(
      `Deployment polling timed out after ${timeoutMs}ms`,
      'timeout',
      true,
      { deploymentId }
    );
  }

  /**
   * Cancel a deployment
   */
  async cancelDeployment(deploymentId: string): Promise<void> {
    await this.request('PATCH', `/v13/deployments/${deploymentId}/cancel`);
  }

  /**
   * List deployments for a project
   */
  async listDeployments(options?: {
    projectId?: string;
    limit?: number;
    state?: DeploymentStatus;
  }): Promise<VercelDeployment[]> {
    const params = new URLSearchParams();
    if (options?.projectId) params.set('projectId', options.projectId);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.state) params.set('state', options.state);

    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.request<{ deployments: VercelDeployment[] }>(
      'GET',
      `/v13/deployments${query}`
    );

    return response.deployments;
  }

  // ==========================================================================
  // Convenience Methods
  // ==========================================================================

  /**
   * Create project and deploy in one operation
   */
  async createAndDeploy(
    projectName: string,
    files: DeploymentFile[],
    options?: {
      framework?: string;
      environmentVariables?: Record<string, string>;
      target?: 'production' | 'preview';
    }
  ): Promise<{ project: VercelProject; deployment: VercelDeployment }> {
    // Create project
    const project = await this.createProject(projectName, {
      framework: options?.framework,
      environmentVariables: options?.environmentVariables,
    });

    // Deploy
    const deployment = await this.deployProject(project.id, files, {
      target: options?.target || 'production',
    });

    return { project, deployment };
  }

  /**
   * Deploy and wait for completion
   */
  async deployAndWait(
    projectId: string,
    files: DeploymentFile[],
    options?: {
      target?: 'production' | 'preview';
      pollIntervalMs?: number;
      pollTimeoutMs?: number;
      onProgress?: (deployment: VercelDeployment) => void;
    }
  ): Promise<VercelDeployment> {
    const deployment = await this.deployProject(projectId, files, {
      target: options?.target,
    });

    return this.pollDeploymentStatus(deployment.id, {
      intervalMs: options?.pollIntervalMs,
      timeoutMs: options?.pollTimeoutMs,
      onProgress: options?.onProgress,
    });
  }

  // ==========================================================================
  // Internal Methods
  // ==========================================================================

  /**
   * Make an authenticated request to the Vercel API
   */
  private async request<T>(
    method: string,
    path: string,
    body?: Record<string, unknown>
  ): Promise<T> {
    return this.executeWithRetry(async () => {
      const url = `${this.baseUrl}${path}${this.teamId ? `?teamId=${this.teamId}` : ''}`;
      
      const headers: Record<string, string> = {
        'Authorization': `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json',
      };

      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      // Handle rate limiting
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After');
        throw new VercelClientError(
          `Rate limited. Retry after ${retryAfter || 'unknown'} seconds.`,
          'rate_limit',
          true,
          { statusCode: 429 }
        );
      }

      // Handle authentication errors
      if (response.status === 401 || response.status === 403) {
        throw new VercelClientError(
          'Authentication failed. Check your VERCEL_TOKEN.',
          'authentication_error',
          false,
          { statusCode: response.status }
        );
      }

      // Handle not found
      if (response.status === 404) {
        throw new VercelClientError(
          `Resource not found: ${path}`,
          'project_not_found',
          false,
          { statusCode: 404 }
        );
      }

      // Handle other errors
      if (!response.ok) {
        let errorMessage = `Vercel API error: ${response.status}`;
        try {
          const errorBody = await response.json();
          if (errorBody.error?.message) {
            errorMessage = errorBody.error.message;
          }
        } catch {
          // Ignore JSON parse errors
        }
        throw new VercelClientError(
          errorMessage,
          'invalid_request',
          response.status >= 500,
          { statusCode: response.status }
        );
      }

      // Parse response
      const data = await response.json();
      return data as T;
    });
  }

  /**
   * Execute a request with retry logic
   */
  private async executeWithRetry<T>(
    operation: () => Promise<T>,
    attempt: number = 1
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      // Check if error is retryable
      if (error instanceof VercelClientError && error.retryable && attempt < MAX_RETRIES) {
        const delay = this.calculateRetryDelay(attempt);
        await this.sleep(delay);
        return this.executeWithRetry(operation, attempt + 1);
      }

      // Handle network errors
      if (error instanceof TypeError && error.message.includes('fetch')) {
        if (attempt < MAX_RETRIES) {
          const delay = this.calculateRetryDelay(attempt);
          await this.sleep(delay);
          return this.executeWithRetry(operation, attempt + 1);
        }
        throw new VercelClientError(
          'Network error. Please check your connection.',
          'network_error',
          true,
          { originalError: error }
        );
      }

      // Re-throw VercelClientError
      if (error instanceof VercelClientError) {
        throw error;
      }

      // Wrap unknown errors
      throw new VercelClientError(
        error instanceof Error ? error.message : 'Unknown error',
        'unknown',
        false,
        { originalError: error instanceof Error ? error : new Error(String(error)) }
      );
    }
  }

  /**
   * Calculate delay for retry with exponential backoff
   */
  private calculateRetryDelay(attempt: number): number {
    const delay = INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt - 1);
    return Math.min(delay, MAX_RETRY_DELAY_MS);
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// Singleton & Convenience Functions
// ============================================================================

let vercelClientInstance: VercelClient | null = null;

/**
 * Get the singleton Vercel client instance
 */
export function getVercelClient(): VercelClient {
  if (!vercelClientInstance) {
    vercelClientInstance = new VercelClient();
  }
  return vercelClientInstance;
}

/**
 * Create a new Vercel project
 */
export async function createProject(
  name: string,
  options?: Omit<CreateProjectOptions, 'name'>
): Promise<VercelProject> {
  return getVercelClient().createProject(name, options);
}

/**
 * Deploy to a Vercel project
 */
export async function deployProject(
  projectId: string,
  files: DeploymentFile[],
  options?: Omit<CreateDeploymentOptions, 'projectId' | 'files'>
): Promise<VercelDeployment> {
  return getVercelClient().deployProject(projectId, files, options);
}

/**
 * Get deployment status
 */
export async function getDeploymentStatus(deploymentId: string): Promise<VercelDeployment> {
  return getVercelClient().getDeploymentStatus(deploymentId);
}

/**
 * Get deployment URL (only when ready)
 */
export async function getDeploymentUrl(deploymentId: string): Promise<string> {
  return getVercelClient().getDeploymentUrl(deploymentId);
}

/**
 * Poll deployment until ready
 */
export async function pollDeployment(
  deploymentId: string,
  options?: PollOptions
): Promise<VercelDeployment> {
  return getVercelClient().pollDeploymentStatus(deploymentId, options);
}

/**
 * Helper to create deployment files from content
 */
export function createDeploymentFile(
  path: string,
  content: string
): DeploymentFile {
  return {
    file: path,
    data: Buffer.from(content).toString('base64'),
  };
}

/**
 * Helper to create deployment files from a map
 */
export function createDeploymentFiles(
  files: Record<string, string>
): DeploymentFile[] {
  return Object.entries(files).map(([path, content]) => 
    createDeploymentFile(path, content)
  );
}