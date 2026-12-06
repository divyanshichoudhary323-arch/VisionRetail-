import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { fetchHealthStatus, HealthCheckResponse } from '@/services/api';
import { Activity, RefreshCw, CheckCircle2, XCircle, Database, Server, Clock } from 'lucide-react';

export const HealthStatusPage: React.FC = () => {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchHealthStatus();
      setHealth(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to connect to backend service');
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
            <Activity className="w-8 h-8 text-cyan" aria-hidden="true" />
            Backend API Health & Diagnostics
          </h1>
          <p className="text-silver-muted text-base">
            Real-time verification of FastAPI backend services, routing, and database availability.
          </p>
        </div>
        <Button
          variant="secondary"
          size="md"
          leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan' : ''}`} />}
          onClick={checkHealth}
          disabled={loading}
        >
          {loading ? 'Checking...' : 'Re-check Status'}
        </Button>
      </div>

      {error ? (
        <Card className="border-marigold/60 bg-marigold-soft">
          <CardHeader>
            <CardTitle className="text-marigold flex items-center gap-2">
              <XCircle className="w-6 h-6" />
              Backend Connection Pending or Offline
            </CardTitle>
            <CardDescription className="text-silver">
              Could not communicate with the backend API endpoint at <code>http://localhost:8000/api/v1/health</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-silver-muted">
              Error detail: <span className="font-mono text-xs text-marigold">{error}</span>
            </p>
            <p className="text-sm text-silver-muted">
              Ensure the FastAPI server is running with: <code className="bg-jet px-2 py-1 rounded text-cyan">uvicorn app.main:app --port 8000</code>.
            </p>
          </CardContent>
        </Card>
      ) : health ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-cyan/40">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-cyan">
                  <CheckCircle2 className="w-6 h-6" />
                  API Status: {health.status.toUpperCase()}
                </CardTitle>
                <Badge variant="cyan" size="md">Operational</Badge>
              </div>
              <CardDescription>FastAPI application running smoothly</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between py-1.5 border-b border-aubergine-border">
                <span className="text-silver-muted flex items-center gap-1.5">
                  <Server className="w-4 h-4 text-cyan" /> Application
                </span>
                <span className="font-semibold text-white">{health.app_name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-aubergine-border">
                <span className="text-silver-muted">Version</span>
                <span className="font-mono text-cyan">{health.version}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-aubergine-border">
                <span className="text-silver-muted">Environment</span>
                <span className="font-medium text-silver">{health.environment}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-silver-muted flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-silver-muted" /> Server Time
                </span>
                <span className="font-mono text-xs text-silver">{health.timestamp}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amethyst/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-white">
                  <Database className="w-6 h-6 text-amethyst-light" />
                  Database & Storage
                </CardTitle>
                <Badge variant="amethyst" size="md">{health.database_status}</Badge>
              </div>
              <CardDescription>Storage abstraction & ORM verification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-silver-muted">
                VisionRetail backend is configured with SQLAlchemy ORM supporting PostgreSQL in production and local SQLite fallback for isolated zero-credential testing.
              </p>
              <div className="p-3 rounded-lg bg-jet/60 border border-aubergine-border">
                <span className="text-xs text-silver-muted block mb-1">Active Module:</span>
                <span className="font-semibold text-cyan">{health.module}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
};
