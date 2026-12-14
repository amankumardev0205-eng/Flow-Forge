import { lazy, Suspense } from 'react';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom';
import { RouteErrorFallback, RouteSuspenseFallback } from '@/app/routes/route-fallback';

const HomePage = lazy(() => import('@/app/routes/home-page'));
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
        element: <HomePage />,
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
