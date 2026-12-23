import { Suspense } from 'react';

import SearchContent from './searchContent';

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#050b18] text-white">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500/20 border-t-blue-500" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
