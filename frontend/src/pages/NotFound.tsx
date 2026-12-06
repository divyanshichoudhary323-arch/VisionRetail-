import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { HelpCircle, Home } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="flex items-center justify-center py-16">
      <Card className="max-w-md text-center p-8 border-marigold/40">
        <CardHeader>
          <div className="w-16 h-16 mx-auto rounded-full bg-marigold/10 flex items-center justify-center text-marigold mb-2">
            <HelpCircle className="w-8 h-8" />
          </div>
          <CardTitle className="text-2xl text-white">Page Not Found</CardTitle>
          <CardDescription>
            The requested page does not exist or has moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <Link to="/">
            <Button variant="primary" leftIcon={<Home className="w-4 h-4" />}>
              Return to Home
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
};
