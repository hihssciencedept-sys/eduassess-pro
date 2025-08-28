import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  // Debug: Log when this component renders
  console.log('NotFound component is rendering!', window.location.pathname);
  
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50" style={{ backgroundColor: 'red', color: 'white' }}>
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold text-gray-900">404 Page Not Found - DEBUG MODE</h1>
          </div>

          <p className="mt-4 text-sm text-gray-600">
            Path: {window.location.pathname} - This component should NOT be rendering on normal pages!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
