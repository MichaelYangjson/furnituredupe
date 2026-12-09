import { createFileRoute, Outlet } from '@tanstack/react-router';
import { MDXProvider } from '@mdx-js/react';

import { FurnitureSite } from '@/blocks/furniture-site';
import { mdxComponents } from '@/components/mdx-components';

export const Route = createFileRoute('/(pages)')({
  component: PagesLayout,
});

function PagesLayout() {
  return (
    <FurnitureSite>
      <main className="fd-section fd-legal">
        <MDXProvider components={mdxComponents}>
          <Outlet />
        </MDXProvider>
      </main>
    </FurnitureSite>
  );
}
