import { FC } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@chord-overlay-maker/ui';
import { Input } from '@chord-overlay-maker/ui';

/**
 * Demo component to test shadcn/ui integration
 */
export const ShadcnDemo: FC = () => {
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>shadcn/ui Demo</CardTitle>
        <CardDescription>
          Testing the shadcn/ui integration in our Nx monorepo
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Input placeholder="Enter some text..." />
        </div>
        <div className="flex gap-2">
          <Button>Primary Button</Button>
          <Button variant="outline">Outline Button</Button>
          <Button variant="ghost">Ghost Button</Button>
        </div>
        <div className="flex gap-2">
          <Button size="sm">Small</Button>
          <Button size="default">Default</Button>
          <Button size="lg">Large</Button>
        </div>
      </CardContent>
    </Card>
  );
};
