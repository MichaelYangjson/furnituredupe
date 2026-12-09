import { useDeferredValue, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { z } from 'zod';

import { Link } from '@/core/i18n/navigation';
import { apiGet, apiPost, pageQuery, type PageResult } from '@/lib/api-client';
import { furnitureCategories } from '@/lib/furniture-catalog';
import {
  furnitureListingFields,
  type AdminFurnitureListing,
  type furnitureListingAction,
  type FurnitureListingFields,
} from '@/lib/furniture-listing';
import { m } from '@/paraglide/messages.js';
import { DataTable, type Column } from '@/components/data-table';
import { TextField } from '@/components/form-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';

const endpoint = '/api/admin/furniture-products';
const pageSize = 20;
const categoryLabel = {
  sofas: m['furniture.category_sofas'],
  chairs: m['furniture.category_chairs'],
  'coffee-tables': m['furniture.category_coffee'],
  'side-tables': m['furniture.category_side'],
  lighting: m['furniture.category_lighting'],
  nightstands: m['furniture.category_nightstands'],
  beds: m['furniture.category_beds'],
  'dining-tables': m['furniture.category_dining'],
  desks: m['furniture.category_desks'],
  storage: m['furniture.category_storage'],
  rugs: m['furniture.category_rugs'],
};

export const Route = createFileRoute('/admin/furniture')({
  component: FurnitureAdmin,
});

function ListingForm({
  listing,
  onCancel,
  onSave,
}: {
  listing?: AdminFurnitureListing;
  onCancel: () => void;
  onSave: (values: FurnitureListingFields) => Promise<void>;
}) {
  const form = useForm({
    defaultValues: {
      title: listing?.title ?? '',
      retailer: listing?.retailer ?? '',
      category: listing?.category ?? 'sofas',
      url: listing?.url ?? '',
      image: listing?.image ?? '',
      price: listing?.price == null ? '' : String(listing.price),
    } satisfies FurnitureListingFields,
    validators: { onSubmit: furnitureListingFields },
    onSubmit: async ({ value }) => onSave(value),
  });

  return (
    <section className="border-border bg-card max-w-3xl rounded-lg border p-4 md:p-5">
      <h2 className="mb-4 text-lg font-semibold">
        {listing ? m['furniture_listing.edit']() : m['furniture_listing.add']()}
      </h2>
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="title">
          {(field) => (
            <TextField
              field={field}
              label={m['furniture_listing.title']()}
              required
            />
          )}
        </form.Field>
        <form.Field name="retailer">
          {(field) => (
            <TextField
              field={field}
              label={m['furniture_listing.retailer']()}
              required
            />
          )}
        </form.Field>
        <form.Field name="category">
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>
                {m['furniture_listing.category']()}
              </FieldLabel>
              <select
                id={field.name}
                name={field.name}
                className="border-input bg-background h-9 rounded-md border px-3 text-sm"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => {
                  const category = furnitureCategories.find(
                    (value) => value === event.target.value
                  );
                  if (category) field.handleChange(category);
                }}
              >
                {furnitureCategories.map((value) => (
                  <option value={value} key={value}>
                    {categoryLabel[value]()}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </form.Field>
        <form.Field name="price">
          {(field) => (
            <TextField
              field={field}
              label={m['furniture_listing.price']()}
              placeholder="129.99"
            />
          )}
        </form.Field>
        <div className="sm:col-span-2">
          <form.Field name="url">
            {(field) => (
              <TextField
                field={field}
                label={m['furniture_listing.url']()}
                placeholder="https://"
                required
              />
            )}
          </form.Field>
        </div>
        <div className="sm:col-span-2">
          <form.Field name="image">
            {(field) => (
              <TextField
                field={field}
                label={m['furniture_listing.image']()}
                placeholder="https://"
                required
              />
            )}
          </form.Field>
        </div>
        <form.Subscribe
          selector={(state) => [state.isSubmitting, state.errors] as const}
        >
          {([saving, errors]) => (
            <div className="space-y-3 sm:col-span-2">
              {errors.length > 0 && (
                <p role="alert" className="text-destructive text-sm">
                  {m['furniture_listing.invalid']()}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>
                  {listing
                    ? m['furniture_listing.save']()
                    : m['furniture_listing.save_draft']()}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  disabled={saving}
                >
                  {m['furniture_listing.cancel']()}
                </Button>
              </div>
            </div>
          )}
        </form.Subscribe>
      </form>
    </section>
  );
}

function FurnitureAdmin() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<AdminFurnitureListing | 'new' | null>(
    null
  );
  const queryClient = useQueryClient();
  const term = useDeferredValue(search.trim());
  const query = useQuery({
    queryKey: ['furniture-products', page, term],
    queryFn: () =>
      apiGet<PageResult<AdminFurnitureListing>>(
        pageQuery(endpoint, { page, pageSize, search: term })
      ),
    placeholderData: keepPreviousData,
  });
  const mutation = useMutation({
    mutationFn: (change: z.infer<typeof furnitureListingAction>) =>
      apiPost(endpoint, change),
    onSuccess: async () => {
      toast.success(m['furniture_listing.updated']());
      await queryClient.invalidateQueries({ queryKey: ['furniture-products'] });
    },
    onError: () => toast.error(m['furniture_listing.failed']()),
  });
  const columns: Column<AdminFurnitureListing>[] = [
    {
      header: m['furniture_listing.title'](),
      cell: (item) => (
        <div className="flex min-w-48 items-center gap-3">
          <img
            className="bg-muted size-10 shrink-0 rounded object-cover"
            src={item.image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <div className="max-w-72 whitespace-normal">
            <span className="font-medium">{item.title}</span>
            <p className="text-muted-foreground text-xs">{item.retailer}</p>
          </div>
        </div>
      ),
    },
    {
      header: m['furniture_listing.category'](),
      cell: (item) => categoryLabel[item.category](),
    },
    {
      header: m['furniture_listing.status'](),
      cell: (item) => (
        <Badge variant={item.published ? 'default' : 'secondary'}>
          {item.published
            ? m['furniture_listing.live']()
            : m['furniture_listing.offline']()}
        </Badge>
      ),
    },
    {
      header: m['furniture_listing.actions'](),
      cell: (item) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setEditor(item)}>
            {m['furniture_listing.edit']()}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate({
                action: 'publish',
                id: item.id,
                published: !item.published,
              })
            }
          >
            {item.published
              ? m['furniture_listing.unpublish']()
              : m['furniture_listing.publish']()}
          </Button>
          {item.published && (
            <Link
              className="text-sm underline"
              href={`/product/${encodeURIComponent(item.id)}`}
            >
              {m['furniture_listing.view']()}
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          {m['furniture_listing.nav']()}
        </h1>
        <Button onClick={() => setEditor('new')}>
          <Plus size={16} aria-hidden />
          {m['furniture_listing.add']()}
        </Button>
      </div>
      {editor && (
        <ListingForm
          key={editor === 'new' ? 'new' : editor.id}
          listing={editor === 'new' ? undefined : editor}
          onCancel={() => setEditor(null)}
          onSave={async (values) => {
            try {
              await mutation.mutateAsync(
                editor === 'new'
                  ? { action: 'create', values }
                  : { action: 'edit', id: editor.id, values }
              );
              setEditor(null);
            } catch {
              // Keep the form open after a failed write.
            }
          }}
        />
      )}
      {query.isError && (
        <p role="alert" className="text-destructive text-sm">
          {m['furniture_listing.load_failed']()}
        </p>
      )}
      <DataTable
        columns={columns}
        data={query.data?.items ?? []}
        total={query.data?.total ?? 0}
        rowKey={(item) => item.id}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        search={search}
        onSearchChange={(value) => {
          setSearch(value.slice(0, 120));
          setPage(1);
        }}
        searchPlaceholder={m['furniture_listing.search']()}
        loading={query.isFetching}
      />
    </div>
  );
}
