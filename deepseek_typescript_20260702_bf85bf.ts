export function reportLovableError(error: Error, context?: Record<string, any>) {
  console.error('Error reported:', error.message, context);
  // In production, send to your error tracking service
}