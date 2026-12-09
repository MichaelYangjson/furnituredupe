import { z } from 'zod';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { m } from '@/paraglide/messages.js';

export function FurnitureContactLinks() {
  const email = z.email().safeParse(envConfigs.furniture_contact_email.trim());
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-2">
      {email.success && (
        <a className="underline" href={`mailto:${email.data}`}>
          {email.data}
        </a>
      )}
      <Link className="underline" href="/settings/tickets">
        {m['furniture.contact_tickets']()}
      </Link>
    </p>
  );
}
