import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/(pages)/privacy')({
  beforeLoad: () => {
    throw redirect({ to: '/privacy-policy', statusCode: 308 });
  },
});
