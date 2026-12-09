import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/(pages)/report-listing')({
  beforeLoad: () => {
    throw redirect({ to: '/contact' });
  },
});
