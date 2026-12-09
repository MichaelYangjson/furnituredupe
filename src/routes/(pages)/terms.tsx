import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/(pages)/terms')({
  beforeLoad: () => {
    throw redirect({ to: '/terms-of-service', statusCode: 308 });
  },
});
