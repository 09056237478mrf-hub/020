/**
 * Dashboard Admin Panel Server
 * Express-based REST API for configuration management
 */

import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import configService from '../services/configService';
import proxyService from '../services/proxyService';
import postService from '../services/postService';
import { DashboardConfig } from '../types';

dotenv.config();

const app = express();
const PORT = process.env.DASHBOARD_PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

app.use(express.json());
app.use(express.static('public'));

// Simple authentication middleware
function authenticate(req: Request, res: Response, next: Function): void {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || authHeader !== `Bearer ${ADMIN_PASSWORD}`) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  
  next();
}

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get current configuration
app.get('/api/config', authenticate, async (req: Request, res: Response) => {
  try {
    const config = await configService.getConfig();
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch configuration' });
  }
});

// Update configuration
app.put('/api/config', authenticate, async (req: Request, res: Response) => {
  try {
    const updates: Partial<DashboardConfig> = req.body;
    
    // Validate proxy_count range
    if (updates.proxy_count !== undefined) {
      if (updates.proxy_count < 1 || updates.proxy_count > 10) {
        res.status(400).json({ error: 'proxy_count must be between 1 and 10' });
        return;
      }
    }
    
    const updatedConfig = await configService.updateConfig(updates);
    res.json(updatedConfig);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update configuration' });
  }
});

// Get proxy statistics with detailed breakdown
app.get('/api/stats/proxies', authenticate, async (req: Request, res: Response) => {
  try {
    // Get accurate stats directly from proxyService
    const stats = await proxyService.getStats();
    
    // Log for debugging
    console.log(`📊 Proxy Stats Request - Total: ${stats.total}, Used: ${stats.used}, Available: ${stats.available}`);
    
    res.json(stats);
  } catch (error) {
    console.error('❌ Failed to fetch proxy stats:', error);
    res.status(500).json({ error: 'Failed to fetch proxy stats' });
  }
});

// Get queue statistics
app.get('/api/stats/queue', authenticate, async (req: Request, res: Response) => {
  try {
    const stats = await postService.getQueueStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch queue stats' });
  }
});

// Reset all proxies (admin function)
app.post('/api/proxies/reset', authenticate, async (req: Request, res: Response) => {
  try {
    await proxyService.resetAllProxies();
    res.json({ message: 'All proxies reset successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reset proxies' });
  }
});

// Get all statistics at once
app.get('/api/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const [proxyStats, queueStats, config] = await Promise.all([
      proxyService.getStats(),
      postService.getQueueStats(),
      configService.getConfig()
    ]);
    
    res.json({
      proxies: proxyStats,
      queue: queueStats,
      config: {
        target_channel: config.target_channel_id,
        source_channels: config.source_channels,
        proxy_count: config.proxy_count
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🎛️  Dashboard Server Running on http://localhost:${PORT}`);
  console.log(`🔐 Admin Password: ${ADMIN_PASSWORD}`);
  console.log(`📡 Use Authorization header: Bearer ${ADMIN_PASSWORD}`);
});

export default app;
