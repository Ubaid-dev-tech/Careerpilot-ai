import React from 'react';
import { isAdminConfigured, requireAdminSession } from '@/lib/adminAuth';
import AdminDashboard from '@/components/AdminDashboard';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminPage() {
  const [configured, authenticated] = await Promise.all([
    Promise.resolve(isAdminConfigured()),
    requireAdminSession(),
  ]);

  return (
    <AdminDashboard
      initialConfigured={configured}
      initialAuthenticated={authenticated}
    />
  );
}
