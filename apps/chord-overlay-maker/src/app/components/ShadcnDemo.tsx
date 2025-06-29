import { FC } from 'react';
import { Button } from '@chord-overlay-maker/ui';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@chord-overlay-maker/ui';
import { Input } from '@chord-overlay-maker/ui';

/**
 * Demo component to test shadcn/ui with Matsu theme
 */
export const ShadcnDemo: FC = () => {
  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">
          <span role="img" aria-label="leaf">🌿</span> Matsu Theme Demo
        </CardTitle>
        <CardDescription>
          Experience the Studio Ghibli inspired design with OKLCH colors, bold fonts, and texture overlays
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <label className="text-sm font-medium text-foreground mb-2 block">
            Sample Input Field
          </label>
          <Input placeholder="Notice the bold styling and enhanced borders..." />
        </div>
        
        <div>
          <label className="text-sm font-medium text-foreground mb-3 block">
            Button Variants
          </label>
          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
          </div>
        </div>
        
        <div>
          <label className="text-sm font-medium text-foreground mb-3 block">
            Button Sizes
          </label>
          <div className="flex items-end gap-3">
            <Button size="sm">Small</Button>
            <Button size="default">Default</Button>
            <Button size="lg">Large</Button>
          </div>
        </div>

        <div className="pt-4 border-t">
          <p className="text-xs text-muted-foreground">
            ✨ Features: OKLCH colors, 2px borders, shadow effects, bold typography, and texture overlay
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
