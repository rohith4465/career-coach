import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Clock, MapPin, Monitor, Shield, Download } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import mithraLogo from "../assets/mithra-logo.png";

interface LoginSession {
  id: string;
  timestamp: string;
  ipAddress?: string;
  userAgent?: string;
  location?: string;
  sessionDuration?: number;
  status: 'active' | 'ended';
}

export default function LoginHistoryDashboard() {
  const { data: loginHistory, isLoading } = useQuery<LoginSession[]>({
    queryKey: ['/api/login-history'],
  });

  const { data: securitySettings } = useQuery<any>({
    queryKey: ['/api/security-settings'],
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  const activeSessions = loginHistory?.filter((session: LoginSession) => session.status === 'active') || [];
  const recentSessions = loginHistory?.slice(0, 10) || [];

  return (
    <div className="space-y-6" data-testid="login-history-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img src={mithraLogo} alt="Mithra Career Guidance" className="h-8 w-auto" />
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Login History & Security</h2>
            <p className="text-gray-600 dark:text-gray-400">Monitor your account activity and manage security settings</p>
          </div>
        </div>
        <Button variant="outline" data-testid="button-download-history">
          <Download className="w-4 h-4 mr-2" />
          Download Report
        </Button>
      </div>

      <Tabs defaultValue="history" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="history">Login History</TabsTrigger>
          <TabsTrigger value="active">Active Sessions ({activeSessions.length})</TabsTrigger>
          <TabsTrigger value="security">Security Settings</TabsTrigger>
        </TabsList>

        {/* Login History Tab */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Login Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentSessions.map((session: LoginSession) => (
                  <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-500" />
                        <span className="font-medium">
                          {formatDistanceToNow(new Date(session.timestamp), { addSuffix: true })}
                        </span>
                        <Badge variant={session.status === 'active' ? 'default' : 'secondary'}>
                          {session.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                        {session.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {session.location}
                          </div>
                        )}
                        {session.ipAddress && (
                          <div className="flex items-center gap-1">
                            <Monitor className="w-3 h-3" />
                            {session.ipAddress}
                          </div>
                        )}
                        {session.sessionDuration && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {Math.round(session.sessionDuration / 60)} min
                          </div>
                        )}
                      </div>
                    </div>
                    {session.status === 'active' && (
                      <Button variant="outline" size="sm" data-testid={`button-end-session-${session.id}`}>
                        End Session
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Active Sessions Tab */}
        <TabsContent value="active" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Active Login Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeSessions.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    No Active Sessions
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    All your login sessions have been ended.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeSessions.map((session: LoginSession) => (
                    <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg bg-green-50 dark:bg-green-900/20">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="font-medium">Current Session</span>
                          <Badge variant="default">Active</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Started {formatDistanceToNow(new Date(session.timestamp), { addSuffix: true })}
                          </div>
                          {session.location && (
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {session.location}
                            </div>
                          )}
                        </div>
                      </div>
                      <Button variant="destructive" size="sm" data-testid={`button-end-active-session-${session.id}`}>
                        End Session
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Settings Tab */}
        <TabsContent value="security" className="space-y-4">
          <div className="grid gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Security Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Two-Factor Authentication</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Add extra security to your account
                    </p>
                  </div>
                  <Badge variant={securitySettings?.twoFactorEnabled ? 'default' : 'secondary'}>
                    {securitySettings?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Login Notifications</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Get notified of new login attempts
                    </p>
                  </div>
                  <Badge variant={securitySettings?.loginNotifications ? 'default' : 'secondary'}>
                    {securitySettings?.loginNotifications ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Session Timeout</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Automatically end inactive sessions
                    </p>
                  </div>
                  <Badge variant="outline">
                    {securitySettings?.sessionTimeout || '30 minutes'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}