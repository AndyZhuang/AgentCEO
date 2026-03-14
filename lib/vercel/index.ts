// Vercel API client for deployment
// Task 12: Full implementation of Vercel API client

export {
  // Client
  VercelClient,
  getVercelClient,
  
  // Convenience functions
  createProject,
  deployProject,
  getDeploymentStatus,
  getDeploymentUrl,
  pollDeployment,
  
  // Helpers
  createDeploymentFile,
  createDeploymentFiles,
  
  // Error handling
  VercelClientError,
  
  // Types
  type VercelConfig,
  type CreateProjectOptions,
  type VercelProject,
  type DeploymentFile,
  type CreateDeploymentOptions,
  type DeploymentStatus,
  type VercelDeployment,
  type DeploymentEvent,
  type PollOptions,
  type VercelErrorType,
  
  // Constants
  VERCEL_RATE_LIMITS,
} from './client';