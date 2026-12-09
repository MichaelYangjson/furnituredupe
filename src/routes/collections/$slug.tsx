import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/collections/$slug')({
  beforeLoad: ({ params }) => {
    throw redirect({ to: '/room-edits/$slug', params, statusCode: 308 });
  },
});
