import { KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export interface AuthPlaceholderPageProps {
  mode: 'login' | 'register';
}

export default function AuthPlaceholderPage({ mode }: AuthPlaceholderPageProps) {
  const isLogin = mode === 'login';

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
            <KeyRound className="size-4" aria-hidden="true" />
          </span>
          <Badge variant="outline">Phase 2 Placeholder</Badge>
        </div>
        <CardTitle as="h1" className="pt-2 text-lg">
          {isLogin ? 'Sign in to FlowForge' : 'Create account'}
        </CardTitle>
        <CardDescription>
          {isLogin
            ? 'Public authentication route layout. Login forms and session cookies will be implemented in Phase 2.'
            : 'Public registration route layout. Account creation and validation will be implemented in Phase 2.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-secondary-foreground">
          {isLogin ? 'Need an account?' : 'Already have an account?'}{' '}
          <Link
            to={isLogin ? '/auth/register' : '/auth/login'}
            className="font-medium text-primary underline-offset-4 hover:text-[var(--ff-accent-electric)] hover:underline"
          >
            {isLogin ? 'View register route' : 'View login route'}
          </Link>
        </p>
      </CardContent>
      <CardFooter>
        <Button asChild size="sm">
          <Link to="/app/dashboard">Continue to Workspace Shell</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
