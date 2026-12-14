import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { RouteErrorFallback, RouteSuspenseFallback } from '@/app/routes/route-fallback';
import { AppShell } from '@/components/layout/app-shell';
import { PublicLayout } from '@/components/layout/public-layout';

const AuthPlaceholderPage = lazy(() => import('@/app/routes/auth-placeholder-page'));
const InvitationPlaceholderPage = lazy(() => import('@/app/routes/invitation-placeholder-page'));
const DashboardPage = lazy(() => import('@/app/routes/dashboard-page'));
const MyTasksPage = lazy(() => import('@/app/routes/my-tasks-page'));
const ProjectsPage = lazy(() => import('@/app/routes/projects-page'));
const ProjectDetailPage = lazy(() => import('@/app/routes/project-detail-page'));
const ProjectBoardPage = lazy(() => import('@/app/routes/project-board-page'));
const TaskDetailPage = lazy(() => import('@/app/routes/task-detail-page'));
const TeamPage = lazy(() => import('@/app/routes/team-page'));
const NotificationsPage = lazy(() => import('@/app/routes/notifications-page'));
const AnalyticsPage = lazy(() => import('@/app/routes/analytics-page'));
const SettingsPage = lazy(() => import('@/app/routes/settings-page'));
const PermissionDeniedPage = lazy(() => import('@/app/routes/permission-denied-page'));
const NotFoundPage = lazy(() => import('@/app/routes/not-found-page'));

function RootRouteBoundary() {
  return (
    <Suspense fallback={<RouteSuspenseFallback />}>
      <Outlet />
    </Suspense>
  );
}

const router = createBrowserRouter([
  {
    element: <RootRouteBoundary />,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        path: '/',
        element: <Navigate to="/app/dashboard" replace />,
      },
      {
        element: <PublicLayout />,
        children: [
          {
            path: '/auth/login',
            element: <AuthPlaceholderPage mode="login" />,
          },
          {
            path: '/auth/register',
            element: <AuthPlaceholderPage mode="register" />,
          },
          {
            path: '/invitations/:token',
            element: <InvitationPlaceholderPage />,
          },
        ],
      },
      {
        path: '/app',
        element: <AppShell />,
        children: [
          {
            index: true,
            element: <Navigate to="/app/dashboard" replace />,
          },
          {
            path: 'dashboard',
            element: <DashboardPage />,
          },
          {
            path: 'my-tasks',
            element: <MyTasksPage />,
          },
          {
            path: 'projects',
            element: <ProjectsPage />,
          },
          {
            path: 'projects/:projectId',
            element: <ProjectDetailPage />,
          },
          {
            path: 'projects/:projectId/board',
            element: <ProjectBoardPage />,
          },
          {
            path: 'projects/:projectId/tasks/:taskId',
            element: <TaskDetailPage />,
          },
          {
            path: 'team',
            element: <TeamPage />,
          },
          {
            path: 'notifications',
            element: <NotificationsPage />,
          },
          {
            path: 'analytics',
            element: <AnalyticsPage />,
          },
          {
            path: 'settings',
            element: <SettingsPage />,
          },
          {
            path: 'forbidden',
            element: <PermissionDeniedPage />,
          },
        ],
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
