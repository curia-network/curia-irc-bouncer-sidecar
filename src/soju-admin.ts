import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Types
export interface CreateUserParams {
  ircUsername: string;
  ircPassword: string;
  nickname: string;
  realname: string;
}

export interface CreateNetworkParams {
  ircUsername: string;
  nickname: string;
}

export interface SojuAdminResponse {
  success: boolean;
  output?: string;
  error?: string;
}

/**
 * Wrapper for Soju admin operations via sojuctl
 * Assumes sojuctl is available in the container and can access the admin socket
 */
export class SojuAdminWrapper {
  private readonly SOJU_CONFIG_PATH: string;
  private readonly DEFAULT_NETWORK_HOST = 'ergo';
  private readonly DEFAULT_NETWORK_PORT = '6667';

  constructor() {
    this.SOJU_CONFIG_PATH = process.env.SOJU_CONFIG_PATH || '/etc/soju/soju.conf';
    console.log(`[SojuAdminWrapper] Using config path: ${this.SOJU_CONFIG_PATH}`);
  }

  /**
   * Create a new IRC user
   */
  async createUser(params: CreateUserParams): Promise<SojuAdminResponse> {
    const { ircUsername, ircPassword, nickname, realname } = params;
    
    // Escape shell arguments to prevent injection
    const escapedUsername = this.escapeShellArg(ircUsername);
    const escapedPassword = this.escapeShellArg(ircPassword);
    const escapedNickname = this.escapeShellArg(nickname);
    const escapedRealname = this.escapeShellArg(realname);
    
    const cmd = `docker exec curia-irc-soju sojuctl -config ${this.SOJU_CONFIG_PATH} user create -username ${escapedUsername} -password ${escapedPassword} -nick ${escapedNickname} -realname ${escapedRealname}`;
    
    try {
      const { stdout, stderr } = await execAsync(cmd);
      
      // Check if user already exists (not an error for our use case)
      if (stderr && stderr.includes('already exists')) {
        console.log('[SojuAdminWrapper] User already exists:', { ircUsername });
        return {
          success: true,
          output: `User ${ircUsername} already exists`
        };
      }
      
      // Check for other errors
      if (stderr && !stderr.includes('already exists')) {
        throw new Error(`sojuctl stderr: ${stderr}`);
      }
      
      console.log('[SojuAdminWrapper] User created successfully:', { 
        ircUsername, 
        stdout: stdout.trim() 
      });
      
      return {
        success: true,
        output: stdout.trim()
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[SojuAdminWrapper] Failed to create user:', {
        ircUsername,
        error: errorMessage
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Update an existing user's password
   */
  async updateUserPassword(ircUsername: string, ircPassword: string): Promise<SojuAdminResponse> {
    const escapedUsername = this.escapeShellArg(ircUsername);
    const escapedPassword = this.escapeShellArg(ircPassword);
    
    const cmd = `docker exec curia-irc-soju sojuctl -config ${this.SOJU_CONFIG_PATH} user update ${escapedUsername} -password ${escapedPassword}`;
    
    try {
      const { stdout, stderr } = await execAsync(cmd);
      
      if (stderr) {
        throw new Error(`sojuctl stderr: ${stderr}`);
      }
      
      console.log('[SojuAdminWrapper] Password updated successfully:', { 
        ircUsername, 
        stdout: stdout.trim() 
      });
      
      return {
        success: true,
        output: stdout.trim()
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[SojuAdminWrapper] Failed to update password:', {
        ircUsername,
        error: errorMessage
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Create a network for a user
   */
  async createNetwork(params: CreateNetworkParams): Promise<SojuAdminResponse> {
    const { ircUsername, nickname } = params;
    
    const escapedUsername = this.escapeShellArg(ircUsername);
    const escapedNickname = this.escapeShellArg(nickname);
    const networkAddr = `irc+insecure://${this.DEFAULT_NETWORK_HOST}:${this.DEFAULT_NETWORK_PORT}`;
    
    const cmd = `docker exec curia-irc-soju sojuctl -config ${this.SOJU_CONFIG_PATH} user run ${escapedUsername} network create -addr "${networkAddr}" -name commonground -username ${escapedUsername} -nick ${escapedNickname}`;
    
    try {
      const { stdout, stderr } = await execAsync(cmd);
      
      // Check if network already exists
      if (stderr && stderr.includes('already exists')) {
        console.log('[SojuAdminWrapper] Network already exists:', { ircUsername });
        return {
          success: true,
          output: `Network for ${ircUsername} already exists`
        };
      }
      
      if (stderr && !stderr.includes('already exists')) {
        throw new Error(`sojuctl stderr: ${stderr}`);
      }
      
      console.log('[SojuAdminWrapper] Network created successfully:', { 
        ircUsername, 
        stdout: stdout.trim() 
      });
      
      return {
        success: true,
        output: stdout.trim()
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[SojuAdminWrapper] Failed to create network:', {
        ircUsername,
        error: errorMessage
      });
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Test sojuctl connectivity
   */
  async testConnection(): Promise<SojuAdminResponse> {
    console.log('[SojuAdminWrapper] Testing sojuctl connection...');
    
    try {
      const { stdout } = await execAsync(`docker exec curia-irc-soju sojuctl -config ${this.SOJU_CONFIG_PATH} user status`);
      
      return {
        success: true,
        output: `Connection OK. Users: ${stdout.trim()}`
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[SojuAdminWrapper] Connection test failed:', errorMessage);
      
      return {
        success: false,
        error: `Connection test failed: ${errorMessage}`
      };
    }
  }

  /**
   * Escape shell arguments to prevent command injection
   */
  private escapeShellArg(arg: string): string {
    return `'${arg.replace(/'/g, "'\\''")}'`;
  }
}